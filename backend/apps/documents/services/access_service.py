from django.utils import timezone
from apps.documents.models import DocumentAccess


# ============================
# Helpers
# ============================

def _get_user_roles(user):
    if hasattr(user, "roles"):
        return user.roles.all()
    if hasattr(user, "role"):
        return [user.role]
    return []


def _is_expired(document):
    """
    PURE check only.
    NO DB writes here.
    """
    return (
        document.expiry_date
        and document.expiry_date < timezone.now().date()
    )


def _is_archived(document):
    return document.lifecycle_status == "ARCHIVED"


# ============================
# VIEW PERMISSION
# ============================

def can_view(user, document):
    # 🔒 Archived → SUPERADMIN,tenantadmin ONLY (audit/legal)
    if _is_archived(document):
            return (
                getattr(user, "is_superadmin", False)
                or getattr(user, "is_tenant_admin", False)
            )
    # 🔑 Superadmin → always allowed
    if user.is_superadmin:
        return True

    # 🔑 Tenant admin → allowed (even expired)
    if user.is_tenant_admin:
        return True

    # ⛔ Expired → blocked for employees
    if _is_expired(document):
        return False

    # 🔒 Confidential → blocked for employees
    if document.is_confidential:
        return False

    # 👤 Employee → RBAC
    roles = _get_user_roles(user)

    return DocumentAccess.objects.filter(
        document=document,
        role__in=roles,
        can_view=True,
    ).exists()


# ============================
# DOWNLOAD PERMISSION
# ============================

def can_download(user, document):
    # 🔒 Archived → tenant admin OR superadmin
    if _is_archived(document):
        return (
            getattr(user, "is_superadmin", False)
            or getattr(user, "is_tenant_admin", False)
        )
    # 🔑 Superadmin → always allowed
    if user.is_superadmin:
        return True

    # 🔑 Tenant admin → allowed
    if user.is_tenant_admin:
        return True

    # ⛔ Expired → blocked for employees
    if _is_expired(document):
        return False

    # 🔒 Confidential → blocked for employees
    if document.is_confidential:
        return False

    # 👤 Employee → RBAC
    roles = _get_user_roles(user)

    return DocumentAccess.objects.filter(
        document=document,
        role__in=roles,
        can_download=True,
    ).exists()


# ============================
# EDIT PERMISSION
# ============================

def can_edit(user, document):
    # ❌ Archived / Expired → no editing
    if _is_archived(document) or _is_expired(document):
        return False

    # 🔑 Superadmin / Tenant admin → allowed
    if user.is_superadmin or user.is_tenant_admin:
        return True

    # 👤 Employee → RBAC
    roles = _get_user_roles(user)

    return DocumentAccess.objects.filter(
        document=document,
        role__in=roles,
        can_edit=True,
    ).exists()


# ============================
# DEFAULT ACCESS ON UPLOAD
# ============================

def assign_default_access(document, uploader):
    """
    Used ONLY for employee access.
    Admins never depend on this.
    """
    roles = _get_user_roles(uploader)

    for role in roles:
        role_name = (role.role_name or "").lower()

        DocumentAccess.objects.get_or_create(
            document=document,
            role=role,
            defaults={
                "can_view": True,
                "can_download": True,
                "can_edit": role_name in [
                    "tenant admin",
                    "admin",
                    "super admin",
                ],
            },
        )
