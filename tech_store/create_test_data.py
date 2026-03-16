# create_test_data.py
import os
import sys
import django
import random
from datetime import datetime, timedelta

# Cấu hình đường dẫn
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.append(BASE_DIR)

# Set biến môi trường cho Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'tech_store.settings')

# Khởi tạo Django
django.setup()

# Import sau khi setup
from django.utils import timezone
from django.contrib.auth.hashers import make_password
from faker import Faker

# Import models - Thử với nhiều tên app khác nhau
try:
    from api.models import (
        User, Branch, ProductCategory, Product, ProductStock,
        Order, OrderItem, RepairTicket, Warranty, WorkLog, RepairStep, RepairStepUse
    )

    print("✓ Import models từ 'api' thành công")
except ImportError:
    try:
        from techapp.models import (
            User, Branch, ProductCategory, Product, ProductStock,
            Order, OrderItem, RepairTicket, Warranty, WorkLog, RepairStep, RepairStepUse
        )

        print("✓ Import models từ 'techapp' thành công")
    except ImportError:
        from core.models import (
            User, Branch, ProductCategory, Product, ProductStock,
            Order, OrderItem, RepairTicket, Warranty, WorkLog, RepairStep, RepairStepUse
        )

        print("✓ Import models từ 'core' thành công")

# Khởi tạo Faker với tiếng Việt
fake = Faker('vi_VN')


# ==================== HÀM TẠO DỮ LIỆU ====================

def create_branches(n=3):
    """Tạo chi nhánh test"""
    print(f"\n1. Đang tạo {n} chi nhánh...")
    branches = []

    for i in range(n):
        branch, created = Branch.objects.get_or_create(
            name=f'Chi nhánh {i + 1} - {fake.city()}',
            defaults={
                'address': fake.address(),
                'phone': fake.phone_number()[:10],  # Giới hạn 10 số
                'email': fake.email(),
                'opening_hours': '08:00 - 21:00'
            }
        )
        branches.append(branch)
        if created:
            print(f"  ✓ Đã tạo: {branch.name}")
        else:
            print(f"  • Đã tồn tại: {branch.name}")

    return branches


def create_categories():
    """Tạo danh mục sản phẩm"""
    print("\n2. Đang tạo danh mục sản phẩm...")

    categories_data = [
        {'name': 'Điện thoại', 'description': 'Các dòng điện thoại thông minh'},
        {'name': 'Laptop', 'description': 'Máy tính xách tay các loại'},
        {'name': 'Máy tính bảng', 'description': 'Tablet, iPad'},
        {'name': 'Phụ kiện', 'description': 'Tai nghe, sạc, ốp lưng, cáp'},
        {'name': 'Đồng hồ thông minh', 'description': 'Smartwatch, Apple Watch'},
        {'name': 'Âm thanh', 'description': 'Loa, tai nghe cao cấp'},
        {'name': 'Màn hình', 'description': 'Màn hình máy tính'},
        {'name': 'Linh kiện', 'description': 'RAM, ổ cứng, bàn phím, chuột'}
    ]

    categories = []
    for cat_data in categories_data:
        cat, created = ProductCategory.objects.get_or_create(
            name=cat_data['name'],
            defaults={'description': cat_data['description']}
        )
        categories.append(cat)
        if created:
            print(f"  ✓ Đã tạo danh mục: {cat.name}")

    return categories


def create_users(branches, n=30):
    """Tạo người dùng test"""
    print(f"\n3. Đang tạo {n} người dùng...")

    # Phân bổ roles
    roles = []
    for i in range(n):
        if i < 20:
            roles.append('customer')
        elif i < 23:
            roles.append('saler')
        elif i < 25:
            roles.append('receptionist')
        elif i < 28:
            roles.append('technician')
        elif i < 29:
            roles.append('branch_manager')
        else:
            roles.append('admin')

    users = []
    created_count = 0

    for i in range(n):
        role = roles[i]
        branch = random.choice(branches) if role not in ['admin', 'customer'] else None

        username = f"{role}_{i + 1}_{fake.user_name()}"

        # Kiểm tra username đã tồn tại chưa
        if User.objects.filter(username=username).exists():
            print(f"  • Username {username} đã tồn tại, bỏ qua")
            continue

        user = User.objects.create_user(
            username=username,
            email=fake.email(),
            password='123456',  # Mật khẩu mặc định
            first_name=fake.first_name(),
            last_name=fake.last_name(),
            role=role,
            phone=fake.phone_number()[:15],  # Giới hạn độ dài
            branch=branch,
            is_active=True
        )
        users.append(user)
        created_count += 1

        if created_count % 10 == 0:
            print(f"  Đã tạo {created_count}/{n} users")

    print(f"  ✓ Đã tạo {created_count} users mới")
    return users


def create_products(categories, n=200):
    """Tạo sản phẩm test với giá trị hợp lý"""
    print(f"\n4. Đang tạo {n} sản phẩm...")

    product_templates = [
        {'name': 'iPhone', 'min_price': 5000000, 'max_price': 25000000, 'category': 'Điện thoại'},
        {'name': 'Samsung Galaxy', 'min_price': 3000000, 'max_price': 20000000, 'category': 'Điện thoại'},
        {'name': 'Xiaomi', 'min_price': 2000000, 'max_price': 12000000, 'category': 'Điện thoại'},
        {'name': 'OPPO', 'min_price': 3000000, 'max_price': 15000000, 'category': 'Điện thoại'},
        {'name': 'MacBook', 'min_price': 15000000, 'max_price': 50000000, 'category': 'Laptop'},
        {'name': 'Dell XPS', 'min_price': 12000000, 'max_price': 40000000, 'category': 'Laptop'},
        {'name': 'HP Pavilion', 'min_price': 8000000, 'max_price': 25000000, 'category': 'Laptop'},
        {'name': 'Lenovo ThinkPad', 'min_price': 10000000, 'max_price': 35000000, 'category': 'Laptop'},
        {'name': 'iPad', 'min_price': 7000000, 'max_price': 25000000, 'category': 'Máy tính bảng'},
        {'name': 'Samsung Tab', 'min_price': 5000000, 'max_price': 18000000, 'category': 'Máy tính bảng'},
        {'name': 'Tai nghe', 'min_price': 200000, 'max_price': 5000000, 'category': 'Phụ kiện'},
        {'name': 'Sạc dự phòng', 'min_price': 200000, 'max_price': 2000000, 'category': 'Phụ kiện'},
        {'name': 'Ốp lưng', 'min_price': 50000, 'max_price': 500000, 'category': 'Phụ kiện'},
        {'name': 'Cáp sạc', 'min_price': 50000, 'max_price': 500000, 'category': 'Phụ kiện'},
        {'name': 'Apple Watch', 'min_price': 5000000, 'max_price': 15000000, 'category': 'Đồng hồ thông minh'},
    ]

    # Tạo category dict để tra cứu nhanh
    category_dict = {cat.name: cat for cat in categories}

    products = []
    created_count = 0

    for i in range(n):
        template = random.choice(product_templates)
        category = category_dict.get(template['category'])

        if not category:
            category = random.choice(categories)

        # Tạo giá trong khoảng cho phép
        price = random.randint(template['min_price'], template['max_price'])

        # Tạo tên sản phẩm
        version = random.choice(['Pro', 'Plus', 'Max', 'Ultra', '', 'Gen 1', 'Gen 2'])
        name = f"{template['name']} {version} {fake.word().capitalize()} {i + 1}"
        name = name.strip()

        # Kiểm tra sản phẩm đã tồn tại chưa
        if Product.objects.filter(name=name).exists():
            continue

        product = Product(
            name=name,
            category=category,
            warranty_period=random.choice([6, 12, 24, 36]),
            description=fake.text(max_nb_chars=200),
            price=price,
            selling_price=int(price * random.uniform(1.05, 1.2))  # Lợi nhuận 5-20%
        )
        products.append(product)
        created_count += 1

    # Bulk create products
    if products:
        created_products = Product.objects.bulk_create(products, batch_size=100)
        print(f"  ✓ Đã tạo {len(created_products)} sản phẩm mới")
        return created_products
    else:
        print("  • Không có sản phẩm mới nào được tạo")
        return list(Product.objects.all()[:n])


def create_stock(products, branches):
    """Tạo tồn kho cho từng chi nhánh"""
    print("\n5. Đang tạo tồn kho...")

    # LẤY PRODUCTS TỪ DATABASE (đảm bảo đã lưu)
    product_ids = [p.id for p in products if p.id]

    if not product_ids:
        # Nếu không có product nào có ID, lấy tất cả từ DB
        all_products = list(Product.objects.all())
        if not all_products:
            print("  ✗ Không có sản phẩm nào trong database")
            return []
        products = all_products
    else:
        # Lọc chỉ lấy products có ID
        products = [p for p in products if p.id]

    stocks = []
    created_count = 0

    for product in products[:100]:  # Chỉ 100 sản phẩm đầu
        for branch in branches:
            # Kiểm tra đã tồn tại chưa
            if ProductStock.objects.filter(product=product, branch=branch).exists():
                continue

            stock = ProductStock(
                product=product,
                branch=branch,
                quantity=random.randint(0, 100)
            )
            stocks.append(stock)
            created_count += 1

    # Bulk create stocks
    if stocks:
        ProductStock.objects.bulk_create(stocks, batch_size=200)
        print(f"  ✓ Đã tạo {created_count} bản ghi tồn kho")
    else:
        print("  • Không có tồn kho mới nào được tạo")

    return stocks


def create_orders(users, products, n=50):
    """Tạo đơn hàng test - KHÔNG dùng bulk_create phức tạp"""
    print(f"\n6. Đang tạo {n} đơn hàng...")

    customers = [u for u in users if u.role == 'customer']
    saler_staff = [u for u in users if u.role == 'saler']

    if not customers or not saler_staff:
        print("  ✗ Không đủ customer hoặc saler để tạo đơn hàng")
        return []

    orders = []

    for i in range(n):
        # Tạo đơn hàng
        order = Order.objects.create(
            customer=random.choice(customers),
            saler=random.choice(saler_staff),
            total_amount=0,  # Sẽ update sau
            status=random.choice(['unpaid', 'paid', 'cancelled']),
            created_at=fake.date_time_between(start_date='-3M', end_date='now')
        )

        # Tạo order items
        total = 0
        num_items = random.randint(1, 4)

        for j in range(num_items):
            product = random.choice(products[:100])
            quantity = random.randint(1, 2)
            price = product.selling_price
            item_total = price * quantity

            # Tránh tổng tiền quá lớn
            if total + item_total > 50000000:
                continue

            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=quantity,
                price=price
            )
            total += item_total

            # Tạo warranty nếu đã thanh toán
            if order.status == 'paid':
                Warranty.objects.create(
                    order=order,
                    product=product,
                    end_date=order.created_at + timedelta(days=product.warranty_period * 30)
                )

        # Cập nhật tổng tiền nếu có items
        if total > 0:
            order.total_amount = total
            order.save()
            orders.append(order)
        else:
            # Nếu không có items, xóa order vừa tạo
            order.delete()

        if (i + 1) % 10 == 0:
            print(f"  Đã tạo {len(orders)}/{i + 1} đơn hàng")

    print(f"  ✓ Đã tạo {len(orders)} đơn hàng thành công")
    return orders


def create_repair_tickets(users, products, branches, n=30):
    """Tạo phiếu sửa chữa test"""
    print(f"\n7. Đang tạo {n} phiếu sửa chữa...")

    customers = [u for u in users if u.role == 'customer']
    receptionists = [u for u in users if u.role == 'receptionist']
    technicians = [u for u in users if u.role == 'technician']

    if not customers or not receptionists:
        print("  ✗ Không đủ customer hoặc receptionist để tạo phiếu sửa chữa")
        return []

    tickets = []

    for i in range(n):
        customer = random.choice(customers)
        receptionist = random.choice(receptionists)
        product = random.choice(products[:50]) if products and random.random() > 0.3 else None

        repair_status = random.choice(['reception', 'repairing', 'completed', 'cancelled'])
        paid_status = random.choice(['unpaid', 'paid']) if repair_status == 'completed' else 'unpaid'

        ticket = RepairTicket.objects.create(
            customer=customer,
            receptionist=receptionist,
            product=product,
            product_decription=fake.text(max_nb_chars=100) if not product else '',
            repair_status=repair_status,
            issue_decrpition=fake.text(max_nb_chars=200),
            estimated_cost=random.randint(100000, 2000000) if random.random() > 0.3 else None,
            actual_cost=random.randint(100000,
                                       2000000) if repair_status == 'completed' and random.random() > 0.3 else None,
            paid_status=paid_status,
            created_at=fake.date_time_between(start_date='-1M', end_date='now')
        )

        # Tạo work log nếu đang sửa chữa hoặc đã hoàn thành
        if repair_status in ['repairing', 'completed'] and technicians:
            technician = random.choice(technicians)

            work_log = WorkLog.objects.create(
                technician=technician,
                repair_ticket=ticket,
                start_date=ticket.created_at + timedelta(hours=random.randint(1, 24)),
                end_date=None if repair_status == 'repairing' else
                ticket.created_at + timedelta(hours=random.randint(24, 72))
            )

            # Tạo repair steps
            num_steps = random.randint(1, 3)
            for j in range(num_steps):
                step = RepairStep.objects.create(
                    work_log=work_log,
                    step_description=f"Bước {j + 1}: {fake.text(max_nb_chars=100)}",
                    device_status=fake.text(max_nb_chars=50)
                )

                # Tạo linh kiện sử dụng
                if random.random() > 0.5:
                    repair_product = random.choice(products[:20])
                    RepairStepUse.objects.create(
                        step=step,
                        product=repair_product,
                        price=repair_product.selling_price,
                        quantity=random.randint(1, 2)
                    )

        tickets.append(ticket)

        if (i + 1) % 10 == 0:
            print(f"  Đã tạo {i + 1}/{n} phiếu sửa chữa")

    print(f"  ✓ Đã tạo {len(tickets)} phiếu sửa chữa")
    return tickets


def print_summary(branches, categories, users, products, stocks, orders, tickets):
    """In tổng kết"""
    print("\n" + "=" * 50)
    print("KẾT QUẢ TẠO DỮ LIỆU")
    print("=" * 50)
    print(f"✓ Chi nhánh: {len(branches)}")
    print(f"✓ Danh mục: {len(categories)}")
    print(f"✓ Người dùng: {len(users)}")
    print(f"✓ Sản phẩm: {len(products)}")
    print(f"✓ Tồn kho: {len(stocks)}")
    print(f"✓ Đơn hàng: {len(orders)}")
    print(f"✓ Phiếu sửa chữa: {len(tickets)}")
    print("=" * 50)


def clear_data():
    """Xóa dữ liệu cũ (tùy chọn)"""
    print("\n=== XÓA DỮ LIỆU CŨ ===")

    confirm = input("Bạn có chắc muốn xóa tất cả dữ liệu cũ? (y/n): ")
    if confirm.lower() == 'y':
        # Xóa theo thứ tự để tránh lỗi khóa ngoại
        RepairStepUse.objects.all().delete()
        RepairStep.objects.all().delete()
        WorkLog.objects.all().delete()
        RepairTicket.objects.all().delete()
        Warranty.objects.all().delete()
        OrderItem.objects.all().delete()
        Order.objects.all().delete()
        ProductStock.objects.all().delete()
        Product.objects.all().delete()
        ProductCategory.objects.all().delete()
        User.objects.filter(is_superuser=False).delete()
        Branch.objects.all().delete()

        print("✓ Đã xóa tất cả dữ liệu cũ")
    else:
        print("• Giữ lại dữ liệu cũ")


def main():
    """Hàm chính"""
    print("\n" + "=" * 60)
    print("BẮT ĐẦU TẠO DỮ LIỆU TEST CHO HỆ THỐNG")
    print("=" * 60)

    # 1. Tạo chi nhánh
    branches = create_branches(3)

    # 2. Tạo danh mục
    categories = create_categories()

    # 3. Tạo users
    users = create_users(branches, 30)

    # 4. Tạo sản phẩm
    products = create_products(categories, 200)

    # ĐẢM BẢO TẤT CẢ PRODUCTS ĐÃ LƯU
    # Refresh từ database
    product_ids = [p.id for p in products if p.id]
    if product_ids:
        products = list(Product.objects.filter(id__in=product_ids))
    else:
        products = list(Product.objects.all())
    print(f"  • Đã load {len(products)} sản phẩm từ database")

    # 5. Tạo tồn kho
    stocks = create_stock(products, branches)

    # 6. Tạo đơn hàng
    orders = create_orders(users, products, 50)

    # 7. Tạo phiếu sửa chữa
    tickets = create_repair_tickets(users, products, branches, 30)

    # In tổng kết
    print_summary(branches, categories, users, products, stocks, orders, tickets)

    print("\n" + "=" * 60)
    print("HOÀN TẤT TẠO DỮ LIỆU TEST")
    print("=" * 60)


if __name__ == '__main__':
    main()