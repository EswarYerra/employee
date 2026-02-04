from django.db.models import Q
from apps.documents.models import DocumentType, Document


def get_employee_document_checklist(user):
    # 1️⃣ Applicable document types (global + tenant) – EXCLUDE KYC
    doc_types = DocumentType.objects.filter(
        Q(tenant__isnull=True) | Q(tenant=user.tenant)
    )
    # 2️⃣ Uploaded documents for this employee
    uploaded_docs = (
        Document.objects
        .filter(
            tenant=user.tenant,
            owner_type="EMPLOYEE",
            owner_id=user.id,
            document_type__isnull=False,
        )
        .select_related("document_type")
    )

    uploaded_map = {
        doc.document_type_id: doc
        for doc in uploaded_docs
    }

    checklist = []

    # ✅ FIXED LOOP
    for doc_type in doc_types:
        uploaded_doc = uploaded_map.get(doc_type.id)

        checklist.append({
            "document_type_id": doc_type.id,
            "name": doc_type.name,
            "category": doc_type.category,
            "phase": doc_type.phase,
            "is_mandatory": doc_type.is_mandatory,
            "has_expiry": doc_type.has_expiry,

            # upload info
            "uploaded": uploaded_doc is not None,
            "document_id": uploaded_doc.id if uploaded_doc else None,

            # status
            "status": uploaded_doc.status if uploaded_doc else "MISSING",
            "lifecycle_status": uploaded_doc.lifecycle_status if uploaded_doc else None,
                    # 🔑 re-upload reason (only when applicable)
            "reupload_reason": (
                uploaded_doc.reupload_reason
                if uploaded_doc and uploaded_doc.status == "REUPLOAD_REQUIRED"
                else ""
            ),

            "created_at": uploaded_doc.created_at if uploaded_doc else None,
            "updated_at": uploaded_doc.updated_at if uploaded_doc else None,
        })

    return checklist
