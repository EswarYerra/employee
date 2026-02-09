from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include, re_path
from django.http import JsonResponse
from rest_framework_simplejwt.views import TokenRefreshView, TokenVerifyView
from apps.subscriptions import views as subscription_views
from apps.employee import urls as employee_urls
from apps.employee.views import (
    SelfPersonalView,
    SelfContactView,
    SelfEducationView,
    SelfExperienceView,
    SelfSkillsView,
    SelfDocumentsView,
    SelfEmploymentView,
    SelfJobView,
    SelfAttendanceView,
    SelfLeaveView,
    SelfPayrollView,
    SelfPerformanceView,
    SelfTrainingView,
    SelfProfileView,
    ProfilePhotoUploadView,
    EmployeeFieldValidationView,
    ProfileValidationsView,
)


def health_urlconf(_request):
    return JsonResponse(
        {
            "root_urlconf": settings.ROOT_URLCONF,
            "debug": settings.DEBUG,
        }
    )


def opt(path, view):
    return re_path(rf"^api/me/{path}/?$", view)

urlpatterns = [
    # Admin
    path("dj-admin/", admin.site.urls),

    # Auth & Account routes
    path("api/auth/", include("apps.accounts.urls")),

    # JWT helpers
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/auth/token/verify/", TokenVerifyView.as_view(), name="token_verify"),
    path("api/health/urlconf", health_urlconf),

    # Addresses
    path("api/addresses/", include("apps.addresses.urls")),

    # Password reset / change
    path("api/password-reset/", include("apps.password_reset.urls")),
    path("api/change-password/", include("apps.change_password.urls")),

    # View profile / admin user management
    path("api/viewprofile/", include("apps.viewprofile.urls")),
    path("api/permissions/", include("apps.accounts.urls_permissions")),

    path(
        "api/admin/employees/",
        include((employee_urls.admin_urlpatterns, "employee"), namespace="employee-admin"),
    ),
    path(
        "api/employee/self/",
        include((employee_urls.self_urlpatterns, "employee"), namespace="employee-self"),
    ),
    path(
        "api/me/",
        include((employee_urls.me_urlpatterns, "employee"), namespace="employee-me"),
    ),
    path(
        "api/",
        include(
            (employee_urls.admin_user_urlpatterns, "employee"),
            namespace="employee-admin-user",
        ),
    ),
    # Explicit self routes (avoid 404 if include routing breaks)
    opt("personal", SelfPersonalView.as_view()),
    opt("contact", SelfContactView.as_view()),
    opt("education", SelfEducationView.as_view()),
    opt(r"education/(?P<record_id>\d+)", SelfEducationView.as_view()),
    opt("experience", SelfExperienceView.as_view()),
    opt(r"experience/(?P<record_id>\d+)", SelfExperienceView.as_view()),
    opt("skills", SelfSkillsView.as_view()),
    opt(r"skills/(?P<record_id>\d+)", SelfSkillsView.as_view()),
    opt("documents", SelfDocumentsView.as_view()),
    opt("employment", SelfEmploymentView.as_view()),
    opt("job", SelfJobView.as_view()),
    opt("attendance", SelfAttendanceView.as_view()),
    opt("leave", SelfLeaveView.as_view()),
    opt("payroll", SelfPayrollView.as_view()),
    opt("performance", SelfPerformanceView.as_view()),
    opt("training", SelfTrainingView.as_view()),
    opt("profile", SelfProfileView.as_view()),
    opt("profile-photo", ProfilePhotoUploadView.as_view()),
    opt("field-validations", EmployeeFieldValidationView.as_view()),
    opt("profile-validations", ProfileValidationsView.as_view()),

    path("api/", include("apps.subscriptions.urls")),
    path("api/public/plans/",subscription_views.PublicPlanListView.as_view(),name="public-plan-list",),
    path("api/chat/", include("apps.ai_chat.urls")),
    path("api/reports/", include("apps.reports.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
    path("api/documents/", include("apps.documents.urls")),
    path("api/kye/", include("apps.kye.urls")),
    path("api/notifications/", include("apps.notifications.urls")),


]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
