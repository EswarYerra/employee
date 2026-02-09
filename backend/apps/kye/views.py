from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone

from .models import KYEProfile, KYEDocument
from .serializers import KYEProfileSerializer, KYEDocumentSerializer
from .services import calculate_kye_status


class MyKYEView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, _ = KYEProfile.objects.get_or_create(
            user=request.user,
            defaults={
                "employee_code": f"EMP-{request.user.id}",
                "employment_type": "permanent",
                "joining_date": timezone.now().date(),
            },
        )

        profile.kye_status = calculate_kye_status(request.user)
        profile.save(update_fields=["kye_status"])

        return Response({
            "employee": KYEProfileSerializer(profile).data,
            "tenant": {
                "id": request.user.tenant.id,
                "name": request.user.tenant.name,
            }
        })

class UploadKYEDocumentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get("file")
        document_type = request.data.get("document_type")

        if not file or not document_type:
            return Response(
                {"detail": "file and document_type are required"},
                status=400,
            )

        # 🔑 One document per user per type
        doc, created = KYEDocument.objects.get_or_create(
            user=request.user,
            tenant=request.user.tenant,
            document_type=document_type,
            defaults={
                "file": file,
                "status": "pending",
            },
        )

        # 🔁 RE-UPLOAD CASE
        if not created:
            doc.file = file
            doc.status = "pending"
            doc.rejection_reason = None
            doc.uploaded_at = timezone.now()
            doc.save()

        # 🔄 Reset KYE status
        profile = request.user.kye_profile
        profile.kye_status = "in_progress"
        profile.save(update_fields=["kye_status"])

        return Response(
            KYEDocumentSerializer(doc).data,
            status=201,
        )


class MyKYEDocuments(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        docs = KYEDocument.objects.filter(
            user=request.user
        ).order_by("-uploaded_at")

        return Response(
            KYEDocumentSerializer(docs, many=True).data
        )
