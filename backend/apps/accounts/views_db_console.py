import json
from datetime import datetime

from django.db import connection, transaction
from django.http import HttpResponse
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response

from .permissions import IsSuperAdmin
from .models import DbAuditLog


READ_ONLY_PREFIXES = (
    "django_",
    "auth_",
    "django_celery_",
)
READ_ONLY_TABLES = {
    "django_migrations",
}
HIDDEN_TABLES = {
    "django_migrations",
}


def _safe_ident(name):
    return '"' + name.replace('"', '""') + '"'


def _get_public_tables():
    tables = connection.introspection.table_names()
    return sorted([t for t in tables if t not in HIDDEN_TABLES])


def _is_read_only(table_name):
    if table_name in READ_ONLY_TABLES:
        return True
    for p in READ_ONLY_PREFIXES:
        if table_name.startswith(p):
            return True
    return False


def _get_schema(table_name):
    with connection.cursor() as cursor:
        constraints = connection.introspection.get_constraints(cursor, table_name)
    pk_cols = []
    for name, info in constraints.items():
        if info.get("primary_key"):
            pk_cols = info.get("columns", [])
            break

    columns = []
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT column_name, data_type, is_nullable, column_default, character_maximum_length
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = %s
            ORDER BY ordinal_position
            """,
            [table_name],
        )
        for row in cursor.fetchall():
            col, data_type, is_nullable, col_default, max_len = row
            is_auto = bool(col_default and "nextval" in col_default)
            columns.append(
                {
                    "name": col,
                    "data_type": data_type,
                    "nullable": is_nullable == "YES",
                    "default": col_default,
                    "max_length": max_len,
                    "is_primary": col in pk_cols,
                    "is_auto": is_auto,
                }
            )
    return columns, pk_cols


def _soft_delete_supported(col_names):
    return "is_deleted" in col_names or "is_active" in col_names


def _log_action(user, table, action, payload):
    DbAuditLog.objects.create(
        user=user,
        table_name=table,
        action=action,
        payload=payload or {},
    )


class DbTablesView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        tables = _get_public_tables()
        data = [
            {"name": t, "read_only": _is_read_only(t)}
            for t in tables
        ]
        return Response({"tables": data})


class DbSchemaView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        table = request.query_params.get("table")
        if not table:
            return Response({"detail": "table is required"}, status=400)
        if table not in _get_public_tables():
            return Response({"detail": "table not found"}, status=404)
        columns, pk_cols = _get_schema(table)
        return Response({
            "table": table,
            "read_only": _is_read_only(table),
            "primary_keys": pk_cols,
            "columns": columns,
        })


class DbRecordsView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        table = request.query_params.get("table")
        if not table:
            return Response({"detail": "table is required"}, status=400)
        if table not in _get_public_tables():
            return Response({"detail": "table not found"}, status=404)

        columns, pk_cols = _get_schema(table)
        col_names = [c["name"] for c in columns]

        page = int(request.query_params.get("page", 1))
        page_size = int(request.query_params.get("page_size", 20))
        page_size = min(max(page_size, 1), 100)
        offset = (page - 1) * page_size

        sort = request.query_params.get("sort")
        order = request.query_params.get("order", "asc").lower()
        if sort not in col_names:
            sort = pk_cols[0] if pk_cols else None
        if order not in ["asc", "desc"]:
            order = "asc"

        search = request.query_params.get("search", "").strip()
        filters = request.query_params.get("filters", "")
        try:
            filters = json.loads(filters) if filters else {}
        except json.JSONDecodeError:
            filters = {}

        where = []
        params = []
        text_cols = [c["name"] for c in columns if c["data_type"] in ("character varying", "text", "character")]
        if search and text_cols:
            ors = []
            for col in text_cols:
                ors.append(f"{_safe_ident(col)} ILIKE %s")
                params.append(f"%{search}%")
            where.append("(" + " OR ".join(ors) + ")")

        for key, val in (filters or {}).items():
            if key not in col_names or val in ("", None):
                continue
            if isinstance(val, str) and val.lower() in ("true", "false"):
                val = val.lower() == "true"
            if isinstance(val, list):
                placeholders = ", ".join(["%s"] * len(val))
                where.append(f"{_safe_ident(key)} IN ({placeholders})")
                params.extend(val)
            elif isinstance(val, dict):
                # range filters: {min,max} or {from,to}
                min_val = val.get("min", val.get("from"))
                max_val = val.get("max", val.get("to"))
                if min_val not in (None, ""):
                    where.append(f"{_safe_ident(key)} >= %s")
                    params.append(min_val)
                if max_val not in (None, ""):
                    where.append(f"{_safe_ident(key)} <= %s")
                    params.append(max_val)
            else:
                where.append(f"{_safe_ident(key)} = %s")
                params.append(val)

        where_sql = " WHERE " + " AND ".join(where) if where else ""
        order_sql = f" ORDER BY {_safe_ident(sort)} {order}" if sort else ""

        with connection.cursor() as cursor:
            cursor.execute(f"SELECT COUNT(*) FROM {_safe_ident(table)}{where_sql}", params)
            total = cursor.fetchone()[0]

            cursor.execute(
                f"SELECT * FROM {_safe_ident(table)}{where_sql}{order_sql} LIMIT %s OFFSET %s",
                params + [page_size, offset],
            )
            rows = cursor.fetchall()
            data = [dict(zip(col_names, row)) for row in rows]

        return Response({
            "table": table,
            "records": data,
            "columns": columns,
            "primary_keys": pk_cols,
            "page": page,
            "page_size": page_size,
            "total": total,
            "read_only": _is_read_only(table),
        })

    def post(self, request):
        table = request.query_params.get("table")
        if not table:
            return Response({"detail": "table is required"}, status=400)
        if table not in _get_public_tables():
            return Response({"detail": "table not found"}, status=404)
        if _is_read_only(table):
            return Response({"detail": "table is read-only"}, status=403)

        columns, pk_cols = _get_schema(table)
        col_names = [c["name"] for c in columns if not c["is_auto"]]
        data = request.data or {}

        fields = [k for k in data.keys() if k in col_names]
        if not fields:
            return Response({"detail": "No valid fields provided"}, status=400)

        values = [data[k] for k in fields]
        cols_sql = ", ".join([_safe_ident(c) for c in fields])
        placeholders = ", ".join(["%s"] * len(fields))

        with connection.cursor() as cursor:
            cursor.execute(
                f"INSERT INTO {_safe_ident(table)} ({cols_sql}) VALUES ({placeholders})",
                values,
            )

        _log_action(request.user, table, "create", {"fields": fields})
        return Response({"success": True})

    def put(self, request):
        table = request.query_params.get("table")
        pk = request.query_params.get("pk")
        if not table or pk is None:
            return Response({"detail": "table and pk are required"}, status=400)
        if table not in _get_public_tables():
            return Response({"detail": "table not found"}, status=404)
        if _is_read_only(table):
            return Response({"detail": "table is read-only"}, status=403)

        columns, pk_cols = _get_schema(table)
        if len(pk_cols) != 1:
            return Response({"detail": "composite primary keys not supported"}, status=400)
        pk_col = pk_cols[0]
        col_names = [c["name"] for c in columns if not c["is_auto"] and c["name"] != pk_col]

        data = request.data or {}
        fields = [k for k in data.keys() if k in col_names]
        if not fields:
            return Response({"detail": "No valid fields provided"}, status=400)

        set_sql = ", ".join([f"{_safe_ident(f)} = %s" for f in fields])
        values = [data[f] for f in fields] + [pk]

        with connection.cursor() as cursor:
            cursor.execute(
                f"UPDATE {_safe_ident(table)} SET {set_sql} WHERE {_safe_ident(pk_col)} = %s",
                values,
            )

        _log_action(request.user, table, "update", {"pk": pk, "fields": fields})
        return Response({"success": True})

    def delete(self, request):
        table = request.query_params.get("table")
        pk = request.query_params.get("pk")
        hard = request.query_params.get("hard") == "true"
        if not table or pk is None:
            return Response({"detail": "table and pk are required"}, status=400)
        if table not in _get_public_tables():
            return Response({"detail": "table not found"}, status=404)
        if _is_read_only(table):
            return Response({"detail": "table is read-only"}, status=403)

        columns, pk_cols = _get_schema(table)
        if len(pk_cols) != 1:
            return Response({"detail": "composite primary keys not supported"}, status=400)
        pk_col = pk_cols[0]
        col_names = [c["name"] for c in columns]

        if not hard and not _soft_delete_supported(col_names):
            return Response(
                {"detail": "soft delete not supported for this table"},
                status=400,
            )

        with connection.cursor() as cursor:
            if not hard and "is_deleted" in col_names:
                cursor.execute(
                    f"UPDATE {_safe_ident(table)} SET is_deleted = TRUE WHERE {_safe_ident(pk_col)} = %s",
                    [pk],
                )
            elif not hard and "is_active" in col_names:
                cursor.execute(
                    f"UPDATE {_safe_ident(table)} SET is_active = FALSE WHERE {_safe_ident(pk_col)} = %s",
                    [pk],
                )
            else:
                cursor.execute(
                    f"DELETE FROM {_safe_ident(table)} WHERE {_safe_ident(pk_col)} = %s",
                    [pk],
                )

        _log_action(request.user, table, "delete", {"pk": pk, "hard": hard})
        return Response({"success": True})


class DbBulkView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        table = request.data.get("table")
        action = request.data.get("action")
        ids = request.data.get("ids") or []
        data = request.data.get("data") or {}
        hard = bool(request.data.get("hard"))

        if not table or table not in _get_public_tables():
            return Response({"detail": "table not found"}, status=404)
        if _is_read_only(table):
            return Response({"detail": "table is read-only"}, status=403)

        columns, pk_cols = _get_schema(table)
        if len(pk_cols) != 1:
            return Response({"detail": "composite primary keys not supported"}, status=400)
        pk_col = pk_cols[0]
        col_names = [c["name"] for c in columns if not c["is_auto"]]

        if action == "delete":
            if not ids:
                return Response({"detail": "ids required"}, status=400)
            if not hard and not _soft_delete_supported([c["name"] for c in columns]):
                return Response(
                    {"detail": "soft delete not supported for this table"},
                    status=400,
                )
            placeholders = ", ".join(["%s"] * len(ids))
            with connection.cursor() as cursor:
                if not hard and "is_deleted" in [c["name"] for c in columns]:
                    cursor.execute(
                        f"UPDATE {_safe_ident(table)} SET is_deleted = TRUE WHERE {_safe_ident(pk_col)} IN ({placeholders})",
                        ids,
                    )
                elif not hard and "is_active" in [c["name"] for c in columns]:
                    cursor.execute(
                        f"UPDATE {_safe_ident(table)} SET is_active = FALSE WHERE {_safe_ident(pk_col)} IN ({placeholders})",
                        ids,
                    )
                else:
                    cursor.execute(
                        f"DELETE FROM {_safe_ident(table)} WHERE {_safe_ident(pk_col)} IN ({placeholders})",
                        ids,
                    )
            _log_action(request.user, table, "bulk_delete", {"ids": ids, "hard": hard})
            return Response({"success": True})

        if action == "update":
            fields = [k for k in data.keys() if k in col_names and k != pk_col]
            if not fields or not ids:
                return Response({"detail": "fields and ids required"}, status=400)
            set_sql = ", ".join([f"{_safe_ident(f)} = %s" for f in fields])
            placeholders = ", ".join(["%s"] * len(ids))
            values = [data[f] for f in fields] + ids
            with connection.cursor() as cursor:
                cursor.execute(
                    f"UPDATE {_safe_ident(table)} SET {set_sql} WHERE {_safe_ident(pk_col)} IN ({placeholders})",
                    values,
                )
            _log_action(request.user, table, "bulk_update", {"ids": ids, "fields": fields})
            return Response({"success": True})

        return Response({"detail": "invalid action"}, status=400)


class DbExportView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        table = request.query_params.get("table")
        export_format = request.query_params.get("format", "csv")
        if not table or table not in _get_public_tables():
            return Response({"detail": "table not found"}, status=404)

        columns, _ = _get_schema(table)
        col_names = [c["name"] for c in columns]

        search = request.query_params.get("search", "").strip()
        filters = request.query_params.get("filters", "")
        try:
            filters = json.loads(filters) if filters else {}
        except json.JSONDecodeError:
            filters = {}

        where = []
        params = []
        text_cols = [c["name"] for c in columns if c["data_type"] in ("character varying", "text", "character")]
        if search and text_cols:
            ors = []
            for col in text_cols:
                ors.append(f"{_safe_ident(col)} ILIKE %s")
                params.append(f"%{search}%")
            where.append("(" + " OR ".join(ors) + ")")

        for key, val in (filters or {}).items():
            if key not in col_names or val in ("", None):
                continue
            if isinstance(val, str) and val.lower() in ("true", "false"):
                val = val.lower() == "true"
            if isinstance(val, dict):
                min_val = val.get("min", val.get("from"))
                max_val = val.get("max", val.get("to"))
                if min_val not in (None, ""):
                    where.append(f"{_safe_ident(key)} >= %s")
                    params.append(min_val)
                if max_val not in (None, ""):
                    where.append(f"{_safe_ident(key)} <= %s")
                    params.append(max_val)
            else:
                where.append(f"{_safe_ident(key)} = %s")
                params.append(val)

        where_sql = " WHERE " + " AND ".join(where) if where else ""

        with connection.cursor() as cursor:
            cursor.execute(f"SELECT * FROM {_safe_ident(table)}{where_sql}", params)
            rows = cursor.fetchall()

        _log_action(request.user, table, "export", {"count": len(rows), "format": export_format})

        if export_format == "xlsx":
            try:
                from openpyxl import Workbook
            except Exception:
                return Response({"detail": "openpyxl not installed"}, status=500)
            wb = Workbook()
            ws = wb.active
            ws.append(col_names)
            for row in rows:
                ws.append([str(v) if v is not None else "" for v in row])
            from io import BytesIO
            buf = BytesIO()
            wb.save(buf)
            buf.seek(0)
            response = HttpResponse(
                buf.read(),
                content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
            response["Content-Disposition"] = f'attachment; filename="{table}.xlsx"'
            return response

        # default CSV
        lines = [",".join(col_names)]
        for row in rows:
            cells = []
            for val in row:
                if val is None:
                    cells.append("")
                else:
                    v = str(val).replace('"', '""')
                    cells.append(f"\"{v}\"")
            lines.append(",".join(cells))
        csv_data = "\n".join(lines)

        response = HttpResponse(csv_data, content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="{table}.csv"'
        return response
