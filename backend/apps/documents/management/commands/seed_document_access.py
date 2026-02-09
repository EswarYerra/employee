from django.core.management.base import BaseCommand
from apps.documents.models import Document
from apps.documents.services.access_service import assign_default_access


class Command(BaseCommand):
    help = "Backfill missing document access permissions"

    def handle(self, *args, **options):
        fixed = 0

        for doc in Document.objects.all():
            if not doc.created_by:
                continue

            assign_default_access(doc, doc.created_by)
            fixed += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"DocumentAccess backfilled for {fixed} documents"
            )
        )
