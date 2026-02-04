from django.contrib import admin
from .models import Document, MailTemplate


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "status",
        "created_by",
        "created_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "title",
        "description",
    )

    filter_horizontal = (
        "visible_to_groups",
    )


@admin.register(MailTemplate)
class MailTemplateAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "created_at",
    )

    search_fields = (
        "name",
        "subject",
    )
