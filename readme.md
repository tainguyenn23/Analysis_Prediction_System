# 📊 SalesAnalytics RESTful — Hệ thống RESTful cho Phân tích & Dự đoán Doanh thu

## 🌟 Giới thiệu

SalesAnalytics là ứng dụng web được xây dựng bằng Django (DRF) và ReactJS cho việc trực quan hóa, cung cấp các tính năng:

- 🔐 Đăng ký / Đăng nhập với xác thực JWT
- 📤 Upload file dữ liệu doanh thu (Excel / CSV)
- 📈 Phân tích thống kê mô tả với Pandas
- 🤖 Dự đoán doanh thu tương lai bằng mô hình Machine Learning (Linear Regression, Random Forest)
- 📊 Hiển thị kết quả và biểu đồ trực quan

---------

## 🧰 Công nghệ sử dụng

### 🔹 Backend

| Công nghệ | Mô tả |
|-----------|-------|
| Python 3.11+ | Ngôn ngữ lập trình chính |
| Django 5+ | Web Framework |
| Django REST Framework | Xây dựng REST API |
| SimpleJWT | Xác thực bằng token JWT |
| django-cors-headers | Cho phép ReactJS truy cập API |
| Pandas | Phân tích và xử lý dữ liệu |
| Scikit-learn | Mô hình học máy |
| OpenPyXL | Đọc/ghi file Excel |

### 🔹 Frontend

| Công nghệ | Mô tả |
|-----------|-------|
| React 18 + TypeScript | Thư viện xây dựng giao diện với type safety |
| Vite | Build tool và dev server cực nhanh |
| TailwindCSS | Utility-first CSS framework |
| shadcn/ui | Component library (Radix UI) |
| TanStack Query | Data fetching và state management |
| TanStack Table | Bảng dữ liệu với sorting, filtering, pagination |
| Recharts | Thư viện biểu đồ tương tác |
| React Router v6 | Routing client-side |
| React Hook Form + Zod | Form validation |
| Axios | HTTP client gọi API Django |

---

## 🧱 Cấu trúc dự án

```
SalesAnalytics-System/
├── backend/                  # Django RESTful API Server
│   ├── accounts/             # Identity & Access Management (JWT)
│   ├── analysis/             # Core BI Logic, K-means & Data Pipeline
│   └── forecasting/          # Machine Learning Services
└── frontend/                 # React & TypeScript Dashboard
```

---

## ⚙️ Hướng dẫn cài đặt

### 1. Clone repository

```bash
git clone https://github.com/your-repo/SalesAnalytics.git
cd SalesAnalytics
```

### 2. Tạo môi trường ảo

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python -m venv venv
source venv/bin/activate
```

### 3. Cài đặt thư viện

```bash
pip install -r requirements.txt
```

### 4. Chạy migrations

```bash
python manage.py makemigrations
python manage.py migrate
```

### 5. Khởi chạy server

```bash
python manage.py runserver
```

Server sẽ chạy tại: `http://127.0.0.1:8000/`

---

## 🔌 API Endpoints

Base URL: `http://127.0.0.1:8000/`

> 🔒 Trừ `POST /api/auth/token/` và `POST /api/auth/register/`, các endpoint còn lại yêu cầu JWT `Authorization: Bearer <access_token>`.

### 🔐 Authentication & Users (`/api/auth/`)

| Endpoint | Phương thức | Mô tả |
|----------|-------------|-------|
| `/api/auth/token/` | POST | Đăng nhập, trả về `access`(SimpleJWT) |
| `/api/auth/register/` | POST | Đăng ký tài khoản mới |
| `/api/auth/users/` | GET | Danh sách user (chỉ `is_staff`) |
| `/api/auth/users/<pk>/` | GET | Lấy thông tin user (admin hoặc chính chủ) |
| `/api/auth/users/<pk>/` | PUT | Cập nhật user (admin hoặc chính chủ, hỗ trợ partial update) |

### 📊 Analysis (`/api/analysis/`)

| Endpoint | Phương thức | Mô tả |
|----------|-------------|-------|
| `/api/analysis/upload/` | POST | Upload file CSV/Excel (`multipart/form-data`, field `file`) |
| `/api/analysis/files/` | GET | Danh sách file đã upload của user (search, ordering) |
| `/api/analysis/files/<pk>/` | GET | Chi tiết 1 file |
| `/api/analysis/files/<pk>/` | DELETE | Xóa file và dữ liệu liên quan |
| `/api/analysis/dashboard/<file_id>/` | GET | Dashboard tổng quan theo file |
| `/api/analysis/summary/<file_id>/` | GET | Thống kê nâng cao theo file |
| `/api/analysis/records/<file_id>/` | GET | Danh sách bản ghi có filter/search/pagination |
| `/api/analysis/export-records/<file_id>/` | GET | Export bản ghi ra CSV hoặc Excel |
| `/api/analysis/charts/<file_id>/` | GET | Dữ liệu biểu đồ (revenue_over_time, top_products, category_breakdown, region_breakdown) |
| `/api/analysis/filters/<file_id>/` | GET | Danh sách categories, regions, date range |
| `/api/analysis/clusters/<file_id>/` | GET | K-means clustering theo sản phẩm |

**Query params thường dùng (records/dashboard/summary/charts/export-records):**
- `search`: Tìm theo `product_name`, `category`, `region`
- `category`: Lọc theo danh mục
- `region`: Lọc theo vùng
- `start_date`, `end_date`: Lọc theo khoảng ngày
- `ordering`: Mặc định `-order_date`

**Query params riêng cho `/api/analysis/records/<file_id>/`:**
- `page`
- `page_size` (max 100)
- `ordering`: `order_date`, `total_revenue`, `total_profit`, `quantity`, `product_name`

**Query params riêng cho `/api/analysis/charts/<file_id>/`:**
- `group_by`: `day` hoặc `month` (mặc định `month`)
- `top_n`: số lượng top sản phẩm (mặc định `10`)

**Query params riêng cho `/api/analysis/export-records/<file_id>/`:**
- `format`: `csv` (mặc định) hoặc `xlsx`

**Query params riêng cho `/api/analysis/clusters/<file_id>/`:**
- `k`: số cụm từ `2` đến `8` (mặc định `4`)

### 🤖 Forecasting (`/api/forecasting/`)

| Endpoint | Phương thức | Mô tả |
|----------|-------------|-------|
| `/api/forecasting/run/` | POST | Chạy mô hình dự báo và trả kết quả metrics + dữ liệu dự báo |

**Request body tối thiểu:**
```json
{
  "file_id": 1
}
```

**Request body đầy đủ (khuyến nghị):**
```json
{
  "file_id": 1,
  "algorithm": "RANDOM_FOREST",
  "target": "revenue",
  "horizon": "30_days",
  "filters": {
    "category": "Electronics",
    "region": "Hà Nội"
  }
}
```

**Ghi chú tham số (theo backend hiện tại):**
- `file_id`: bắt buộc
- `algorithm`: tùy chọn, mặc định `RANDOM_FOREST`
- `model_name`: alias cho `algorithm` (nếu gửi cả 2, backend ưu tiên `model_name`)
- `target`: tùy chọn, mặc định `revenue`
- `horizon`: tùy chọn, mặc định `30_days`
- `filters`: tùy chọn (`category`, `region`)

---

## 📋 Định dạng file dữ liệu đầu vào

File Excel/CSV cần có **8 cột** sau:

| Cột | Mô tả | Bắt buộc |
|-----|-------|----------|
| `Order_Date` | Ngày đặt hàng | ✅ |
| `Product_Name` | Tên sản phẩm | ✅ |
| `Category` | Danh mục sản phẩm | ✅ |
| `Quantity` | Số lượng | ✅ |
| `Unit_Price` | Đơn giá | ✅ |
| `Cost_Price` | Giá vốn | ✅ |
| `Region` | Khu vực/Vùng miền | ✅ |
| `Promotion` | Có khuyến mãi không ) | ❌ |

> 💡 **Lưu ý**: Hệ thống hỗ trợ tên cột tiếng Việt lẫn tiếng Anh (VD: "Giá vốn", "cost", "Gia Nhap" đều được nhận diện là `Cost_Price`)

---

## ✨ Tính năng nổi bật

### 1. 💰 Phân tích Lợi nhuận (Profit Analysis)

- Tính toán lợi nhuận thực tế từ doanh thu và giá vốn
- Biểu đồ so sánh **Doanh thu vs Lợi nhuận** theo thời gian
- Xác định sản phẩm/danh mục có biên lợi nhuận cao nhất

### 2. 🗺️ Phân tích theo Khu vực (Geo-Analytics)

- Biểu đồ tròn/cột thể hiện doanh số theo từng vùng miền
- Insight giúp định hướng chiến lược bán hàng

### 3. 📑 Quản lý dữ liệu thông minh (Smart Data Grid)

- Hiển thị bảng dữ liệu với khả năng **Lọc**, **Sắp xếp**, **Phân trang**
- Truy vấn trực tiếp từ SQLite thay vì đọc file Excel
- Hiệu suất cao với lượng dữ liệu lớn

### 4. 🤖 AI Dự đoán ổn định (Explainable AI)
#### ✅ Đã triển khai:

**Linear Regression (Ridge)**
- Sử dụng Ridge Regression với L2 regularization
- Phù hợp với dữ liệu có pattern tuyến tính
- Feature engineering tự động (lags, moving averages, cyclical encoding)

**Random Forest**
- Cấu hình tối ưu cho Time Series (tránh overfitting)
- Xử lý tốt dữ liệu phi tuyến và multicollinearity
- Feature importance tự động

**Tính năng chung:** 
- ✅ Tự động chọn frequency (daily/weekly/monthly) dựa trên dữ liệu
- ✅ Time-based train/test split (80/20)
- ✅ Recursive multi-step forecasting
- ✅ Metrics đánh giá: R², MAE, RMSE, Baseline comparison
- ✅ Summary KPIs: Total, Average, Min, Max forecast
- ✅ Trend detection (increasing/stable/decreasing)
- ✅ Filter theo category/region
- ✅ Feature importance visualization

### 5. 🎯 Phân cụm sản phẩm thông minh (K-means Clustering)

- Phân cụm sản phẩm thành 2-8 nhóm dựa trên 5 features: doanh thu, số đơn hàng, lợi nhuận, số lượng bán, giá trung bình
- **Intelligent Labeling**: Tự động gán nhãn cho từng cụm với mô tả ý nghĩa:
  - 🌟 **Sản phẩm Ngôi sao**: Chiến lược, doanh thu và lợi nhuận cao nhất
  - 💎 **Phân khúc Cao cấp**: Sản phẩm với giá bán cao
  - 🔥 **Hàng bán chạy**: Số lượng đơn hàng hoặc khối lượng cao
  - 📈 **Nhóm Cần thúc đẩy**: Cần cải thiện chiến lược marketing
  - ✅ **Nhóm Phổ thông**: Sản phẩm ổn định với chỉ số trung bình
- Metrics: Inertia, Silhouette Score
- Statistics chi tiết cho từng cụm: mean revenue, profit, quantity, total revenue share

---

## 🛠️ Quy trình xử lý dữ liệu (Data Processing Pipeline)

Khi người dùng upload file Excel/CSV, hệ thống sẽ tự động thực hiện **7 bước xử lý** để đảm bảo dữ liệu sạch và chính xác trước khi lưu vào cơ sở dữ liệu.

### Bước 1: Đọc file

Hệ thống hỗ trợ đọc các định dạng file phổ biến:

| Định dạng | Encoding hỗ trợ |
|-----------|-----------------|
| `.xlsx`, `.xls` | Tự động (OpenPyXL) |
| `.csv`, `.txt` | UTF-8, Windows-1252 (tự động fallback) |

### Bước 2: Chuẩn hóa tên cột (Column Normalization)

Hệ thống tự động nhận diện và chuyển đổi tên cột từ tiếng Việt hoặc tiếng Anh về format chuẩn. Điều này giúp người dùng không cần phải đổi tên cột trong file Excel trước khi upload.

| Tên chuẩn | Các tên được nhận diện |
|-----------|------------------------|
| `Order_Date` | date, ngày, ngày đặt, thời gian, order date, transaction_date |
| `Product_Name` | product, tên sản phẩm, tên hàng, item, product name |
| `Category` | loại, danh mục, category, nhóm hàng, type |
| `Region` | vùng, miền, tỉnh thành, region, location, khu vực, city |
| `Quantity` | số lượng, sl, qty, quantity, amount |
| `Unit_Price` | giá, đơn giá, giá bán, price, unit price |
| `Cost_Price` | giá vốn, giá nhập, cost, cost price, buying_price |
| `Promotion` | khuyến mãi, giảm giá, discount, promotion, km |

### Bước 3: Làm sạch dữ liệu tiền tệ (Currency Cleaning)

Hệ thống xử lý thông minh các format tiền tệ phổ biến tại Việt Nam:

| Input (trong Excel) | Output (sau xử lý) | Giải thích |
|---------------------|-------------------|------------|
| `25000` | 25000.0 | Số nguyên |
| `25.000` | 25000.0 | Format VN: dấu chấm là separator hàng nghìn |
| `1.500.000` | 1500000.0 | Format VN: 1 triệu 5 |
| `25,000.50` | 25000.5 | Format US: dấu phẩy là separator |
| `1.500,50` | 1500.5 | Format VN: dấu phẩy là decimal |
| `25k` hoặc `25K` | 25000.0 | Viết tắt nghìn |
| `1m5` hoặc `1tr5` | 1500000.0 | Viết tắt triệu |

### Bước 4: Xử lý cột Promotion (Khuyến mãi)

Cột khuyến mãi được chuẩn hóa về dạng **decimal (0-1)**:

| Input | Output | Giải thích |
|-------|--------|------------|
| `0.1` | 0.1 | Đã đúng format (10%) |
| `0.25` | 0.25 | Đã đúng format (25%) |
| `10` | 0.1 | Tự động chia 100 (10% → 0.1) |
| `25%` | 0.25 | Xóa ký hiệu % và chuyển đổi |
| `no`, `false`, `không` | 0.0 | Không có khuyến mãi |

### Bước 5: RULE BASE COST - Ước tính giá vốn

Đây là tính năng đặc biệt giúp **giữ lại dữ liệu** thay vì xóa bỏ khi thiếu thông tin giá vốn.

**Nguyên tắc:** Nếu một dòng có `Unit_Price > 0` nhưng `Cost_Price = 0` (thiếu giá vốn), hệ thống sẽ tự động ước tính:

```
Cost_Price = Unit_Price × 70%
```

**Lý do chọn tỷ lệ 70%:** Đây là tỷ lệ giá vốn/giá bán trung bình trong ngành bán lẻ thời trang và điện tử tại Việt Nam, đảm bảo biên lợi nhuận khoảng 30%.

**Ưu điểm:**
- Không mất dữ liệu doanh thu
- Biểu đồ lợi nhuận vẫn có ý nghĩa phân tích
- Người dùng được thông báo số dòng đã được ước tính

### Bước 6: Validation - Kiểm tra logic nghiệp vụ

Sau khi làm sạch, hệ thống thực hiện các kiểm tra logic để loại bỏ dữ liệu không hợp lệ:

| Điều kiện | Hành động | Lý do |
|-----------|-----------|-------|
| `Quantity <= 0` | Xóa dòng | Không thể bán 0 hoặc âm sản phẩm |
| `Unit_Price <= 0` | Xóa dòng | Giá bán phải dương (hàng tặng có Unit_Price = 0 sẽ bị loại) |
| `Cost_Price <= 0` | Xóa dòng | Sau Smart Fix mà vẫn = 0 là lỗi nghiêm trọng |
| `Order_Date` không hợp lệ | Xóa dòng | Không parse được ngày |
| `Order_Date > Ngày hiện tại` | Xóa dòng | Không cho phép ngày trong tương lai |

**Xử lý ngày tháng:**

Hệ thống sử dụng `dayfirst=True` để parse ngày theo format Việt Nam:
- `02/10/2023` → Ngày 2 tháng 10 năm 2023 ✅
- Không bị hiểu nhầm thành ngày 10 tháng 2 ❌

**Xử lý giá trị rỗng (NaN):**

| Cột | Giá trị mặc định |
|-----|------------------|
| `Region` | "Unknown" |
| `Category` | "Chưa phân loại" |
| `Product_Name` | "Sản phẩm không tên" |
| `Promotion` | 0.0 |

### Bước 7: Lưu vào Database (Batch Insert)

Dữ liệu được lưu vào bảng `SalesRecord` với các tính toán tự động:

```
Actual_Price = Unit_Price × (1 - Promotion)
Total_Revenue = Actual_Price × Quantity
Total_Profit = (Actual_Price - Cost_Price) × Quantity
```

**Ví dụ:**
- Giá gốc: 100,000 VND
- Khuyến mãi: 0.1 (10%)
- Số lượng: 5
- Giá vốn: 70,000 VND

→ Giá thực bán: 100,000 × 0.9 = 90,000 VND
→ Doanh thu: 90,000 × 5 = **450,000 VND**
→ Lợi nhuận: (90,000 - 70,000) × 5 = **100,000 VND**

**Tối ưu hiệu suất:**
- Sử dụng `bulk_create()` thay vì lưu từng dòng
- Batch size: 2000 dòng/lần để tối ưu RAM
- Sử dụng `transaction.atomic()` để đảm bảo tính toàn vẹn dữ liệu
- Nếu 1 dòng lỗi, chỉ bỏ qua dòng đó, không crash cả quá trình

---

## 📊 Sơ đồ quy trình xử lý

```
┌─────────────────┐
│  Upload File    │
│  (Excel/CSV)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Đọc File       │ ← Tự động detect encoding
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Chuẩn hóa cột  │ ← VN/EN → Format chuẩn
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Làm sạch tiền  │ ← 25k, 1tr5, 1.500.000 → số
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  RULE BASE COST │ ← Cost_Price = 70% × Unit_Price
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Validation     │ ← Lọc dữ liệu lỗi logic
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Tính toán      │ ← Revenue, Profit
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Lưu Database   │ ← Batch Insert 2000 dòng/lần
└─────────────────┘
```

---
🚀 Roadmap - Tính năng tương lai
📅 Đang phát triển

[ ] API History - Xem lại lịch sử các lần chạy forecasting
[ ] Export Results - Xuất kết quả dự báo ra Excel/PDF
💡 Ý tưởng
[ ] Anomaly Detection - Phát hiện bất thường trong dữ liệu bán hàng
[ ] Recommendation System - Gợi ý sản phẩm dựa trên lịch sử
[ ] Multi-file Analysis - So sánh dữ liệu giữa nhiều file
[ ] Real-time Dashboard - Dashboard cập nhật real-time


