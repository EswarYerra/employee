from django.db import models


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Employee(TimeStampedModel):
    employee_code = models.CharField(max_length=50, unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=30, blank=True, null=True)
    profile_photo = models.ImageField(upload_to="profile/", blank=True, null=True)
    status = models.CharField(max_length=30, default="active")

    def __str__(self):
        return f"{self.employee_code} - {self.first_name} {self.last_name}".strip()


class EmployeePersonalInfo(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="personal")
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, blank=True)
    marital_status = models.CharField(max_length=20, blank=True)
    nationality = models.CharField(max_length=50, blank=True)
    blood_group = models.CharField(max_length=5, blank=True)

    def __str__(self):
        return f"PersonalInfo({self.employee_id})"


class EmployeeContact(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="contact")
    current_address = models.TextField(blank=True)
    permanent_address = models.TextField(blank=True)
    emergency_name = models.CharField(max_length=100, blank=True)
    emergency_relation = models.CharField(max_length=50, blank=True)
    emergency_phone = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"Contact({self.employee_id})"


class EmployeeEmployment(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="employment")
    employment_type = models.CharField(max_length=50, blank=True)
    date_of_joining = models.DateField(null=True, blank=True)
    probation_end_date = models.DateField(null=True, blank=True)
    confirmation_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"Employment({self.employee_id})"


class EmployeeJob(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="job")
    job_title = models.CharField(max_length=100, blank=True)
    department = models.CharField(max_length=100, blank=True)
    designation = models.CharField(max_length=100, blank=True)
    reporting_manager = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"Job({self.employee_id})"


class EmployeeOrg(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="org")
    company = models.CharField(max_length=100, blank=True)
    business_unit = models.CharField(max_length=100, blank=True)
    location = models.CharField(max_length=100, blank=True)
    cost_center = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"Org({self.employee_id})"


class EmployeeCompensation(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="compensation")
    salary_structure = models.CharField(max_length=100, blank=True)
    basic_salary = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    allowances = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=10, blank=True)

    def __str__(self):
        return f"Compensation({self.employee_id})"


class EmployeeBank(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="bank")
    bank_name = models.CharField(max_length=100, blank=True)
    account_number = models.CharField(max_length=50, blank=True)
    ifsc_code = models.CharField(max_length=20, blank=True)
    branch = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"Bank({self.employee_id})"


class EmployeeTax(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="tax")
    pan_number = models.CharField(max_length=20, blank=True)
    tax_regime = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"Tax({self.employee_id})"


class EmployeeStatutory(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="statutory")
    aadhaar = models.CharField(max_length=20, blank=True)
    pf_number = models.CharField(max_length=30, blank=True)
    esi_number = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"Statutory({self.employee_id})"


class EmployeeEducation(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="education")
    degree = models.CharField(max_length=100, blank=True)
    institution = models.CharField(max_length=150, blank=True)
    year_of_passing = models.CharField(max_length=10, blank=True)
    percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)

    def __str__(self):
        return f"Education({self.employee_id})"


class EmployeeExperience(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="experience")
    company = models.CharField(max_length=150, blank=True)
    role = models.CharField(max_length=100, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"Experience({self.employee_id})"


class EmployeeSkill(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="skills")
    skill_name = models.CharField(max_length=100, blank=True)
    skill_level = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return f"Skill({self.employee_id})"


class EmployeeDocument(models.Model):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="documents")
    document_type = models.CharField(max_length=100, blank=True)
    file_url = models.TextField(blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Document({self.employee_id})"


class EmployeeAttendance(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="attendance")
    attendance_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=30, blank=True)
    remarks = models.TextField(blank=True)

    def __str__(self):
        return f"Attendance({self.employee_id})"


class EmployeeLeaveHistory(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="leave_history")
    leave_type = models.CharField(max_length=50, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=30, blank=True)
    reason = models.TextField(blank=True)

    def __str__(self):
        return f"LeaveHistory({self.employee_id})"


class EmployeePayroll(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="payroll")
    pay_period = models.CharField(max_length=50, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=10, blank=True)
    status = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"Payroll({self.employee_id})"


class EmployeeAttendanceConfig(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="attendance_config")
    shift_type = models.CharField(max_length=50, blank=True)
    work_hours = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return f"AttendanceConfig({self.employee_id})"


class EmployeeLeavePolicy(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="leave_policy")
    policy_name = models.CharField(max_length=100, blank=True)
    effective_from = models.DateField(null=True, blank=True)
    effective_to = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"LeavePolicy({self.employee_id})"


class EmployeePayrollConfig(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="payroll_config")
    payroll_type = models.CharField(max_length=50, blank=True)
    pay_cycle = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return f"PayrollConfig({self.employee_id})"


class EmployeePerformance(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="performance")
    review_period = models.CharField(max_length=50, blank=True)
    rating = models.CharField(max_length=20, blank=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"Performance({self.employee_id})"


class EmployeeTraining(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="training")
    program_name = models.CharField(max_length=150, blank=True)
    completion_status = models.CharField(max_length=50, blank=True)
    completed_on = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"Training({self.employee_id})"


class EmployeeAsset(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="assets")
    asset_name = models.CharField(max_length=150, blank=True)
    asset_code = models.CharField(max_length=100, blank=True)
    assigned_on = models.DateField(null=True, blank=True)
    returned_on = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"Asset({self.employee_id})"


class EmployeeAccessRole(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="access_roles")
    role_name = models.CharField(max_length=100, blank=True)
    access_level = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return f"AccessRole({self.employee_id})"


class EmployeeExit(TimeStampedModel):
    employee = models.OneToOneField(Employee, on_delete=models.CASCADE, related_name="exit_info")
    exit_date = models.DateField(null=True, blank=True)
    exit_reason = models.TextField(blank=True)
    status = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"Exit({self.employee_id})"


class EmployeeAuditLog(TimeStampedModel):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="audit_logs")
    action = models.CharField(max_length=200, blank=True)
    performed_by = models.CharField(max_length=200, blank=True)
    performed_at = models.DateTimeField(auto_now_add=True)
    details = models.TextField(blank=True)

    def __str__(self):
        return f"AuditLog({self.employee_id})"


class EmployeeFieldValidation(models.Model):
    field_key = models.CharField(max_length=100)
    section = models.CharField(max_length=100)
    input_type = models.CharField(max_length=50)
    is_required = models.BooleanField(default=False)
    min_length = models.IntegerField(null=True, blank=True)
    max_length = models.IntegerField(null=True, blank=True)
    regex_pattern = models.TextField(blank=True)
    max_size_mb = models.IntegerField(null=True, blank=True)
    allowed_types = models.TextField(blank=True)
    placeholder_text = models.TextField(blank=True)
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "employee_field_validations"
        unique_together = ("field_key", "section")

    def __str__(self):
        return f"{self.section}.{self.field_key}"
