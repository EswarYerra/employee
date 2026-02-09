# apps/documents/permissions.py

from rest_framework.permissions import BasePermission
from apps.documents.services import access_service


class CanViewDocument(BasePermission):
    def has_object_permission(self, request, view, obj):
        return access_service.can_view(request.user, obj)
