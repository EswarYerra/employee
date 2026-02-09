from rest_framework import serializers
from .models import KYEProfile, KYEDocument


class KYEProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = KYEProfile
        fields = "__all__"
        read_only_fields = ("user", "kye_status")


class KYEDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = KYEDocument
        fields = "__all__"
        read_only_fields = ("user", "status")


class KYEDocumentAdminSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.username", read_only=True)
    employee_code = serializers.SerializerMethodField()
    tenant_name = serializers.SerializerMethodField()

    class Meta:
        model = KYEDocument
        fields = [
            "id",
            "document_type",
            "status",
            "rejection_reason",
            "uploaded_at",
            "user_name",
            "employee_code",
            "tenant_name",
        ]

    def get_employee_code(self, obj):
        return getattr(obj.user.kye_profile, "employee_code", "-")

    def get_tenant_name(self, obj):
        tenant = getattr(obj.user, "tenant", None)
        return getattr(tenant, "name", "-")

