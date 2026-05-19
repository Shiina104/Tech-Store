from django.contrib import admin

from apps.orders.models import Cart, CartItem, Order, OrderItem, Warranty


class OrderItemInline(admin.TabularInline):
	model = OrderItem
	extra = 0
	autocomplete_fields = ("product",)


class CartItemInline(admin.TabularInline):
	model = CartItem
	extra = 0
	autocomplete_fields = ("product",)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
	list_display = (
		"id",
		"customer",
		"saler",
		"total_amount",
		"payment_status",
		"payment_method",
		"shipping_status",
		"created_at",
	)
	list_filter = ("payment_status", "payment_method", "shipping_status")
	search_fields = ("id", "customer__username", "saler__username", "tracking_number")
	autocomplete_fields = ("customer", "saler")
	inlines = [OrderItemInline]
	ordering = ("-created_at",)


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
	list_display = ("id", "order", "product", "quantity", "price", "created_at")
	search_fields = ("order__id", "product__name")
	autocomplete_fields = ("order", "product")
	ordering = ("-created_at",)


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
	list_display = ("id", "customer", "active", "updated_at")
	list_filter = ("active",)
	search_fields = ("customer__username", "customer__email")
	autocomplete_fields = ("customer",)
	inlines = [CartItemInline]
	ordering = ("-updated_at",)


@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
	list_display = ("id", "cart", "product", "quantity", "created_at")
	search_fields = ("cart__customer__username", "product__name")
	autocomplete_fields = ("cart", "product")
	ordering = ("-created_at",)


@admin.register(Warranty)
class WarrantyAdmin(admin.ModelAdmin):
	list_display = ("id", "order", "product", "start_date", "end_date", "active")
	list_filter = ("active",)
	search_fields = ("order__id", "product__name")
	autocomplete_fields = ("order", "product")
	ordering = ("-created_at",)
