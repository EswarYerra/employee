from rest_framework import serializers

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


class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = "__all__"


class EmployeePersonalInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeePersonalInfo
        fields = "__all__"


class EmployeeContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeContact
        fields = "__all__"


class EmployeeEmploymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeEmployment
        fields = "__all__"


class EmployeeJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeJob
        fields = "__all__"


class EmployeeOrgSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeOrg
        fields = "__all__"


class EmployeeCompensationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeCompensation
        fields = "__all__"


class EmployeeBankSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeBank
        fields = "__all__"


class EmployeeTaxSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeTax
        fields = "__all__"


class EmployeeStatutorySerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeStatutory
        fields = "__all__"


class EmployeeEducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeEducation
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeExperience
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeSkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeSkill
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeDocument
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeAttendanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeAttendance
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeLeaveHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeLeaveHistory
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeePayrollSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeePayroll
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeAttendanceConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeAttendanceConfig
        fields = "__all__"


class EmployeeLeavePolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeLeavePolicy
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeePayrollConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeePayrollConfig
        fields = "__all__"


class EmployeePerformanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeePerformance
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeTrainingSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeTraining
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeAssetSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeAsset
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeAccessRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeAccessRole
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeExitSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeExit
        fields = "__all__"


class EmployeeAuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeAuditLog
        fields = "__all__"
        extra_kwargs = {"employee": {"required": False}}


class EmployeeFieldValidationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeFieldValidation
        fields = "__all__"


class EmployeeProfileSerializer(serializers.ModelSerializer):
    profile_photo_url = serializers.SerializerMethodField()

    class Meta:
        model = Employee
        fields = [
            "first_name",
            "last_name",
            "email",
            "phone",
            "profile_photo_url",
        ]

    def get_profile_photo_url(self, obj):
        photo = obj.profile_photo
        if not photo:
            return None
        try:
            if photo.storage.exists(photo.name):
                return photo.url
        except Exception:
            return None
        return None
