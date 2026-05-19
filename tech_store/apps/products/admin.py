from django.contrib import admin

from apps.products.models import Category, Product, ProductDetail, ProductImage, ProductStock, StockLog


class ProductImageInline(admin.TabularInline):
	model = ProductImage
	extra = 1


class ProductDetailInline(admin.TabularInline):
	model = ProductDetail
	extra = 1


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
	list_display = ("id", "name", "active", "created_at")
	list_filter = ("active",)
	search_fields = ("name", "description")
	ordering = ("-created_at",)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
	list_display = ("id", "name", "category", "price", "selling_price", "warranty_period", "active")
	list_filter = ("category", "active")
	search_fields = ("name", "description", "category__name")
	autocomplete_fields = ("category",)
	inlines = [ProductDetailInline, ProductImageInline]
	ordering = ("-created_at",)


@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
	list_display = ("id", "product", "active", "created_at")
	list_filter = ("active",)
	search_fields = ("product__name",)
	autocomplete_fields = ("product",)
	ordering = ("-created_at",)


@admin.register(ProductDetail)
class ProductDetailAdmin(admin.ModelAdmin):
	list_display = ("id", "product", "name", "active", "created_at")
	list_filter = ("active",)
	search_fields = ("product__name", "name", "description")
	autocomplete_fields = ("product",)
	ordering = ("-created_at",)


@admin.register(ProductStock)
class ProductStockAdmin(admin.ModelAdmin):
	list_display = ("id", "product", "branch", "quantity", "active", "updated_at")
	list_filter = ("branch", "active")
	search_fields = ("product__name", "branch__name")
	autocomplete_fields = ("product", "branch")
	ordering = ("-updated_at",)


@admin.register(StockLog)
class StockLogAdmin(admin.ModelAdmin):
	list_display = (
		"id",
		"product",
		"branch",
		"change_type",
		"quantity_before",
		"quantity_change",
		"quantity_after",
		"created_by",
		"created_at",
	)
	list_filter = ("change_type", "branch")
	search_fields = ("product__name", "branch__name", "note", "created_by__username")
	autocomplete_fields = ("product", "branch", "created_by")
	ordering = ("-created_at",)
