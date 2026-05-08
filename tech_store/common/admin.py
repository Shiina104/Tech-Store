from django.contrib import admin
from apps.users.models import Branch
from apps.products.models import Category, Product, ProductImage, ProductStock, ProductDetail
from apps.orders.models import Order, OrderItem, Warranty
from apps.repairs.models import RepairTicket, WorkLog, RepairStep, RepairStepUse
from django.urls import path


class MyTechStoreAdmin(admin.AdminSite):
    site_header = 'Tech Store'

    def get_urls(self):
        return [path('techstore-stats/', self.stats)] + super().get_urls()

    def stats(self, request):
        pass


class OrderItemInline(admin.TabularInline):
    model = OrderItem

admin_site = MyTechStoreAdmin(name='eStore')

admin_site.register(Branch)
admin_site.register(Category)
admin_site.register(Product)
admin_site.register(ProductImage)
admin_site.register(ProductStock)
admin_site.register(ProductDetail)
admin_site.register(Order)
admin_site.register(OrderItem)
admin_site.register(Warranty)
admin_site.register(RepairTicket)
admin_site.register(WorkLog)
admin_site.register(RepairStep)
admin_site.register(RepairStepUse)
