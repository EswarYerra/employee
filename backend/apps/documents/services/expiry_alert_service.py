# apps/documents/services/expiry_alert_service.py

from django.utils import timezone
from apps.documents.models import Document
import logging

logger = logging.getLogger("documents.expiry")

ALERT_DAYS = [30, 15, 7]


def process_document_expiry_alert(document: Document):
    today = timezone.now().date()

    if not document.expiry_date:
        return

    days_left = (document.expiry_date - today).days

    # 🔴 Expired
    if days_left < 0:
        if document.lifecycle_status != "EXPIRED":
            document.lifecycle_status = "EXPIRED"
            document.save(update_fields=["lifecycle_status"])

            logger.warning(
                f"[DOC-EXPIRY] Document expired | doc_id={document.id}"
            )
        return

    # 🟡 Reminder alerts
    if days_left in ALERT_DAYS:
        if document.last_expiry_alert_sent == today:
            return  # prevent duplicate alert

        logger.info(
            f"[DOC-EXPIRY-ALERT] {days_left}-day reminder | "
            f"doc_id={document.id} tenant={document.tenant_id}"
        )

        document.last_expiry_alert_sent = today
        document.save(update_fields=["last_expiry_alert_sent"])
