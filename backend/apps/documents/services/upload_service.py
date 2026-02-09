from django.db import transaction
from django.db.models import F, Max
from apps.documents.models import (
    Document,
    DocumentVersion,
    DocumentType,
    DocumentMetadata,
)
from apps.documents.services.access_service import assign_default_access


@transaction.atomic
def handle_document_upload(
    *,
    file,
    tenant,
    owner_type,
    owner_id,
    user,
    category,
    title,
    document_type=None,
    expiry_date=None,
    change_note="",
):
    """
    Handles BOTH:
    - first upload
    - re-upload (versioning)
    """

    # 1️⃣ Resolve document type
    document_type_obj = None
    if document_type:
        document_type_obj = DocumentType.objects.get(id=document_type)

    # 2️⃣ Enforce expiry rule
    if document_type_obj and document_type_obj.has_expiry and not expiry_date:
        raise ValueError("expiry_date is required for this document type")

    # 3️⃣ Check if document already exists (RE-UPLOAD CASE)
    document = Document.objects.filter(
        tenant=tenant,
        owner_type=owner_type,
        owner_id=owner_id,
        document_type=document_type_obj,
    ).first()

    is_new_document = document is None

    # 4️⃣ Create document ONLY if first upload
    if is_new_document:
        document = Document.objects.create(
            tenant=tenant,
            owner_type=owner_type,
            owner_id=owner_id,
            category=category,
            title=title,
            document_type=document_type_obj,
            created_by=user,
            original_filename=file.name,
            expiry_date=expiry_date,
            lifecycle_status="ACTIVE",
            version_count=0,
        )

    # 5️⃣ Create new version (ALWAYS)
    next_version = (
        document.versions.aggregate(
            max=Max("version_number")
        )["max"] or 0
    ) + 1

    version = DocumentVersion.objects.create(
        document=document,
        version_number=next_version,
        file=file,
        uploaded_by=user,
        change_note=change_note,
    )

    # 6️⃣ Update document state
    document.current_version = version
    document.version_count = next_version

    # 🔑 RESET AFTER RE-UPLOAD
    if document.status == "REUPLOAD_REQUIRED":
        document.status = "PENDING"
        document.reupload_reason = ""

    document.save(update_fields=[
        "current_version",
        "version_count",
        "status",
        "reupload_reason",
    ])

    # 7️⃣ RBAC (only once)
    if is_new_document:
        assign_default_access(document, user)

    # 8️⃣ Metadata (only once)
    if is_new_document:
        metadata_defaults = {
            "employee_id": str(owner_id),
            "owner_type": owner_type,
            "category": category,
            "document_type": document_type_obj.name if document_type_obj else "",
            "uploaded_by": str(user.id),
            "source": "USER" if owner_type == "EMPLOYEE" else "ADMIN",
        }

        for key, value in metadata_defaults.items():
            if value:
                DocumentMetadata.objects.create(
                    document=document,
                    key=key,
                    value=value,
                )

    # 9️⃣ Increment document type count ONLY ON FIRST UPLOAD
    if is_new_document and document_type_obj:
        DocumentType.objects.filter(
            id=document_type_obj.id
        ).update(
            documents_count=F("documents_count") + 1
        )

    return document
