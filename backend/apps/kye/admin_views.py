from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.shortcuts import get_object_or_404

from .models import KYEDocument
from .serializers import KYEDocumentAdminSerializer
from django.utils.timezone import now
from .services import calculate_kye_status



@api_view(["GET"])
@permission_classes([IsAuthenticated])
def admin_kye_documents(request):
    user = request.user

    # 🔐 Tenant admin only
    if not getattr(user, "is_tenant_admin", False):
        return Response({"detail": "Not allowed"}, status=403)

    # ✅ SAFE: filter via user → tenant
    tenant = getattr(user, "tenant", None)
    if tenant is None:
        return Response([], status=200)

    docs = (
        KYEDocument.objects
        .select_related("user")
        .filter(user__tenant=tenant)
        .order_by("-uploaded_at")
    )

    serializer = KYEDocumentAdminSerializer(docs, many=True)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def approve_document(request, pk):
    if not request.user.is_tenant_admin:
        return Response({"detail": "Not allowed"}, status=403)

    doc = get_object_or_404(KYEDocument, pk=pk)

    doc.status = "approved"
    doc.rejection_reason = ""
    doc.verified_at = now()
    doc.save()

    profile = doc.user.kye_profile
    profile.kye_status = calculate_kye_status(doc.user)
    profile.save()

    return Response({"success": True})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reject_document(request, pk):
    if not request.user.is_tenant_admin:
        return Response({"detail": "Not allowed"}, status=403)

    reason = request.data.get("reason", "")
    doc = get_object_or_404(KYEDocument, pk=pk)

    doc.status = "rejected"
    doc.rejection_reason = reason
    doc.save()

    profile = doc.user.kye_profile
    profile.kye_status = "incomplete"
    profile.save()

    return Response({"success": True})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def request_reupload(request, pk):
    if not request.user.is_tenant_admin:
        return Response({"detail": "Not allowed"}, status=403)

    reason = request.data.get("reason", "Re-upload required")
    doc = get_object_or_404(KYEDocument, pk=pk)

    doc.status = "reupload_required"
    doc.rejection_reason = reason
    doc.verified_at = None
    doc.save()

    # downgrade KYE status
    profile = doc.user.kye_profile
    profile.kye_status = "in_progress"
    profile.save()

    return Response({"success": True})