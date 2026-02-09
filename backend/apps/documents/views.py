from rest_framework.views import APIView
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.http import FileResponse
from django.core.files.storage import default_storage

from .models import Document, DocumentVersion, DocumentMetadata
from .serializers import (
    DocumentSerializer,
    DocumentVersionSerializer,
) 
from .services.upload_service import handle_document_upload
from .services import access_service
from .services.audit_service import log_action
from apps.documents.services.checklist_service import (
    get_employee_document_checklist
)

class DocumentUploadAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        document_type_id = request.data.get("document_type")

        if not document_type_id:
            return Response(
                {"detail": "document_type is required"},
                status=400,
            )

        expiry_date = request.data.get("expiry_date")

        doc = handle_document_upload(
            file=request.FILES["file"],
            tenant=request.user.tenant,
            owner_type=request.data["owner_type"],
            owner_id=request.user.id,
            user=request.user,
            category=request.data["category"],
            title=request.data["title"],
            document_type=document_type_id,
            expiry_date=expiry_date,   # ✅ ADD THIS
        )


        return Response({"id": doc.id}, status=201)

class DocumentListAPIView(ListAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Document.objects.filter(tenant=user.tenant)

        # 🔒 Hide confidential docs from employees
        if not user.is_tenant_admin and not user.is_superadmin:
            qs = qs.filter(is_confidential=False)

        owner_type = self.request.query_params.get("owner_type")
        owner_id = self.request.query_params.get("owner_id")

        if owner_type:
            qs = qs.filter(owner_type=owner_type)
        if owner_id:
            qs = qs.filter(owner_id=owner_id)

        return qs.order_by("-created_at")
class DocumentVersionListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        document = get_object_or_404(Document, pk=pk)

        if not access_service.can_view(request.user, document):
            return Response({"detail": "Forbidden"}, status=403)

        versions = document.versions.all().order_by("-version_number")
        serializer = DocumentVersionSerializer(versions, many=True)
        return Response(serializer.data)
    

class DocumentApprovalAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        document = get_object_or_404(Document, pk=pk)

        if not request.user.is_tenant_admin:
            return Response({"detail": "Forbidden"}, status=403)

        status_value = request.data.get("status")
        reason = request.data.get("reason", "").strip()

        allowed_statuses = [
            "APPROVED",
            "REJECTED",
            "REUPLOAD_REQUIRED",
        ]

        if status_value not in allowed_statuses:
            return Response({"detail": "Invalid status"}, status=400)

        # 🔴 Enforce reason when reupload is requested
        if status_value == "REUPLOAD_REQUIRED" and not reason:
            return Response(
                {"detail": "Re-upload reason is required"},
                status=400
            )

        document.status = status_value
        document.reupload_reason = (
            reason if status_value == "REUPLOAD_REQUIRED" else ""
        )

        document.save(update_fields=["status", "reupload_reason"])

        log_action(
            user=request.user,
            action=f"STATUS_{status_value}",
            document=document,
        )

        return Response({
            "status": document.status,
            "reupload_reason": document.reupload_reason,
        })



class EmployeeDocumentChecklistAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        checklist = get_employee_document_checklist(request.user)
        return Response(checklist)
    
    
import mimetypes
from django.http import FileResponse

class DocumentViewAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        document = get_object_or_404(Document, pk=pk)

        if not access_service.can_view(request.user, document):
            return Response({"detail": "Forbidden"}, status=403)

        file_field = document.current_version.file
        file = file_field.open("rb")

        # ✅ Guess content type safely from filename
        content_type, _ = mimetypes.guess_type(file_field.name)
        content_type = content_type or "application/octet-stream"

        response = FileResponse(file)
        response["Content-Type"] = content_type
        response["Content-Disposition"] = (
            f'inline; filename="{document.original_filename}"'
        )

        return response

class DocumentDownloadAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        document = get_object_or_404(Document, pk=pk)

        if not access_service.can_download(request.user, document):
            return Response({"detail": "Forbidden"}, status=403)

        file = document.current_version.file.open("rb")

        response = FileResponse(file, as_attachment=True)
        response["Content-Type"] = "application/octet-stream"
        response["Content-Disposition"] = (
            f'attachment; filename="{document.original_filename}"'
        )

        return response

class DocumentMetadataUpdateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        document = get_object_or_404(Document, pk=pk)

        if not access_service.can_edit(request.user, document):
            return Response({"detail": "Forbidden"}, status=403)

        metadata = request.data.get("metadata", [])

        for item in metadata:
            DocumentMetadata.objects.update_or_create(
                document=document,
                key=item["key"],
                defaults={"value": item["value"]},
            )

        return Response({"detail": "Metadata updated"})
