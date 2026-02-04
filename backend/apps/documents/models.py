from django.db import models
from django.conf import settings


# =====================================================
# Document Type / Definition
# =====================================================

class DocumentType(models.Model):
    PHASE_CHOICES = [
        ("PRE_JOINING", "Pre Joining"),
        ("ONBOARDING", "Onboarding"),
        ("ONGOING", "Ongoing"),
    ]

    tenant = models.ForeignKey(
        "accounts.Tenant",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )

    name = models.CharField(max_length=100)
    category = models.CharField(
        max_length=20,
        choices=[
            ("KYC", "KYC"),
            ("HR", "HR"),
            ("PAYROLL", "Payroll"),
            ("LEGAL", "Legal"),
        ],
    )

    phase = models.CharField(max_length=20, choices=PHASE_CHOICES)

    is_mandatory = models.BooleanField(default=True)
    has_expiry = models.BooleanField(default=False)

    # 🔁 Retention
    retention_days = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Days to retain document AFTER expiry"
    )

    # 📊 COUNT FIELD (NEW)
    documents_count = models.PositiveIntegerField(default=0)

    # 🧾 SaaS audit
    created_by = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="created_document_types"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    is_active = models.BooleanField(default=True)

    description = models.TextField(blank=True)

    class Meta:
        unique_together = ("tenant", "name")

    def __str__(self):
        return self.name


# =====================================================
# Document (Logical Container)
# =====================================================

class Document(models.Model):
    OWNER_TYPES = [
        ("SYSTEM", "System"),
        ("TENANT", "Tenant"),
        ("DEPARTMENT", "Department"),
        ("EMPLOYEE", "Employee"),
    ]

    CATEGORY_CHOICES = [
        ("KYC", "KYC"),
        ("HR", "HR"),
        ("PAYROLL", "Payroll"),
        ("LEGAL", "Legal"),
    ]

    tenant = models.ForeignKey("accounts.Tenant", on_delete=models.CASCADE)

    document_type = models.ForeignKey(
        DocumentType,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    owner_type = models.CharField(max_length=20, choices=OWNER_TYPES)
    owner_id = models.PositiveIntegerField(null=True, blank=True)

    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    is_confidential = models.BooleanField(default=False)
    version_count = models.PositiveIntegerField(default=1)

    status = models.CharField(
        max_length=30,
        choices=[
            ("PENDING", "Pending"),
            ("APPROVED", "Approved"),
            ("REJECTED", "Rejected"),
            ("REUPLOAD_REQUIRED", "Re-upload Required"),
        ],
        default="PENDING",
    )
    reupload_reason = models.TextField(
    blank=True,
    help_text="Reason provided by admin for re-upload request"
)
 

    LIFECYCLE_CHOICES = [
        ("ACTIVE", "Active"),
        ("EXPIRED", "Expired"),
        ("ARCHIVED", "Archived"),

    ]

    expiry_date = models.DateField(
        null=True,
        blank=True,
        help_text="Expiry date for documents that require validity"
    )

    lifecycle_status = models.CharField(
        max_length=20,
        choices=LIFECYCLE_CHOICES,
        default="ACTIVE"
    )
    last_expiry_alert_sent = models.DateField(
        null=True,
        blank=True,
        help_text="Last date an expiry alert was sent"
    )

    
    
    current_version = models.ForeignKey(
        "DocumentVersion",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)   # ✅ added
    original_filename = models.CharField(
        max_length=255,
        blank=True
    )

# =====================================================
# Document Version (Physical File)
# =====================================================

class DocumentVersion(models.Model):
    document = models.ForeignKey(
        Document,
        related_name="versions",
        on_delete=models.CASCADE
    )

    version_number = models.PositiveIntegerField()

    file = models.FileField(
        upload_to="private/documents/",
    )

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)  # already exists
    created_at = models.DateTimeField(auto_now_add=True)  # ✅ ADD

    change_note = models.CharField(max_length=255, blank=True)


# =====================================================
# Document Metadata
# =====================================================

class DocumentMetadata(models.Model):
    document = models.ForeignKey(
        Document,
        related_name="metadata",
        on_delete=models.CASCADE
    )

    key = models.CharField(max_length=100)
    value = models.CharField(max_length=255)

    created_at = models.DateTimeField(auto_now_add=True)  # ✅ ADD

    class Meta:
        unique_together = ("document", "key")

# =====================================================
# Document Access (RBAC)
# =====================================================

class DocumentAccess(models.Model):
    document = models.ForeignKey(Document, on_delete=models.CASCADE)
    role = models.ForeignKey("accounts.Role", on_delete=models.CASCADE)

    can_view = models.BooleanField(default=False)
    can_download = models.BooleanField(default=False)
    can_edit = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)  # ✅ ADD
 
class DocumentEmbedding(models.Model):
    tenant = models.ForeignKey(
        "accounts.Tenant",
        on_delete=models.CASCADE,
        db_index=True
    )

    document = models.ForeignKey(
        "documents.Document",
        on_delete=models.CASCADE,
        related_name="embeddings"
    )

    document_version = models.ForeignKey(
        "documents.DocumentVersion",
        on_delete=models.CASCADE,
        related_name="embeddings"
    )

    chunk_index = models.PositiveIntegerField()

    text = models.TextField()

    vector = models.JSONField()

    embedding_model = models.CharField(
        max_length=100,
        default="local-mini"
    )

    usage_count = models.PositiveIntegerField(default=0)

    is_active = models.BooleanField(default=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
