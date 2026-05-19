from django.contrib import admin

from apps.repairs.models import RepairStep, RepairStepUse, RepairTicket, WorkLog


class RepairStepUseInline(admin.TabularInline):
	model = RepairStepUse
	extra = 0
	autocomplete_fields = ("product",)


class RepairStepInline(admin.TabularInline):
	model = RepairStep
	extra = 0


@admin.register(RepairTicket)
class RepairTicketAdmin(admin.ModelAdmin):
	list_display = (
		"id",
		"customer",
		"receptionist",
		"product",
		"repair_status",
		"payment_status",
		"estimated_cost",
		"actual_cost",
		"created_at",
	)
	list_filter = ("repair_status", "payment_status", "active")
	search_fields = ("id", "customer__username", "receptionist__username", "product__name", "product_description")
	autocomplete_fields = ("customer", "receptionist", "product")
	ordering = ("-created_at",)


@admin.register(WorkLog)
class WorkLogAdmin(admin.ModelAdmin):
	list_display = ("id", "technician", "repair_ticket", "start_date", "end_date", "active")
	list_filter = ("active",)
	search_fields = ("technician__username", "repair_ticket__id")
	autocomplete_fields = ("technician", "repair_ticket")
	inlines = [RepairStepInline]
	ordering = ("-created_at",)


@admin.register(RepairStep)
class RepairStepAdmin(admin.ModelAdmin):
	list_display = ("id", "work_log", "step_description", "active", "created_at")
	list_filter = ("active",)
	search_fields = ("work_log__id", "step_description", "device_status")
	autocomplete_fields = ("work_log",)
	inlines = [RepairStepUseInline]
	ordering = ("-created_at",)


@admin.register(RepairStepUse)
class RepairStepUseAdmin(admin.ModelAdmin):
	list_display = ("id", "step", "product", "quantity", "price", "created_at")
	search_fields = ("step__id", "product__name")
	autocomplete_fields = ("step", "product")
	ordering = ("-created_at",)
