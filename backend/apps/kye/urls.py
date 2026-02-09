from django.urls import path
from .views import MyKYEView, UploadKYEDocumentView, MyKYEDocuments
from . import admin_views

urlpatterns = [
    path("me/", MyKYEView.as_view()),
    path("upload/", UploadKYEDocumentView.as_view()),
    path("my-documents/", MyKYEDocuments.as_view()),

    # Tenant admin only
    path("admin/documents/", admin_views.admin_kye_documents),
    path("admin/documents/<int:pk>/approve/", admin_views.approve_document),
    path("admin/documents/<int:pk>/reject/", admin_views.reject_document),
    path("admin/documents/<int:pk>/reupload/",admin_views.request_reupload),
]