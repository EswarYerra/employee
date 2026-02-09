from django.urls import path
from .views import (
    DocumentUploadAPIView,
    DocumentListAPIView,
    DocumentVersionListAPIView,
    DocumentApprovalAPIView,
    EmployeeDocumentChecklistAPIView,
    DocumentViewAPIView,
    DocumentDownloadAPIView,
)
from apps.documents.views_semantic import DocumentSemanticSearchAPIView


urlpatterns = [
    path("upload/", DocumentUploadAPIView.as_view()),
    path("", DocumentListAPIView.as_view()),
    path("<int:pk>/versions/", DocumentVersionListAPIView.as_view()),
    path("<int:pk>/approve/", DocumentApprovalAPIView.as_view()),
    path("checklist/", EmployeeDocumentChecklistAPIView.as_view()),
    path("<int:pk>/view/", DocumentViewAPIView.as_view()),
    path("<int:pk>/download/", DocumentDownloadAPIView.as_view()),


]
urlpatterns += [
    path(
        "semantic-search/",
        DocumentSemanticSearchAPIView.as_view(),
        name="document-semantic-search",
    ),
]
