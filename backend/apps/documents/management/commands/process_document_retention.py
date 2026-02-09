from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta

from apps.documents.models import Document


class Command(BaseCommand):
    help = "Archive expired documents after retention period"

    def handle(self, *args, **options):
        today = timezone.now().date()

        expired_docs = Document.objects.filter(
            lifecycle_status="EXPIRED",
            expiry_date__isnull=False,
            document_type__isnull=False,
        )

        archived_count = 0

        for doc in expired_docs:
            retention_days = doc.document_type.retention_days

            if not retention_days:
                continue

            retention_end_date = doc.expiry_date + timedelta(days=retention_days)

            if today > retention_end_date:
                doc.lifecycle_status = "ARCHIVED"
                doc.save(update_fields=["lifecycle_status"])
                archived_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Document retention processing completed. Archived {archived_count} documents."
            )
        )
