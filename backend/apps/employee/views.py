from django.shortcuts import get_object_or_404
from django.db import IntegrityError
from django.contrib.auth import get_user_model
from django.utils.text import get_valid_filename
from rest_framework import permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Employee,
    EmployeePersonalInfo,
    EmployeeContact,
    EmployeeEmployment,
    EmployeeJob,
    EmployeeOrg,
    EmployeeCompensation,
    EmployeeBank,
    EmployeeTax,
    EmployeeStatutory,
    EmployeeEducation,
    EmployeeExperience,
    EmployeeSkill,
    EmployeeDocument,
    EmployeeAttendance,
    EmployeeLeaveHistory,
    EmployeePayroll,
    EmployeeAttendanceConfig,
    EmployeeLeavePolicy,
    EmployeePayrollConfig,
    EmployeePerformance,
    EmployeeTraining,
    EmployeeAsset,
    EmployeeAccessRole,
    EmployeeExit,
    EmployeeAuditLog,
    EmployeeFieldValidation,
)
from .serializers import (
    EmployeeSerializer,
    EmployeePersonalInfoSerializer,
    EmployeeContactSerializer,
    EmployeeEmploymentSerializer,
    EmployeeJobSerializer,
    EmployeeOrgSerializer,
    EmployeeCompensationSerializer,
    EmployeeBankSerializer,
    EmployeeTaxSerializer,
    EmployeeStatutorySerializer,
    EmployeeEducationSerializer,
    EmployeeExperienceSerializer,
    EmployeeSkillSerializer,
    EmployeeDocumentSerializer,
    EmployeeAttendanceSerializer,
    EmployeeLeaveHistorySerializer,
    EmployeePayrollSerializer,
    EmployeeAttendanceConfigSerializer,
    EmployeeLeavePolicySerializer,
    EmployeePayrollConfigSerializer,
    EmployeePerformanceSerializer,
    EmployeeTrainingSerializer,
    EmployeeAssetSerializer,
    EmployeeAccessRoleSerializer,
    EmployeeExitSerializer,
    EmployeeAuditLogSerializer,
    EmployeeFieldValidationSerializer,
    EmployeeProfileSerializer,
)


class EmployeeSectionView(APIView):
    model = None
    serializer_class = None
    multiple = False
    permission_classes = [permissions.IsAdminUser]

    def get_employee(self, employee_id):
        return get_object_or_404(Employee, id=employee_id)

    def get(self, request, employee_id):
        if self.model is Employee:
            instance = get_object_or_404(Employee, id=employee_id)
            serializer = self.serializer_class(instance)
            return Response(serializer.data, status=status.HTTP_200_OK)

        employee = self.get_employee(employee_id)
        if self.multiple:
            queryset = self.model.objects.filter(employee=employee)
            serializer = self.serializer_class(queryset, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)

        instance = self.model.objects.filter(employee=employee).first()
        if not instance:
            return Response({}, status=status.HTTP_200_OK)
        serializer = self.serializer_class(instance)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, employee_id):
        if self.model is Employee:
            instance, _created = Employee.objects.update_or_create(
                id=employee_id, defaults=request.data
            )
            serializer = self.serializer_class(instance)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        employee = self.get_employee(employee_id)
        if self.multiple:
            serializer = self.serializer_class(data=request.data)
            if serializer.is_valid():
                serializer.save(employee=employee)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        instance = self.model.objects.filter(employee=employee).first()
        serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(employee=employee)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, employee_id):
        if self.model is Employee:
            instance = get_object_or_404(Employee, id=employee_id)
            serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        employee = self.get_employee(employee_id)
        if self.multiple:
            record_id = request.data.get("id")
            if not record_id:
                return Response(
                    {"detail": "id is required for updates"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            instance = get_object_or_404(self.model, id=record_id, employee=employee)
            serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save(employee=employee)
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        instance = self.model.objects.filter(employee=employee).first()
        serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(employee=employee)
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EmployeeCoreView(EmployeeSectionView):
    model = Employee
    serializer_class = EmployeeSerializer


class EmployeePersonalInfoView(EmployeeSectionView):
    model = EmployeePersonalInfo
    serializer_class = EmployeePersonalInfoSerializer


class EmployeeContactView(EmployeeSectionView):
    model = EmployeeContact
    serializer_class = EmployeeContactSerializer


class EmployeeEmploymentView(EmployeeSectionView):
    model = EmployeeEmployment
    serializer_class = EmployeeEmploymentSerializer


class EmployeeJobView(EmployeeSectionView):
    model = EmployeeJob
    serializer_class = EmployeeJobSerializer


class EmployeeOrgView(EmployeeSectionView):
    model = EmployeeOrg
    serializer_class = EmployeeOrgSerializer


class EmployeeCompensationView(EmployeeSectionView):
    model = EmployeeCompensation
    serializer_class = EmployeeCompensationSerializer


class EmployeeBankView(EmployeeSectionView):
    model = EmployeeBank
    serializer_class = EmployeeBankSerializer


class EmployeeTaxView(EmployeeSectionView):
    model = EmployeeTax
    serializer_class = EmployeeTaxSerializer


class EmployeeStatutoryView(EmployeeSectionView):
    model = EmployeeStatutory
    serializer_class = EmployeeStatutorySerializer


class EmployeeEducationView(EmployeeSectionView):
    model = EmployeeEducation
    serializer_class = EmployeeEducationSerializer
    multiple = True


class EmployeeExperienceView(EmployeeSectionView):
    model = EmployeeExperience
    serializer_class = EmployeeExperienceSerializer
    multiple = True


class EmployeeSkillView(EmployeeSectionView):
    model = EmployeeSkill
    serializer_class = EmployeeSkillSerializer
    multiple = True


class EmployeeDocumentView(EmployeeSectionView):
    model = EmployeeDocument
    serializer_class = EmployeeDocumentSerializer
    multiple = True


class EmployeeAttendanceConfigView(EmployeeSectionView):
    model = EmployeeAttendanceConfig
    serializer_class = EmployeeAttendanceConfigSerializer


class EmployeeLeavePolicyView(EmployeeSectionView):
    model = EmployeeLeavePolicy
    serializer_class = EmployeeLeavePolicySerializer
    multiple = True


class EmployeePayrollConfigView(EmployeeSectionView):
    model = EmployeePayrollConfig
    serializer_class = EmployeePayrollConfigSerializer


class EmployeePerformanceView(EmployeeSectionView):
    model = EmployeePerformance
    serializer_class = EmployeePerformanceSerializer
    multiple = True


class EmployeeTrainingView(EmployeeSectionView):
    model = EmployeeTraining
    serializer_class = EmployeeTrainingSerializer
    multiple = True


class EmployeeAssetView(EmployeeSectionView):
    model = EmployeeAsset
    serializer_class = EmployeeAssetSerializer
    multiple = True


class EmployeeAccessRoleView(EmployeeSectionView):
    model = EmployeeAccessRole
    serializer_class = EmployeeAccessRoleSerializer
    multiple = True


class EmployeeExitView(EmployeeSectionView):
    model = EmployeeExit
    serializer_class = EmployeeExitSerializer


class EmployeeAuditLogView(EmployeeSectionView):
    model = EmployeeAuditLog
    serializer_class = EmployeeAuditLogSerializer
    multiple = True


class EmployeeFullProfileView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request, employee_id):
        employee = get_object_or_404(Employee, id=employee_id)

        def one(model, serializer):
            instance = model.objects.filter(employee=employee).first()
            if not instance:
                return {}
            return serializer(instance).data

        def many(model, serializer):
            queryset = model.objects.filter(employee=employee)
            return serializer(queryset, many=True).data

        data = {
            "employee": EmployeeSerializer(employee).data,
            "personal": one(EmployeePersonalInfo, EmployeePersonalInfoSerializer),
            "contact": one(EmployeeContact, EmployeeContactSerializer),
            "employment": one(EmployeeEmployment, EmployeeEmploymentSerializer),
            "job": one(EmployeeJob, EmployeeJobSerializer),
            "org": one(EmployeeOrg, EmployeeOrgSerializer),
            "compensation": one(EmployeeCompensation, EmployeeCompensationSerializer),
            "bank": one(EmployeeBank, EmployeeBankSerializer),
            "tax": one(EmployeeTax, EmployeeTaxSerializer),
            "statutory": one(EmployeeStatutory, EmployeeStatutorySerializer),
            "attendance_config": one(
                EmployeeAttendanceConfig, EmployeeAttendanceConfigSerializer
            ),
            "payroll_config": one(EmployeePayrollConfig, EmployeePayrollConfigSerializer),
            "exit": one(EmployeeExit, EmployeeExitSerializer),
            "education": many(EmployeeEducation, EmployeeEducationSerializer),
            "experience": many(EmployeeExperience, EmployeeExperienceSerializer),
            "skills": many(EmployeeSkill, EmployeeSkillSerializer),
            "documents": many(EmployeeDocument, EmployeeDocumentSerializer),
            "leave_policy": many(EmployeeLeavePolicy, EmployeeLeavePolicySerializer),
            "performance": many(EmployeePerformance, EmployeePerformanceSerializer),
            "training": many(EmployeeTraining, EmployeeTrainingSerializer),
            "assets": many(EmployeeAsset, EmployeeAssetSerializer),
            "access_roles": many(EmployeeAccessRole, EmployeeAccessRoleSerializer),
            "audit_logs": many(EmployeeAuditLog, EmployeeAuditLogSerializer),
        }

        return Response(data, status=status.HTTP_200_OK)


def get_employee_for_user(user):
    if hasattr(user, "employee_id") and user.employee_id:
        return get_object_or_404(Employee, id=user.employee_id)

    email = (getattr(user, "email", None) or "").strip() or None
    username = (getattr(user, "username", None) or "").strip() or None

    if email:
        employee = Employee.objects.filter(email__iexact=email).first()
        if employee:
            return employee

    if username:
        employee = Employee.objects.filter(employee_code=username).first()
        if employee:
            return employee

    # No employee linked/found -> create one from user data so self endpoints work
    code_base = username or (email.split("@")[0] if email else None) or f"user-{user.id}"
    first_name = (getattr(user, "first_name", "") or "").strip() or code_base or "User"
    last_name = (getattr(user, "last_name", "") or "").strip() or "User"
    phone = (getattr(user, "phone", None) or "").strip() or None

    for candidate in (code_base, f"{code_base}-{user.id}"):
        try:
            return Employee.objects.create(
                employee_code=candidate,
                first_name=first_name,
                last_name=last_name,
                email=email,
                phone=phone,
            )
        except IntegrityError:
            continue

    # Fall back to a guaranteed unique code if everything else failed
    return Employee.objects.create(
        employee_code=f"user-{user.id}",
        first_name=first_name,
        last_name=last_name,
        email=email,
        phone=phone,
    )


def get_employee_for_user_id(user_id):
    User = get_user_model()
    user = get_object_or_404(User, id=user_id)
    return get_employee_for_user(user)


class AdminUserSectionView(APIView):
    model = None
    serializer_class = None
    multiple = False
    permission_classes = [permissions.IsAdminUser]

    def get_employee(self, user_id):
        return get_employee_for_user_id(user_id)

    def get(self, request, user_id):
        if self.model is Employee:
            employee = self.get_employee(user_id)
            serializer = self.serializer_class(employee)
            return Response(serializer.data, status=status.HTTP_200_OK)

        employee = self.get_employee(user_id)
        if self.multiple:
            queryset = self.model.objects.filter(employee=employee)
            serializer = self.serializer_class(queryset, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)

        instance = self.model.objects.filter(employee=employee).first()
        if not instance:
            return Response({}, status=status.HTTP_200_OK)
        serializer = self.serializer_class(instance)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, user_id):
        employee = self.get_employee(user_id)
        if self.model is Employee:
            serializer = self.serializer_class(employee, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        if self.multiple:
            serializer = self.serializer_class(data=request.data)
            if serializer.is_valid():
                serializer.save(employee=employee)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        instance = self.model.objects.filter(employee=employee).first()
        serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(employee=employee)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, user_id):
        employee = self.get_employee(user_id)
        if self.model is Employee:
            serializer = self.serializer_class(employee, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        if self.multiple:
            record_id = request.data.get("id")
            if not record_id:
                return Response(
                    {"detail": "id is required for updates"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            instance = get_object_or_404(self.model, id=record_id, employee=employee)
            serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save(employee=employee)
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        instance = self.model.objects.filter(employee=employee).first()
        serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(employee=employee)
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminUserProfileView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request, user_id):
        employee = get_employee_for_user_id(user_id)
        serializer = EmployeeProfileSerializer(employee)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, user_id):
        employee = get_employee_for_user_id(user_id)
        serializer = EmployeeProfileSerializer(employee, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminUserProfilePhotoUploadView(APIView):
    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, user_id):
        employee = get_employee_for_user_id(user_id)
        photo = request.FILES.get("photo")
        if not photo:
            return Response({"detail": "photo is required"}, status=status.HTTP_400_BAD_REQUEST)

        safe_name = get_valid_filename(photo.name)
        photo.name = f"{employee.id}_{safe_name}"
        employee.profile_photo = photo
        employee.save(update_fields=["profile_photo"])

        return Response(
            {"profile_photo_url": employee.profile_photo.url if employee.profile_photo else None},
            status=status.HTTP_200_OK,
        )


class AdminUserPersonalView(AdminUserSectionView):
    model = EmployeePersonalInfo
    serializer_class = EmployeePersonalInfoSerializer


class AdminUserContactView(AdminUserSectionView):
    model = EmployeeContact
    serializer_class = EmployeeContactSerializer


class AdminUserEducationView(AdminUserSectionView):
    model = EmployeeEducation
    serializer_class = EmployeeEducationSerializer
    multiple = True


class AdminUserExperienceView(AdminUserSectionView):
    model = EmployeeExperience
    serializer_class = EmployeeExperienceSerializer
    multiple = True


class AdminUserSkillsView(AdminUserSectionView):
    model = EmployeeSkill
    serializer_class = EmployeeSkillSerializer
    multiple = True


class AdminUserDocumentsView(AdminUserSectionView):
    model = EmployeeDocument
    serializer_class = EmployeeDocumentSerializer
    multiple = True


class AdminUserEmploymentView(AdminUserSectionView):
    model = EmployeeEmployment
    serializer_class = EmployeeEmploymentSerializer


class AdminUserJobView(AdminUserSectionView):
    model = EmployeeJob
    serializer_class = EmployeeJobSerializer


class AdminUserAttendanceView(AdminUserSectionView):
    model = EmployeeAttendance
    serializer_class = EmployeeAttendanceSerializer
    multiple = True


class AdminUserLeaveView(AdminUserSectionView):
    model = EmployeeLeaveHistory
    serializer_class = EmployeeLeaveHistorySerializer
    multiple = True


class AdminUserPayrollView(AdminUserSectionView):
    model = EmployeePayroll
    serializer_class = EmployeePayrollSerializer
    multiple = True


class AdminUserPerformanceView(AdminUserSectionView):
    model = EmployeePerformance
    serializer_class = EmployeePerformanceSerializer
    multiple = True


class AdminUserTrainingView(AdminUserSectionView):
    model = EmployeeTraining
    serializer_class = EmployeeTrainingSerializer
    multiple = True


class SelfSingleSectionView(APIView):
    model = None
    serializer_class = None
    editable = True
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        employee = get_employee_for_user(request.user)
        instance = self.model.objects.filter(employee=employee).first()
        if not instance:
            return Response({}, status=status.HTTP_200_OK)
        serializer = self.serializer_class(instance)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request):
        if not self.editable:
            return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)

        employee = get_employee_for_user(request.user)
        instance = self.model.objects.filter(employee=employee).first()
        data = request.data.copy()
        if "employee" not in data:
            data["employee"] = employee.id
        serializer = self.serializer_class(instance=instance, data=data, partial=True)
        if serializer.is_valid():
            serializer.save(employee=employee)
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SelfListSectionView(APIView):
    model = None
    serializer_class = None
    editable = True
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        employee = get_employee_for_user(request.user)
        queryset = self.model.objects.filter(employee=employee)
        serializer = self.serializer_class(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        if not self.editable:
            return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)

        employee = get_employee_for_user(request.user)
        serializer = self.serializer_class(data=request.data)
        if serializer.is_valid():
            serializer.save(employee=employee)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, record_id=None):
        if not self.editable:
            return Response(status=status.HTTP_405_METHOD_NOT_ALLOWED)

        record_id = record_id or request.data.get("id")
        if not record_id:
            return Response(
                {"detail": "record_id is required for updates"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        employee = get_employee_for_user(request.user)
        instance = get_object_or_404(self.model, id=record_id, employee=employee)
        serializer = self.serializer_class(instance=instance, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(employee=employee)
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SelfPersonalView(SelfSingleSectionView):
    model = EmployeePersonalInfo
    serializer_class = EmployeePersonalInfoSerializer


class SelfContactView(SelfSingleSectionView):
    model = EmployeeContact
    serializer_class = EmployeeContactSerializer


class SelfEducationView(SelfListSectionView):
    model = EmployeeEducation
    serializer_class = EmployeeEducationSerializer


class SelfExperienceView(SelfListSectionView):
    model = EmployeeExperience
    serializer_class = EmployeeExperienceSerializer


class SelfSkillsView(SelfListSectionView):
    model = EmployeeSkill
    serializer_class = EmployeeSkillSerializer


class SelfDocumentsView(SelfListSectionView):
    model = EmployeeDocument
    serializer_class = EmployeeDocumentSerializer


class SelfEmploymentView(SelfSingleSectionView):
    model = EmployeeEmployment
    serializer_class = EmployeeEmploymentSerializer
    editable = False


class SelfJobView(SelfSingleSectionView):
    model = EmployeeJob
    serializer_class = EmployeeJobSerializer
    editable = False


class SelfAttendanceView(SelfListSectionView):
    model = EmployeeAttendance
    serializer_class = EmployeeAttendanceSerializer
    editable = False


class SelfLeaveView(SelfListSectionView):
    model = EmployeeLeaveHistory
    serializer_class = EmployeeLeaveHistorySerializer
    editable = False


class SelfPayrollView(SelfListSectionView):
    model = EmployeePayroll
    serializer_class = EmployeePayrollSerializer
    editable = False


class SelfPerformanceView(SelfListSectionView):
    model = EmployeePerformance
    serializer_class = EmployeePerformanceSerializer
    editable = False


class SelfTrainingView(SelfListSectionView):
    model = EmployeeTraining
    serializer_class = EmployeeTrainingSerializer
    editable = False


class SelfProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        employee = get_employee_for_user(request.user)
        serializer = EmployeeProfileSerializer(employee)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request):
        employee = get_employee_for_user(request.user)
        serializer = EmployeeProfileSerializer(employee, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ProfilePhotoUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        employee = get_employee_for_user(request.user)
        photo = request.FILES.get("photo")
        if not photo:
            return Response({"detail": "photo is required"}, status=status.HTTP_400_BAD_REQUEST)

        safe_name = get_valid_filename(photo.name)
        photo.name = f"{employee.id}_{safe_name}"
        employee.profile_photo = photo
        employee.save(update_fields=["profile_photo"])

        return Response(
            {"profile_photo_url": employee.profile_photo.url if employee.profile_photo else None},
            status=status.HTTP_200_OK,
        )


class EmployeeFieldValidationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        section = request.query_params.get("section")
        field_key = request.query_params.get("field_key")

        qs = EmployeeFieldValidation.objects.all()
        if section:
            qs = qs.filter(section=section)
        if field_key:
            qs = qs.filter(field_key=field_key)

        serializer = EmployeeFieldValidationSerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class ProfileValidationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = EmployeeFieldValidation.objects.all()
        serializer = EmployeeFieldValidationSerializer(qs, many=True)
        data = {}
        for item in serializer.data:
            section = item.get("section") or "general"
            field_key = item.get("field_key")
            if not field_key:
                continue
            data.setdefault(section, {})[field_key] = {
                "input_type": item.get("input_type"),
                "is_required": item.get("is_required"),
                "min_length": item.get("min_length"),
                "max_length": item.get("max_length"),
                "regex_pattern": item.get("regex_pattern"),
                "placeholder_text": item.get("placeholder_text"),
                "error_message": item.get("error_message"),
                "max_size_mb": item.get("max_size_mb"),
                "allowed_types": item.get("allowed_types"),
            }
        return Response(data, status=status.HTTP_200_OK)
