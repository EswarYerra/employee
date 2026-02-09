from .models import KYEDocument, KYEChecklistRule


def calculate_kye_status(user):
    total_docs = KYEDocument.objects.filter(user=user).count()

    if total_docs == 0:
        return "incomplete"

    approved = KYEDocument.objects.filter(
        user=user, status="approved"
    ).count()

    pending = KYEDocument.objects.filter(
        user=user, status="pending"
    ).count()

    rejected = KYEDocument.objects.filter(
        user=user, status="rejected"
    ).count()

    if pending > 0:
        return "in_progress"

    if approved == total_docs and approved > 0:
        return "verified"

    if rejected > 0:
        return "incomplete"

    return "incomplete"