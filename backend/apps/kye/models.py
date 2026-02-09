from django.db import models
from django.conf import settings
from apps.accounts.models import Role, Tenant

User = settings.AUTH_USER_MODEL


class KYEProfile(models.Model):
    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="kye_profile"
    )
    employee_code = models.CharField(max_length=50, unique=True)
    employment_type = models.CharField(max_length=30)
    joining_date = models.DateField()

    kye_status = models.CharField(
        max_length=20,
        choices=[
            ("incomplete", "Incomplete"),
            ("in_progress", "In Progress"),
            ("verified", "Verified"),
        ],
        default="incomplete",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class KYEChecklistRule(models.Model):
    role = models.ForeignKey(Role, on_delete=models.CASCADE)
    location = models.CharField(max_length=100)
    document_type = models.CharField(max_length=30)
    is_mandatory = models.BooleanField(default=True)
    validity_days = models.IntegerField(null=True, blank=True)


class KYEDocument(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("expired", "Expired"),
        ("reupload_required", "Re-upload Required"),
    ]
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.CASCADE,
        related_name="kye_documents",
    )


    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="kye_documents"
    )

    document_type = models.CharField(max_length=30)
    file = models.FileField(upload_to="kye_documents/")

    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="pending"
    )
    rejection_reason = models.TextField(blank=True, null=True)
    valid_till = models.DateField(null=True, blank=True)

    uploaded_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)   # ✅ added
