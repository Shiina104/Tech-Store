# Tech-Store

Hệ thống quản lý cửa hàng công nghệ gồm **backend Django REST Framework** và **frontend Next.js 15**.

---

## Yêu cầu hệ thống

| Thành phần | Phiên bản tối thiểu |
|---|---|
| Python | 3.11+ |
| Node.js | 18+ |
| MySQL | 8.0+ |
| npm | 9+ |

---

## Cấu trúc dự án

```
Tech-Store/
├── tech_store/          # Backend Django
│   ├── manage.py
│   ├── requirements.txt
│   ├── core/            # Cấu hình Django (settings, urls, wsgi)
│   └── apps/            # Các app: users, products, orders, repairs, queues, ...
└── nextjs-ecommerce-template/   # Frontend Next.js
    ├── package.json
    └── src/
```

---

## Cài đặt Backend (Django)

### 1. Tạo database MySQL

Đăng nhập MySQL và tạo database:

```sql
CREATE DATABASE techstoredb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Tạo virtual environment và cài dependencies

```bash
cd Tech-Store

# Tạo venv
python -m venv .venv

# Kích hoạt venv
# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

# Cài packages
pip install -r tech_store/requirements.txt
```

### 3. Cấu hình settings

Mở file `tech_store/core/settings.py` và chỉnh các thông số sau:

```python
# Kết nối MySQL
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': 'techstoredb',
        'USER': 'root',          # Tên user MySQL của bạn
        'PASSWORD': '123456',    # Mật khẩu MySQL của bạn
        'HOST': '',              # Mặc định localhost
    }
}

# Cloudinary (lưu trữ ảnh)
CLOUDINARY_STORAGE = {
    'CLOUD_NAME': '<your_cloud_name>',
    'API_KEY':    '<your_api_key>',
    'API_SECRET': '<your_api_secret>',
}

# Email (Gmail SMTP — tùy chọn)
EMAIL_HOST_USER     = '<your_gmail>'
EMAIL_HOST_PASSWORD = '<your_app_password>'   # App Password 16 ký tự

# CORS — thêm origin của frontend nếu dùng port khác 3000
CORS_ALLOWED_ORIGINS = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
]
```

> **Cloudinary:** Đăng ký miễn phí tại [cloudinary.com](https://cloudinary.com), lấy Cloud Name / API Key / API Secret từ Dashboard.
>
> **Gmail App Password:** Tạo tại `myaccount.google.com/apppasswords` (cần bật 2FA).

### 4. Chạy migrations và khởi tạo dữ liệu

```bash
cd tech_store

# Tạo bảng CSDL
python manage.py migrate

# (Tuỳ chọn) Tạo dữ liệu mẫu
python manage.py shell -c "exec(open('create_test_data.py').read())"

# Tạo tài khoản admin Django (quản lý trang /admin/)
python manage.py createsuperuser
```

### 5. Chạy server backend

```bash
python manage.py runserver
```

Backend chạy tại: **http://localhost:8000**

| URL | Mô tả |
|---|---|
| `http://localhost:8000/api/` | REST API |
| `http://localhost:8000/swagger/` | Swagger UI |
| `http://localhost:8000/redoc/` | ReDoc |
| `http://localhost:8000/admin/` | Django Admin |

---

## Cài đặt Frontend (Next.js)

### 1. Cài dependencies

```bash
cd nextjs-ecommerce-template
npm install
```

### 2. Tạo file biến môi trường

Tạo file `.env.local` trong thư mục `nextjs-ecommerce-template/`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

> Nếu backend chạy ở port hoặc host khác, thay đổi giá trị cho phù hợp.

### 3. Chạy server frontend

```bash
# Development mode
npm run dev
```

Frontend chạy tại: **http://localhost:3000**

---

## Chạy cả hai cùng lúc

Mở **2 terminal** song song:

**Terminal 1 — Backend:**
```bash
cd Tech-Store
.\.venv\Scripts\Activate.ps1          # Windows
python tech_store/manage.py runserver
```

**Terminal 2 — Frontend:**
```bash
cd Tech-Store/nextjs-ecommerce-template
npm run dev
```

---

## Tài khoản mặc định (sau khi chạy create_test_data.py)

| Role | Username | Password |
|---|---|---|
| Admin | `admin_25` | `123456` |
| Branch Manager | `branch_manager_22` | `123456` |
| Saler | `saler_13` | `123456` |
| Receptionist | `receptionist_16` | `123456` |
| Technician | `technician_19` | `123456` |
| Customer | `customer_1` | `123456` |

---

## Build production (Frontend)

```bash
cd nextjs-ecommerce-template
npm run build
npm run start
```

---

## Tài liệu thêm

- [API Reference](./API_REFERENCE.md) — Toàn bộ endpoints, method, quyền truy cập
- [Role & API Summary](./ROLE_API_SUMMARY.txt) — Tóm tắt quyền theo từng role
