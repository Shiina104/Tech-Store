from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from apps.users.models import Branch, StaffProfile, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
	list_display = (
		"id",
		"username",
		"email",
		"role",
		"is_staff",
		"is_active",
		"date_joined",
		"last_login",
	)
	list_filter = ("role", "is_staff", "is_superuser", "is_active")
	search_fields = ("username", "email", "first_name", "last_name", "phone")
	ordering = ("-date_joined",)

	fieldsets = BaseUserAdmin.fieldsets + (
		("Thông tin bổ sung", {"fields": ("role", "phone", "avatar")}),
	)
	add_fieldsets = BaseUserAdmin.add_fieldsets + (
		("Thông tin bổ sung", {"fields": ("role", "phone", "avatar")}),
	)


@admin.register(Branch)
class BranchAdmin(admin.ModelAdmin):
	list_display = ("id", "name", "phone", "email", "active", "created_at")
	list_filter = ("active",)
	search_fields = ("name", "phone", "email", "address")
	ordering = ("-created_at",)


@admin.register(StaffProfile)
class StaffProfileAdmin(admin.ModelAdmin):
	list_display = (
		"id",
		"user",
		"employee_code",
		"branch",
		"employment_status",
		"working_methods",
		"active",
	)
	list_filter = ("employment_status", "working_methods", "branch", "active")
	search_fields = ("employee_code", "full_name", "user__username", "user__email")
	autocomplete_fields = ("user", "branch")
	ordering = ("-created_at",)
