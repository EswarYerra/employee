from rest_framework import serializers
from .models import (
    Document,
    DocumentVersion,
    DocumentMetadata,
)

# ---------- Metadata ----------

class DocumentMetadataSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentMetadata
        fields = ["key", "value"]


# ---------- Version ----------

class DocumentVersionSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.CharField(
        source="uploaded_by.get_full_name", read_only=True
    )

    class Meta:
        model = DocumentVersion
        fields = [
            "id",
            "version_number",
            "uploaded_by_name",
            "uploaded_at",
            "change_note",
        ]


# ---------- Document ----------

class DocumentSerializer(serializers.ModelSerializer):
    metadata = DocumentMetadataSerializer(many=True, read_only=True)
    versions_count = serializers.IntegerField(
        source="versions.count", read_only=True
    )
    created_by_name = serializers.CharField(
        source="created_by.get_full_name", read_only=True
    )

    class Meta:
        model = Document
        fields = [
            "id",
            "owner_type",
            "owner_id",
            "category",
            "title",
            "description",
            "status",
            "is_confidential",
            "created_by_name",
            "created_at",
            "versions_count",
            "metadata",
        ]
 