from django.core.management.base import BaseCommand
from apps.documents.services.expiry_service import (
    check_and_trigger_expiry_alerts
)


class Command(BaseCommand):
    help = "Check document expiry and trigger alerts"

    def handle(self, *args, **options):
        check_and_trigger_expiry_alerts()
        self.stdout.write(
            self.style.SUCCESS("Document expiry check completed")
        )
