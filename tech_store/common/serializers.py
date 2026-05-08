from apps.orders.serializers import OrderCreateSerializer, OrderItemSerializer, OrderSerializer, WarrantySerializer
from apps.products.serializers import (
    CategorySerializer,
    ProductDetailSerializer,
    ProductImageSerializer,
    ProductSerializer,
    ProductStockSerializer,
)
from apps.repairs.serializers import (
    RepairStepSerializer,
    RepairStepUseSerializer,
    RepairTicketCreateSerializer,
    RepairTicketQueueSerializer,
    RepairTicketSerializer,
    WorkLogSerializer,
)
from apps.users.serializers import BranchSerializer, UserLoginSerializer, UserRegisterSerializer, UserSerializer

# Backward-compatible aliases with old names
ProductCategorySerializer = CategorySerializer