# apps/documents/management/commands/check_document_expiry_alerts.py

from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.documents.models import Document
from apps.documents.services.expiry_alert_service import (
    process_document_expiry_alert,
)


class Command(BaseCommand):
    help = "Check document expiry and trigger alerts"

    def handle(self, *args, **options):
        today = timezone.now().date()

        documents = Document.objects.filter(
            expiry_date__isnull=False,
            lifecycle_status="ACTIVE",
        )

        for document in documents:
            process_document_expiry_alert(document)

        self.stdout.write(
            self.style.SUCCESS("Document expiry alert check completed")
        )
