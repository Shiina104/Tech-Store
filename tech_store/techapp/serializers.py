from models import Branch, Product, ProductImage, ProductStock, ProductDetail, Order, OrderItem, Warranty, RepairTicket, WorkLog, RepairStep, RepairStepUse
from rest_framework import serializers


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = '__all__'