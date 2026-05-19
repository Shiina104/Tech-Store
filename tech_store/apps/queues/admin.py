from django.contrib import admin

from apps.queues.models import QueueLog, QueueTicket


@admin.register(QueueTicket)
class QueueTicketAdmin(admin.ModelAdmin):
	list_display = (
		"id",
		"queue_number",
		"customer",
		"branch",
		"receptionist",
		"status",
		"call_time",
		"start_service_time",
		"end_service_time",
	)
	list_filter = ("status", "branch", "active")
	search_fields = ("queue_number", "customer__username", "receptionist__username", "branch__name")
	autocomplete_fields = ("customer", "branch", "receptionist")
	ordering = ("-created_at",)


@admin.register(QueueLog)
class QueueLogAdmin(admin.ModelAdmin):
	list_display = ("id", "queue_ticket", "action", "receptionist", "action_time", "active")
	list_filter = ("action", "active")
	search_fields = ("queue_ticket__queue_number", "receptionist__username", "notes")
	autocomplete_fields = ("queue_ticket", "receptionist")
	ordering = ("-created_at",)
