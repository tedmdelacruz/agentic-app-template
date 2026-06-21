from django.contrib import admin

from apps.core.models import Job


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = ("task_id", "created_at")
    search_fields = ("task_id",)
    readonly_fields = ("task_id", "created_at")
    ordering = ("-created_at",)
