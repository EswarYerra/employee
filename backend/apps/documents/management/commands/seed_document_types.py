from django.core.management.base import BaseCommand
from apps.documents.models import DocumentType


class Command(BaseCommand):
    help = "Seed default Document Types for HRMS (India standard)"

    def handle(self, *args, **options):
        """
        Global (tenant = NULL) document types.
        These act as defaults for all tenants.
        """

        document_types = [
            # ================= PRE JOINING =================
            {
                "name": "Aadhaar Card",
                "category": "KYC",
                "phase": "PRE_JOINING",
                "is_mandatory": True,
                "has_expiry": False,
                "description": "Government issued Aadhaar identity proof",
            },
            {
                "name": "PAN Card",
                "category": "KYC",
                "phase": "PRE_JOINING",
                "is_mandatory": True,
                "has_expiry": False,
                "description": "Permanent Account Number for tax compliance",
            },
            {
                "name": "Passport",
                "category": "KYC",
                "phase": "PRE_JOINING",
                "is_mandatory": False,
                "has_expiry": True,
                "description": "Passport identity proof (if available)",
            },
            {
                "name": "Offer Letter",
                "category": "HR",
                "phase": "PRE_JOINING",
                "is_mandatory": True,
                "has_expiry": False,
                "description": "Offer letter issued to employee",
            },
            {
                "name": "Address Proof",
                "category": "KYC",
                "phase": "PRE_JOINING",
                "is_mandatory": False,
                "has_expiry": False,
                "description": "Utility bill / rental agreement / bank statement",
            },

            # ================= ONBOARDING =================
            {
                "name": "Appointment Letter",
                "category": "HR",
                "phase": "ONBOARDING",
                "is_mandatory": True,
                "has_expiry": False,
                "description": "Formal appointment confirmation",
            },
            {
                "name": "NDA",
                "category": "LEGAL",
                "phase": "ONBOARDING",
                "is_mandatory": True,
                "has_expiry": False,
                "description": "Non-Disclosure Agreement",
            },
            {
                "name": "Company Policy Acceptance",
                "category": "HR",
                "phase": "ONBOARDING",
                "is_mandatory": True,
                "has_expiry": False,
                "description": "Employee acknowledgement of company policies",
            },
            {
                "name": "Medical Fitness Certificate",
                "category": "HR",
                "phase": "ONBOARDING",
                "is_mandatory": False,
                "has_expiry": False,
                "description": "Medical fitness declaration (if applicable)",
            },

            # ================= ONGOING =================
            {
                "name": "Payslip",
                "category": "PAYROLL",
                "phase": "ONGOING",
                "is_mandatory": False,
                "has_expiry": False,
                "description": "Monthly salary payslips",
            },
            {
                "name": "Investment Proof",
                "category": "PAYROLL",
                "phase": "ONGOING",
                "is_mandatory": False,
                "has_expiry": False,
                "description": "Tax saving investment proofs",
            },
            {
                "name": "Background Verification Report",
                "category": "LEGAL",
                "phase": "ONGOING",
                "is_mandatory": False,
                "has_expiry": False,
                "description": "Employee background verification report",
            },
        ]

        created = 0
        updated = 0

        for data in document_types:
            obj, is_created = DocumentType.objects.get_or_create(
                name=data["name"],
                tenant=None,  # 🌍 Global default
                defaults={
                    "category": data["category"],
                    "phase": data["phase"],
                    "is_mandatory": data["is_mandatory"],
                    "has_expiry": data["has_expiry"],
                    "description": data["description"],
                },
            )

            if is_created:
                created += 1
            else:
                # Optional: keep defaults in sync if re-run
                changed = False
                for field in [
                    "category",
                    "phase",
                    "is_mandatory",
                    "has_expiry",
                    "description",
                ]:
                    if getattr(obj, field) != data[field]:
                        setattr(obj, field, data[field])
                        changed = True

                if changed:
                    obj.save()
                    updated += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"✅ DocumentType seeding completed | Created: {created}, Updated: {updated}"
            )
        )
