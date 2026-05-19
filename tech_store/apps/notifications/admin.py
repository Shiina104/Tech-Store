from django.contrib import admin

from apps.notifications.models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
	list_display = (
		"id",
		"user",
		"title",
		"notification_type",
		"is_read",
		"read_at",
		"created_at",
	)
	list_filter = ("notification_type", "is_read", "active")
	search_fields = ("user__username", "title", "message")
	autocomplete_fields = ("user",)
	ordering = ("-created_at",)
