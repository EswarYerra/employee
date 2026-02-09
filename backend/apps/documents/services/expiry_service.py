from datetime import timedelta
from django.utils import timezone

from apps.documents.models import Document
from apps.documents.services.audit_service import log_action


EXPIRY_WINDOWS = {
    "EXPIRING_30": 30,
    "EXPIRING_7": 7,
    "EXPIRED": 0,
}


def check_and_trigger_expiry_alerts():
    """
    Detect documents nearing expiry and trigger alerts.
    This function is SAFE to run daily.
    """

    today = timezone.now().date()

    for label, days in EXPIRY_WINDOWS.items():
        target_date = today + timedelta(days=days)

        qs = Document.objects.filter(
            expiry_date=target_date,
            lifecycle_status="ACTIVE",
        )

        for doc in qs:
            # 🚫 Avoid duplicate alerts
            if doc.last_expiry_alert_sent == today:
                continue

            # 🔔 Trigger alert (currently audit log)
            log_action(
                user=doc.created_by,
                action=f"DOCUMENT_{label}",
                document=doc,
            )

            # ✅ Mark alert as sent
            doc.last_expiry_alert_sent = today
            doc.save(update_fields=["last_expiry_alert_sent"])
