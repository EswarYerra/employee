# apps/documents/services/retention.py

from datetime import timedelta
from django.utils import timezone
from django.db.models import Q
from apps.documents.models import Document


def process_document_retention():
    """
    Handles ARCHIVAL after retention period.
    """

    today = timezone.now().date()

    # Documents that are expired but not archived
    expired_docs = Document.objects.filter(
        lifecycle_status="EXPIRED",
        document_type__retention_days__isnull=False,
        expiry_date__isnull=False,
    ).select_related("document_type")

    archived_count = 0

    for doc in expired_docs:
        retention_days = doc.document_type.retention_days
        archive_on = doc.expiry_date + timedelta(days=retention_days)

        if today >= archive_on:
            doc.lifecycle_status = "ARCHIVED"
            doc.save(update_fields=["lifecycle_status"])
            archived_count += 1

    return archived_count
