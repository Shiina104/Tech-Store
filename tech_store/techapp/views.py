from datetime import timezone

from django.shortcuts import render
from rest_framework import viewsets, status, generics, permissions
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.generics import CreateAPIView
from rest_framework.pagination import BasePagination
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.db.models import Q, Sum, Count

from .models import (
    User, Branch, ProductCategory, Product, ProductImage,
    ProductDetail, ProductStock, Order, OrderItem, Warranty,
    RepairTicket, WorkLog, RepairStep, RepairStepUse
)
from .paginators import BasePaginator
from .serializers import *
from .perms import *


# ============= AUTH VIEWS =============
@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = UserRegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }), status.HTTP_201_CREATED
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    serializer = UserLoginSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        })
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([AllowAny])
def logout(request):
    try:
        refresh_token = request.data['refresh']
        token = RefreshToken(refresh_token)
        token.blacklist()
        return Response({"message": "Đăng xuất thành công"}, status=status.HTTP_205_RESET_CONTENT)
    except Exception:
        return Response(status=status.HTTP_400_BAD_REQUEST)


# ============= USER VIEWSET =============
class UserViewSet(viewsets.ViewSet, generics.RetrieveAPIView, generics.UpdateAPIView):
    queryset = User.objects.filter(is_active=True).all()
    serializer_class = UserSerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ['current_user', 'update_profile']:
            return [permissions.IsAuthenticated()]
        elif self.action in ['list', 'retrieve']:
            return [IsAdminOrBranchManager()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        queryset = self.queryset
        role = self.request.query_params.get('role')
        branch_id = self.request.query_params.get('branch_id')

        if role:
            queryset = queryset.filter(role=role)
        if branch_id:
            queryset = queryset.filter(branch_id=branch_id)

        return queryset

    @action(methods=['get', 'patch'], url_path='current', detail=False)
    def current_user(self, request):
        if request.method == 'GET':
            serializer = self.get_serializer(request.user)
            return Response(serializer.data)
        else: #patch
            serializer = self.get_serializer(request.user, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)

    @action(methods=['get'], url_path='by-branch/(?P<branch_id>[^/.]+)', detail=False)
    def by_branch(self, request, branch_id):
        users = self.get_queryset().filter(branch_id=branch_id)
        page = self.paginate_queryset(users)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)


# ============= BRANCH VIEWSET =============
class BranchViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView):
    queryset = Branch.objects.filter(active=True).all()
    serializer_class = BranchSerializer
    pagination_class = BasePaginator
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = self.queryset
        kw = self.request.query_params.get('q')
        if kw:
            queryset = queryset.filter(Q(name__icontains=kw) | Q(address__icontains=kw))
        return queryset


# ============= CATEGORY VIEWSET =============
class CategoryViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView, generics.CreateAPIView, generics.UpdateAPIView, generics.DestroyAPIView):
    queryset = ProductCategory.objects.filter(active=True).all()
    serializer_class = ProductCategorySerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsAdminOrBranchManager()]


# ============= PRODUCT VIEWSET =============
class ProductViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView,
                      generics.CreateAPIView, generics.UpdateAPIView, generics.DestroyAPIView):
    queryset = Product.objects.filter(active=True).select_related('category').all()
    serializer_class = ProductSerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'by_category', 'search']:
            return [permissions.AllowAny()]
        return [IsAdminOrBranchManager()]

    def get_queryset(self):
        queryset = self.queryset
        category_id = self.request.query_params.get('category_id')
        kw = self.request.query_params.get('q')
        min_price = self.request.query_params.get('min_price')
        max_price = self.request.query_params.get('max_price')

        if category_id:
            queryset = queryset.filter(category_id=category_id)
        if kw:
            queryset = queryset.filter(Q(name__icontains=kw) | Q(description__icontains=kw))
        if min_price:
            queryset = queryset.filter(selling_price__gte=min_price)
        if max_price:
            queryset = queryset.filter(selling_price__lte=max_price)

        return queryset

    @action(methods=['get'], url_path='by-category/(?P<category_id>[^/.]+)', detail=False)
    def by_category(self, request, category_id):
        products = self.get_queryset().filter(category_id=category_id)
        page = self.paginate_queryset(products)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(methods=['get'], url_path='stock/(?P<branch_id>[^/.]+)', detail=True)
    def stock_at_branch(self, request, pk, branch_id):
        try:
            stock = ProductStock.objects.get(product_id=pk, branch_id=branch_id, active=True)
            serializer = ProductStockSerializer(stock)
            return Response(serializer.data)
        except ProductStock.DoesNotExist:
            return Response({'quantity': 0})

    @action(methods=['post'], url_path='update-stock', detail=True)
    def update_stock(self, request, pk):
        if not (request.user.role in ['saler', 'branch_manager', 'admin']):
            return Response({'error': 'Not allowed to update stock'}, status=status.HTTP_403_FORBIDDEN)

        branch_id = request.data.get('branch_id')
        quantity = request.data.get('quantity')

        try:
            stock, created = ProductStock.objects.get_or_create(
                product_id=pk,
                branch_id=branch_id,
                defaults={'quantity': quantity}
            )
            if not created:
                stock.quantity = quantity
                stock.save()

            return Response(ProductStockSerializer(stock).data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ============= STOCK VIEWSET =============
class StockViewSet(viewsets.ViewSet, generics.ListAPIView):
    queryset = ProductStock.objects.filter(active=True).select_related('product', 'branch').all()
    serializer_class = ProductStockSerializer
    pagination_class = BasePaginator
    permission_classes = [IsSalerOrReceptionistOrManager]

    def get_queryset(self):
        queryset = self.queryset
        branch_id = self.request.query_params.get('branch_id')
        product_id = self.request.query_params.get('product_id')
        low_stock = self.request.query_params.get('low_stock')

        if branch_id:
            queryset = queryset.filter(branch_id=branch_id)
        if product_id:
            queryset = queryset.filter(product_id=product_id)
        if low_stock:
            queryset = queryset.filter(quantity__lte=low_stock)

        return queryset

    @action(methods=['get'], url_path='low-stock/(?P<branch_id>[^/.]+)', detail=False)
    def low_stock_by_branch(self, request, branch_id):
        threshold = request.query_params.get('threshold', 10)
        stocks = self.get_queryset().filter(branch_id=branch_id, quantity__lte=threshold)
        serializer = self.get_serializer(stocks, many=True)
        return Response(serializer.data)


# ============= ORDER VIEWSET =============
class OrderViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView, generics.CreateAPIView, generics.UpdateAPIView):
    queryset = Order.objects.filter(active=True).select_related('customer', 'saler').prefetch_related('items').all()
    pagination_class = BasePaginator

    def get_serializer_class(self):
        if self.action == 'create':
            return OrderCreateSerializer
        return OrderSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'create']:
            return [permissions.IsAuthenticated()]
        return [IsSalerOrManager()]

    def get_queryset(self):
        user = self.request.user
        queryset = self.queryset

        if user.role == 'customer':
            queryset = queryset.filter(customer=user)
        elif user.role == 'saler':
            queryset = queryset.filter(saler=user)
        elif user.role == 'branch_manager':
            queryset = queryset.filter(saler__branch=user.branch)

        # Filter by date
        from_date = self.request.query_params.get('from_date')
        to_date = self.request.query_params.get('to_date')
        status = self.request.query_params.get('status')

        if from_date:
            queryset = queryset.filter(created_at__date__gte=from_date)
        if to_date:
            queryset = queryset.filter(created_at__date__lte=to_date)
        if status:
            queryset = queryset.filter(status=status)

        return queryset.order_by('-created_at')

    @action(methods=['post'], url_path='cancel', detail=True)
    def cancel_order(self, request, pk):
        order = self.get_object()

        if order.status != 'unpaid':
            return Response({'error': 'Chỉ có thể hủy đơn hàng chưa thanh toán'},
                            status=status.HTTP_400_BAD_REQUEST)

        order.status = 'canceled'
        order.save()

        # Restore stock
        for item in order.items.all():
            stock = ProductStock.objects.get(product=item.product, branch=order.saler.branch)
            stock.quantity += item.quantity
            stock.save()

        return Response({'message': 'Đã hủy đơn hàng'})

    @action(methods=['post'], url_path='confirm-payment', detail=True)
    def confirm_payment(self, request, pk):
        order = self.get_object()

        if order.status != 'unpaid':
            return Response({'error': 'Đơn hàng đã được thanh toán hoặc đã hủy'},
                            status=status.HTTP_400_BAD_REQUEST)

        order.status = 'paid'
        order.save()

        # Create warranty
        for item in order.items.all():
            Warranty.objects.create(
                order=order,
                product=item.product,
                end_date=datetime.now(timezone.utc) + timedelta(days=item.product.warranty_period * 30)
            )

        return Response({'message': 'Xác nhận thanh toán thành công'})

    @action(methods=['get'], url_path='history/(?P<customer_id>[^/.]+)', detail=False)
    def customer_history(self, request, customer_id):
        orders = self.get_queryset().filter(customer_id=customer_id)
        page = self.paginate_queryset(orders)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)


# ============= WARRANTY VIEWSET =============
class WarrantyViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView):
    queryset = Warranty.objects.filter(active=True).select_related('order', 'product').all()
    serializer_class = WarrantySerializer
    pagination_class = BasePaginator
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = self.queryset

        if user.role == 'customer':
            queryset = queryset.filter(order__customer=user)
        elif user.role == 'saler' or user.role == 'branch_manager':
            queryset = queryset.filter(order__saler__branch=user.branch)

        product_id = self.request.query_params.get('product_id')
        if product_id:
            queryset = queryset.filter(product_id=product_id)

        return queryset.order_by('-created_at')

    @action(methods=['get'], url_path='check/(?P<product_id>[^/.]+)/(?P<order_id>[^/.]+)', detail=False)
    def check_warranty(self, request, product_id, order_id):
        try:
            warranty = Warranty.objects.get(product_id=product_id, order_id=order_id, active=True)
            is_valid = warranty.end_date > datetime.now(timezone.utc)
            return Response({
                'exists': True,
                'is_valid': is_valid,
                'end_date': warranty.end_date,
                'days_remaining': (warranty.end_date - datetime.now(timezone.utc)).days if is_valid else 0
            })
        except Warranty.DoesNotExist:
            return Response({'exists': False})


# ============= REPAIR TICKET VIEWSET =============
class RepairTicketViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView, generics.CreateAPIView, generics.UpdateAPIView):
    queryset = RepairTicket.objects.filter(active=True).select_related('customer', 'receptionist', 'product').all()
    pagination_class = BasePaginator

    def get_serializer_class(self):
        if self.action == 'create':
            return RepairTicketCreateSerializer
        return RepairTicketSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        elif self.action == 'create':
            return [IsReceptionist()]
        return [IsReceptionistOrTechnicianOrManager()]

    def get_queryset(self):
        user = self.request.user
        queryset = self.queryset

        if user.role == 'customer':
            queryset = queryset.filter(customer=user)
        elif user.role == 'receptionist':
            queryset = queryset.filter(receptionist=user)
        elif user.role == 'technician':
            queryset = queryset.filter(work_logs__technician=user).distinct()
        elif user.role == 'branch_manager':
            queryset = queryset.filter(receptionist__branch=user.branch)

        # Filter by status
        repair_status = self.request.query_params.get('repair_status')
        pair_status = self.request.query_params.get('pair_status')

        if repair_status:
            queryset = queryset.filter(repair_status=repair_status)
        if pair_status:
            queryset = queryset.filter(pair_status=pair_status)

        return queryset.order_by('-created_at')

    @action(methods=['post'], url_path='update-repair-status', detail=True)
    def update_repair_status(self, request, pk):
        ticket = self.get_object()
        new_status = request.data.get('new_status')

        if new_status not in dict(RepairTicket.REPAIR_STATUS_CHOICES):
            return Response({'error': 'Trạng thái không hợp lệ'}, status=status.HTTP_400_BAD_REQUEST)

        old_status = ticket.repair_status
        ticket.repair_status = new_status
        ticket.save()

        # Handle work log
        if new_status == 'repairing' and old_status != 'repairing':
            WorkLog.objects.create(technician=request.user, repair_ticket=ticket)
        elif new_status == 'completed' and old_status == 'repairing':
            work_log = ticket.work_logs.filter(end_date__isnull=True).first()
            if work_log:
                work_log.end_date = datetime.now(timezone.utc)
                work_log.save()

        return Response({'message': 'Cập nhật trạng thái thành công'})

    @action(methods=['post'], url_path='update-paid-status', detail=True)
    def update_paid_status(self, request, pk):
        ticket = self.get_object()
        new_status = request.data.get('status')

        if new_status not in dict(RepairTicket.PAID_STATUS_CHOICES):
            return Response({'error': 'Trạng thái không hợp lệ'}, status=status.HTTP_400_BAD_REQUEST)

        ticket.paid_status = new_status
        ticket.save()
        return Response({'message': 'Cập nhật trạng thái thanh toán thành công'})

    @action(methods=['get'], url_path='queue/(?P<branch_id>[^/.]+)', detail=False)
    def current_queue(self, request, branch_id):
        today = datetime.now(timezone.utc).date()
        tickets = self.queryset.filter(
            receptionist__branch_id=branch_id,
            created_at__date=today,
            repair_status = 'reception'
        ).order_by('-created_at')

        serializer = RepairTicketQueueSerializer(tickets, many=True)
        return Response(serializer.data)


# ============= WORK LOG VIEWSET =============
class WorkLogViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView, generics.CreateAPIView, generics.UpdateAPIView):
    queryset = WorkLog.objects.filter(active=True).select_related('technician', 'repair_ticket').all()
    serializer_class = WorkLogSerializer
    pagination_class = BasePagination
    permission_classes = [IsTechnicianOrManager]

    def get_queryset(self):
        user = self.request.user
        queryset = self.queryset

        if user.role == 'technician':
            queryset = queryset.filter(technician=user)
        if user.role == 'branch_manager':
            queryset = queryset.filter(technician__branch=user.branch)

        ticket_id = self.request.query_params.get('ticket_id')
        if ticket_id:
            queryset = queryset.filter(repair_ticket_id=ticket_id)

        return queryset

    @action(methods=['post'], url_path='add-step', detail=True)
    def add_step(self, request, pk):
        work_log = self.get_object()

        step = RepairStep.objects.create(
            work_log=work_log,
            step_description=request.data.get('step_description'),
            device_status=request.data.get('device_status', '')
        )

        # Add used parts if any
        used_parts = request.data.get('used_parts', [])
        for part in used_parts:
            RepairStep.objects.create(
                step=step,
                product_id=part.get('product_id'),
                price=part.get('price'),
                quantity=part.get('quantity', 1)
            )

        return Response(RepairStepSerializer(step).data)

    @action(methods=['post'], url_path='complete', detail=True)
    def complete_work(self, request, pk):
        work_log = self.get_object()
        work_log.end_date=datetime.now(timezone.utc)
        work_log.save()

        # Update repair ticket if this is the last work log
        if not work_log.repair_ticket.work_logs.filter(end_date__isnull=True).exists():
            work_log.repair_ticket.repair_status = 'completed'
            work_log.repair_ticket.save()

        return Response({'message': 'Kết thúc công việc'})


# ============= DASHBOARD VIEWSET =============
class DashboardViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(methods=['get'], url_path='overview', detail=False)
    def overview(self, request):
        user = self.request.user
        today = datetime.now(timezone.utc).date()
        tomorrow = today + timedelta(days=1)

        if user.role == 'admin':
            data = {
                'total_revenue_today': Order.objects.filter(
                    created_at__date=today,
                    status='paid'
                ).aggregate(Sum('total_amount'))['total_amount__sum'] or 0,
                'total_orders_today': Order.objects.filter(created_at__date=today).count(),
                'total_repair_tickets_today': RepairTicket.objects.filter(created_at__date=today).count(),
                'low_stock_count': ProductStock.objects.filter(quantity__lte=10).count(),
                'revenue_by_branch': Branch.objects.annotate(
                    revenue=Sum('order__total_amount', filter=Q(order__created_at__date=today, order__status='paid'))
                ).values('name', 'revenue')
            }

        elif user.role == 'branch_manager':
            data = {
                'total_revenue_today': Order.objects.filter(
                    saler__branch=user.branch,
                    created_at__date=today,
                    status='paid'
                ).aggregate(Sum('total_amount'))['total_amount__sum'] or 0,
                'total_orders_today': Order.objects.filter(
                    saler__branch=user.branch,
                    created_at__date=today
                ).count(),
                'total_repair_tickets_today': RepairTicket.objects.filter(
                    receptionist__branch=user.branch,
                    created_at__date=today
                ).count(),
                'low_stock_count': ProductStock.objects.filter(
                    branch=user.branch,
                    quantity__lte=10
                ).count(),
            }

        elif user.role == 'saler':
            data = {
                'total_sales_today': Order.objects.filter(
                    saler=user,
                    created_at__date=today,
                    status='paid'
                ).aggregate(Sum('total_amount'))['total_amount__sum'] or 0,
                'total_orders_today': Order.objects.filter(saler=user, created_at__date=today).count(),
            }

        elif user.role == 'receptionist':
            data = {
                'total_tickets_today': RepairTicket.objects.filter(
                    receptionist=user,
                    created_at__date=today
                ).count(),
                'pending_tickets': RepairTicket.objects.filter(
                    receptionist=user,
                    repair_status='reception'
                ).count(),
            }

        elif user.role == 'technician':
            data = {
                'assigned_tickets': RepairTicket.objects.filter(
                    work_logs__technician=user,
                    work_logs__end_date__isnull=True
                ).distinct().count(),
                'completed_today': WorkLog.objects.filter(
                    technician=user,
                    end_date__date=today
                ).count(),
            }

        else:  # customer
            data = {
                'total_orders': Order.objects.filter(customer=user).count(),
                'total_repairs': RepairTicket.objects.filter(customer=user).count(),
                'active_warranties': Warranty.objects.filter(
                    order__customer=user,
                    end_date__gte=datetime.now(timezone.utc)
                ).count(),
            }

        return Response(data)

    @action(methods=['get'], url_path='recent-activities', detail=False)
    def recent_activities(self, request):
        user = request.user
        limit = int(request.query_params.get('limit', 10))

        if user.role == 'customer':
            orders = Order.objects.filter(customer=user)[:limit]
            repairs = RepairTicket.objects.filter(customer=user)[:limit]

            activities = []
            for order in orders:
                activities.append({
                    'type': 'order',
                    'id': order.id,
                    'description': f"Đơn hàng #{order.id} - {order.total_amount}đ",
                    'status': order.status,
                    'created_at': order.created_at
                })
            for repair in repairs:
                activities.append({
                    'type': 'repair',
                    'id': repair.id,
                    'description': f"Phiếu sửa chữa #{repair.id}",
                    'status': repair.repair_status,
                    'created_at': repair.created_at
                })

            activities.sort(key=lambda x: x['created_at'], reverse=True)
            return Response(activities[:limit])

        return Response([])