from datetime import timedelta
from django.utils import timezone
from django.db import transaction

from apps.documents.models import Document


@transaction.atomic
def process_document_retention(*, tenant=None, dry_run=False):
    """
    Enforces expiry + retention rules.

    - EXPIRED: expiry_date < today
    - ARCHIVED: expiry_date + retention_days < today

    tenant   → process single tenant (SaaS-safe)
    dry_run  → no DB writes (for testing)
    """

    today = timezone.now().date()

    qs = Document.objects.select_related("document_type")

    if tenant:
        qs = qs.filter(tenant=tenant)

    # ----------------------------------
    # 1️⃣ EXPIRE DOCUMENTS
    # ----------------------------------
    expired_docs = qs.filter(
        expiry_date__isnull=False,
        expiry_date__lt=today,
        lifecycle_status="ACTIVE",
    )

    if not dry_run:
        expired_docs.update(lifecycle_status="EXPIRED")

    # ----------------------------------
    # 2️⃣ ARCHIVE DOCUMENTS (RETENTION)
    # ----------------------------------
    archive_candidates = qs.filter(
        lifecycle_status="EXPIRED",
        document_type__retention_days__isnull=False,
    )

    to_archive_ids = []

    for doc in archive_candidates:
        retention_days = doc.document_type.retention_days
        archive_date = doc.expiry_date + timedelta(days=retention_days)

        if archive_date < today:
            to_archive_ids.append(doc.id)

    if not dry_run and to_archive_ids:
        Document.objects.filter(id__in=to_archive_ids).update(
            lifecycle_status="ARCHIVED"
        )

    return {
        "expired": expired_docs.count(),
        "archived": len(to_archive_ids),
        "dry_run": dry_run,
    }
