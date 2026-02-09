import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import "./SuperAdminDatabase.css";

const PAGE_SIZES = [10, 20, 50, 100];

export default function SuperAdminDatabase() {
  const [tables, setTables] = useState([]);
  const [tableSearch, setTableSearch] = useState("");
  const [selectedTable, setSelectedTable] = useState(
    () => localStorage.getItem("db_selected_table") || ""
  );
  const [columns, setColumns] = useState([]);
  const [primaryKeys, setPrimaryKeys] = useState([]);
  const [records, setRecords] = useState([]);
  const [readOnly, setReadOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({});
  const [sortBy, setSortBy] = useState("");
  const [sortDir, setSortDir] = useState("asc");
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilterCol, setActiveFilterCol] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);

  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showForm, setShowForm] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [formData, setFormData] = useState({});
  const [showDelete, setShowDelete] = useState(null);
  const [showBulkDelete, setShowBulkDelete] = useState(false);
  const [showBulkUpdate, setShowBulkUpdate] = useState(false);
  const [bulkUpdateField, setBulkUpdateField] = useState("");
  const [bulkUpdateValue, setBulkUpdateValue] = useState("");
  const [editingCell, setEditingCell] = useState(null);
  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmExport, setConfirmExport] = useState(false);
  const [exportFormat, setExportFormat] = useState("xlsx");

  const loadTables = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/auth/superadmin/db/tables/");
      const data = res.data?.tables || [];
      setTables(data);
      const stored = localStorage.getItem("db_selected_table");
      const exists = stored && data.some((t) => t.name === stored);
      if (exists) {
        setSelectedTable(stored);
      } else if (!selectedTable && data.length) {
        setSelectedTable(data[0].name);
      }
    } catch (e) {
      setError("Failed to load tables");
    } finally {
      setLoading(false);
    }
  };

  const loadSchema = async (table) => {
    if (!table) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/auth/superadmin/db/schema/", {
        params: { table },
      });
      setColumns(res.data?.columns || []);
      setPrimaryKeys(res.data?.primary_keys || []);
      setReadOnly(Boolean(res.data?.read_only));
    } catch (e) {
      setError("Failed to load schema");
    } finally {
      setLoading(false);
    }
  };

  const loadRecords = async () => {
    if (!selectedTable) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/auth/superadmin/db/records/", {
        params: {
          table: selectedTable,
          page,
          page_size: pageSize,
          sort: sortBy || undefined,
          order: sortDir,
          search: search || undefined,
          filters: JSON.stringify(filters || {}),
        },
      });
      setRecords(res.data?.records || []);
      setColumns(res.data?.columns || []);
      setPrimaryKeys(res.data?.primary_keys || []);
      setReadOnly(Boolean(res.data?.read_only));
      setTotal(res.data?.total || 0);
    } catch (e) {
      setError("Failed to load records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  useEffect(() => {
    if (!selectedTable) return;
    setPage(1);
    setSelectedIds(new Set());
    loadSchema(selectedTable);
    localStorage.setItem("db_selected_table", selectedTable);
  }, [selectedTable]);

  useEffect(() => {
    if (!sortBy && primaryKeys?.length) {
      setSortBy(primaryKeys[0]);
      setSortDir("asc");
    }
  }, [primaryKeys, sortBy]);

  useEffect(() => {
    loadRecords();
  }, [selectedTable, page, pageSize, sortBy, sortDir, search, filters]);

  const filteredTables = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter((t) => t.name.toLowerCase().includes(q));
  }, [tables, tableSearch]);

  const pkCol = primaryKeys?.[0] || "";

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
  };

  const toggleFilterForCol = (col) => {
    if (showFilters && activeFilterCol === col) {
      setShowFilters(false);
      setActiveFilterCol("");
      return;
    }
    setShowFilters(true);
    setActiveFilterCol(col);
  };

  const toggleSelectAll = (checked) => {
    if (!checked) {
      setSelectedIds(new Set());
      return;
    }
    const set = new Set(records.map((r) => r[pkCol]));
    setSelectedIds(set);
  };

  const toggleSelectRow = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const openCreate = () => {
    setEditingRow(null);
    setFormData({});
    setShowForm(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setFormData({ ...row });
    setShowForm(true);
  };

  const submitForm = async () => {
    if (readOnly) return;
    try {
      if (editingRow) {
        await api.put("/api/auth/superadmin/db/records/", formData, {
          params: { table: selectedTable, pk: editingRow[pkCol] },
        });
      } else {
        await api.post("/api/auth/superadmin/db/records/", formData, {
          params: { table: selectedTable },
        });
      }
      setShowForm(false);
      loadRecords();
    } catch (e) {
      setError("Save failed");
    }
  };

  const confirmDelete = (row) => setShowDelete(row);

  const doDelete = async (hard = false) => {
    if (!showDelete) return;
    try {
      await api.delete("/api/auth/superadmin/db/records/", {
        params: { table: selectedTable, pk: showDelete[pkCol], hard },
      });
      setShowDelete(null);
      loadRecords();
    } catch (e) {
      setError("Delete failed");
    }
  };

  const doBulkDelete = async (hard = false) => {
    if (!selectedIds.size) return;
    try {
      await api.post("/api/auth/superadmin/db/bulk/", {
        table: selectedTable,
        action: "delete",
        ids: Array.from(selectedIds),
        hard,
      });
      setShowBulkDelete(false);
      setSelectedIds(new Set());
      loadRecords();
    } catch (e) {
      setError("Bulk delete failed");
    }
  };

  const doBulkUpdate = async () => {
    if (!selectedIds.size || !bulkUpdateField) return;
    try {
      await api.post("/api/auth/superadmin/db/bulk/", {
        table: selectedTable,
        action: "update",
        ids: Array.from(selectedIds),
        data: { [bulkUpdateField]: bulkUpdateValue },
      });
      setShowBulkUpdate(false);
      setBulkUpdateField("");
      setBulkUpdateValue("");
      setSelectedIds(new Set());
      loadRecords();
    } catch (e) {
      setError("Bulk update failed");
    }
  };

  const exportData = (format = "xlsx") => {
    if (!selectedTable) return;
    const params = new URLSearchParams({
      table: selectedTable,
      search: search || "",
      filters: JSON.stringify(filters || {}),
      format,
    });
    window.open(`/api/auth/superadmin/db/export/?${params.toString()}`, "_blank");
  };

  const updateFilter = (col, val) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (!val) delete next[col];
      else next[col] = val;
      return next;
    });
    setPage(1);
  };

  const updateFilterRange = (col, key, val) => {
    setFilters((prev) => {
      const next = { ...prev };
      const curr = typeof next[col] === "object" && next[col] ? { ...next[col] } : {};
      if (!val) {
        delete curr[key];
      } else {
        curr[key] = val;
      }
      if (!curr.min && !curr.max && !curr.from && !curr.to) {
        delete next[col];
      } else {
        next[col] = curr;
      }
      return next;
    });
    setPage(1);
  };

  const getInputType = (col) => {
    if (col.data_type === "boolean") return "checkbox";
    if (col.data_type === "date") return "date";
    if (col.data_type && col.data_type.includes("timestamp")) return "datetime-local";
    if (["integer", "bigint", "numeric", "double precision", "real"].includes(col.data_type)) {
      return "number";
    }
    return "text";
  };

  const renderFilterInput = (col) => {
    const type = getInputType(col);
    if (type === "checkbox") {
      return (
        <select
          value={filters[col.name] ?? ""}
          onChange={(e) => updateFilter(col.name, e.target.value)}
        >
          <option value="">All</option>
          <option value="true">True</option>
          <option value="false">False</option>
        </select>
      );
    }
    if (type === "number") {
      return (
        <div className="filter-range">
          <input
            placeholder="Min"
            value={(filters[col.name] && (filters[col.name].min ?? "")) || ""}
            onChange={(e) => updateFilterRange(col.name, "min", e.target.value)}
          />
          <input
            placeholder="Max"
            value={(filters[col.name] && (filters[col.name].max ?? "")) || ""}
            onChange={(e) => updateFilterRange(col.name, "max", e.target.value)}
          />
        </div>
      );
    }
    if (type === "date" || type === "datetime-local") {
      return (
        <div className="filter-range">
          <input
            type={type === "date" ? "date" : "datetime-local"}
            value={(filters[col.name] && (filters[col.name].from ?? "")) || ""}
            onChange={(e) => updateFilterRange(col.name, "from", e.target.value)}
          />
          <input
            type={type === "date" ? "date" : "datetime-local"}
            value={(filters[col.name] && (filters[col.name].to ?? "")) || ""}
            onChange={(e) => updateFilterRange(col.name, "to", e.target.value)}
          />
        </div>
      );
    }
    return (
      <input
        placeholder="Filter"
        value={filters[col.name] || ""}
        onChange={(e) => updateFilter(col.name, e.target.value)}
      />
    );
  };

  const startInlineEdit = (row, col) => {
    if (!pkCol || readOnly || col.is_auto || col.is_primary) return;
    setEditingCell({ id: row[pkCol], col: col.name });
  };

  const confirmInlineUpdate = (row, col, value) => {
    if (value === row[col.name]) {
      setEditingCell(null);
      return;
    }
    setPendingUpdate({ pk: row[pkCol], field: col.name, value });
    setEditingCell(null);
  };

  const doInlineUpdate = async () => {
    if (!pendingUpdate) return;
    try {
      await api.put(
        "/api/auth/superadmin/db/records/",
        { [pendingUpdate.field]: pendingUpdate.value },
        { params: { table: selectedTable, pk: pendingUpdate.pk } }
      );
      setRecords((prev) =>
        prev.map((r) =>
          r[pkCol] === pendingUpdate.pk
            ? { ...r, [pendingUpdate.field]: pendingUpdate.value }
            : r
        )
      );
      setPendingUpdate(null);
      await loadRecords();
    } catch (e) {
      setError("Update failed");
    }
  };

  const renderInput = (col) => {
    const isBool = col.data_type === "boolean";
    const isNumber = ["integer", "bigint", "numeric", "double precision", "real"].includes(
      col.data_type
    );
    const isDate = col.data_type === "date";
    const isDateTime = col.data_type.includes("timestamp");

    const value = formData[col.name] ?? "";

    if (isBool) {
      return (
        <label className="db-checkbox">
          <input
            type="checkbox"
            checked={Boolean(formData[col.name])}
            onChange={(e) =>
              setFormData((p) => ({ ...p, [col.name]: e.target.checked }))
            }
          />
          {col.name}
        </label>
      );
    }

    return (
      <label>
        {col.name}
        <input
          type={isNumber ? "number" : isDate ? "date" : isDateTime ? "datetime-local" : "text"}
          value={value}
          onChange={(e) =>
            setFormData((p) => ({ ...p, [col.name]: e.target.value }))
          }
          required={!col.nullable && !col.is_auto}
        />
      </label>
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="db-console">
      <div className="db-left">
        <div className="db-left-header">
          <h3>Tables</h3>
          <input
            placeholder="Search tables..."
            value={tableSearch}
            onChange={(e) => setTableSearch(e.target.value)}
          />
        </div>
        <div className="db-table-list">
          {filteredTables.map((t) => (
            <button
              key={t.name}
              className={`db-table-item ${
                selectedTable === t.name ? "active" : ""
              }`}
              onClick={() => setSelectedTable(t.name)}
            >
              <span>{t.name}</span>
              {t.read_only && <span className="db-pill">Read-only</span>}
            </button>
          ))}
          {filteredTables.length === 0 && (
            <div className="db-empty">No tables found</div>
          )}
        </div>
      </div>

      <div className="db-right">
        <div className="db-header">
          <div>
            <h2>Database Console</h2>
            <p>{selectedTable || "Select a table"}</p>
          </div>
          <div className="db-header-actions">
            <button className="db-btn ghost" onClick={loadRecords}>
              Refresh
            </button>
            <button className="db-btn" onClick={() => setConfirmExport(true)}>
              Export
            </button>
            <button className="db-btn" onClick={openCreate} disabled={readOnly}>
              Add New
            </button>
          </div>
        </div>

        {readOnly && (
          <div className="db-banner">
            Read-only table. Create/Update/Delete are disabled.
          </div>
        )}
        {error && <div className="db-error">{error}</div>}
        {loading && <div className="db-loading">Loading…</div>}

        <div className="db-toolbar">
          <input
            placeholder="Search records..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <div className="db-toolbar-actions">
            <button
              className="db-btn ghost"
              disabled={!selectedIds.size || readOnly}
              onClick={() => setShowBulkUpdate(true)}
            >
              Bulk Update
            </button>
            <button
              className="db-btn danger"
              disabled={!selectedIds.size || readOnly}
              onClick={() => setShowBulkDelete(true)}
            >
              Bulk Delete
            </button>
          </div>
        </div>

        <div className="db-table">
          <table>
            <thead>
              <tr>
                {pkCol && (
                  <th className="sticky">
                    <input
                      type="checkbox"
                      checked={
                        records.length > 0 &&
                        records.every((r) => selectedIds.has(r[pkCol]))
                      }
                      onChange={(e) => toggleSelectAll(e.target.checked)}
                    />
                  </th>
                )}
                {columns.map((c) => (
                  <th
                    key={c.name}
                    className="sticky sortable"
                    onClick={() => toggleSort(c.name)}
                  >
                    <div className="th-content">
                      <span>{c.name}</span>
                      {sortBy === c.name && (
                        <span className="sort-indicator">
                          {sortDir === "asc" ? "▲" : "▼"}
                        </span>
                      )}
                    </div>
                    <button
                      className="filter-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFilterForCol(c.name);
                      }}
                      title="Filter"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M3 5h18l-7 8v5l-4 2v-7L3 5z"
                          fill="currentColor"
                        />
                      </svg>
                    </button>
                  </th>
                ))}
                <th className="sticky actions-col">Actions</th>
              </tr>
              {showFilters && (
                <tr>
                  {pkCol && <th className="filter-row" />}
                  {columns.map((c) => (
                    <th key={`${c.name}-filter`} className="filter-row">
                      {activeFilterCol === c.name ? renderFilterInput(c) : null}
                    </th>
                  ))}
                  <th className="filter-row" />
                </tr>
              )}
            </thead>
            <tbody>
              {records.map((row) => (
                <tr key={pkCol ? row[pkCol] : JSON.stringify(row)}>
                  {pkCol && (
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(row[pkCol])}
                        onChange={() => toggleSelectRow(row[pkCol])}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td
                      key={`${row[pkCol]}-${c.name}`}
                      className={c.is_primary ? "pk-cell" : "editable-cell"}
                      onDoubleClick={() => startInlineEdit(row, c)}
                    >
                  {editingCell &&
                  editingCell.id === row[pkCol] &&
                  editingCell.col === c.name ? (
                        getInputType(c) === "checkbox" ? (
                          <input
                            autoFocus
                            type="checkbox"
                            defaultChecked={Boolean(row[c.name])}
                            onChange={(e) =>
                              confirmInlineUpdate(row, c, e.target.checked)
                            }
                          />
                        ) : (
                          <input
                            autoFocus
                            type={getInputType(c)}
                            defaultValue={row[c.name] ?? ""}
                            onBlur={(e) =>
                              confirmInlineUpdate(row, c, e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                confirmInlineUpdate(row, c, e.currentTarget.value);
                              }
                            }}
                          />
                        )
                      ) : (
                        String(row[c.name] ?? "")
                      )}
                    </td>
                  ))}
                  <td className="actions-col">
                    <button
                      className="db-btn ghost"
                      onClick={() => openEdit(row)}
                      disabled={readOnly}
                    >
                      Edit
                    </button>
                    <button
                      className="db-btn danger"
                      onClick={() => confirmDelete(row)}
                      disabled={readOnly}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 2} className="db-empty">
                    No records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="db-pagination">
          <div>
            Page {page} of {totalPages}
          </div>
          <div className="db-pagination-actions">
            <button
              className="db-btn ghost"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Prev
            </button>
            <button
              className="db-btn ghost"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </button>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s} / page
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="db-modal">
          <div className="db-modal-inner">
            <h3>{editingRow ? "Edit Record" : "Add Record"}</h3>
            <div className="db-form">
              {columns
                .filter((c) => !c.is_auto)
                .map((c) => (
                  <div key={c.name} className="db-form-row">
                    {renderInput(c)}
                  </div>
                ))}
            </div>
            <div className="db-modal-actions">
              <button className="db-btn ghost" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="db-btn" onClick={() => setConfirmSave(true)} disabled={readOnly}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showDelete && (
        <div className="db-modal">
          <div className="db-modal-inner">
            <h3>Delete Record</h3>
            <p>Are you sure you want to delete this record?</p>
            <div className="db-modal-actions">
              <button className="db-btn ghost" onClick={() => setShowDelete(null)}>
                Cancel
              </button>
              <button className="db-btn danger" onClick={() => doDelete(false)}>
                Soft Delete
              </button>
              <button className="db-btn danger" onClick={() => doDelete(true)}>
                Hard Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {showBulkDelete && (
        <div className="db-modal">
          <div className="db-modal-inner">
            <h3>Bulk Delete</h3>
            <p>Delete {selectedIds.size} selected records?</p>
            <div className="db-modal-actions">
              <button className="db-btn ghost" onClick={() => setShowBulkDelete(false)}>
                Cancel
              </button>
              <button className="db-btn danger" onClick={() => doBulkDelete(false)}>
                Soft Delete
              </button>
              <button className="db-btn danger" onClick={() => doBulkDelete(true)}>
                Hard Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {showBulkUpdate && (
        <div className="db-modal">
          <div className="db-modal-inner">
            <h3>Bulk Update</h3>
            <div className="db-form">
              <label>
                Field
                <select
                  value={bulkUpdateField}
                  onChange={(e) => setBulkUpdateField(e.target.value)}
                >
                  <option value="">Select column</option>
                  {columns
                    .filter((c) => !c.is_auto && c.name !== pkCol)
                    .map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Value
                <input
                  value={bulkUpdateValue}
                  onChange={(e) => setBulkUpdateValue(e.target.value)}
                />
              </label>
            </div>
            <div className="db-modal-actions">
              <button className="db-btn ghost" onClick={() => setShowBulkUpdate(false)}>
                Cancel
              </button>
              <button className="db-btn" onClick={() => setConfirmSave(true)} disabled={readOnly}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingUpdate && (
        <div className="db-modal">
          <div className="db-modal-inner">
            <h3>Confirm Update</h3>
            <p>Update this cell value?</p>
            <div className="db-modal-actions">
              <button className="db-btn ghost" onClick={() => setPendingUpdate(null)}>
                Cancel
              </button>
              <button className="db-btn" onClick={doInlineUpdate} disabled={readOnly}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmSave && (
        <div className="db-modal">
          <div className="db-modal-inner">
            <h3>Confirm Save</h3>
            <p>Are you sure you want to save these changes?</p>
            <div className="db-modal-actions">
              <button className="db-btn ghost" onClick={() => setConfirmSave(false)}>
                Cancel
              </button>
              <button
                className="db-btn"
                onClick={() => {
                  setConfirmSave(false);
                  if (showBulkUpdate) {
                    doBulkUpdate();
                    setShowBulkUpdate(false);
                  } else {
                    submitForm();
                  }
                }}
                disabled={readOnly}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmExport && (
        <div className="db-modal">
          <div className="db-modal-inner">
            <h3>Export Data</h3>
            <p>Export current table with filters/search?</p>
            <label>
              Format
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
              >
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV (.csv)</option>
              </select>
            </label>
            <div className="db-modal-actions">
              <button className="db-btn ghost" onClick={() => setConfirmExport(false)}>
                Cancel
              </button>
              <button
                className="db-btn"
                onClick={() => {
                  setConfirmExport(false);
                  exportData(exportFormat);
                }}
              >
                Export
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
