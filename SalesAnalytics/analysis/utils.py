import pandas as pd
from django.db import transaction
from datetime import datetime
from .models import SalesRecord
import re


# ======================================================================
# 1. CÁC HÀM LÀM SẠCH DỮ LIỆU (HELPER FUNCTIONS)
# ======================================================================

def clean_currency_column(series):
    """
    Xử lý tiền tệ thông minh:
    - Hỗ trợ 'k', 'tr', 'm'.
    - Tự động nhận diện format Việt Nam (1.000.000) hay US (1,000,000).
    """
    def convert(val):
        s = str(val).lower().strip()
        if s in ['nan', 'none', '', 'false', 'null', '-']:
            return 0.0

        # Xử lý triệu (m/tr): "1m5", "1.5tr" -> 1.500.000
        if 'm' in s or 'tr' in s:
            s = s.replace('tr', 'm').replace(',', '.')
            s = re.sub(r'[^\d.m]', '', s)
            parts = s.split('m')
            try:
                main = float(parts[0]) if parts[0] else 0
                dec = float('0.' + parts[1]) if len(parts) > 1 and parts[1] else 0
                return (main + dec) * 1_000_000
            except ValueError:
                return 0.0

        # Xử lý nghìn (k): "25k" -> 25.000
        if 'k' in s:
            s = s.replace('k', '').replace(',', '.')
            clean_s = re.sub(r'[^\d.]', '', s)
            try:
                return float(clean_s) * 1_000 if clean_s else 0.0
            except ValueError:
                return 0.0

        # ---------------- FIX  ----------------
        # Case VN rất hay gặp: "25.000" nghĩa là 25 nghìn, không phải 25.0
        # chỉ có 1 dấu '.' và không có ',' và phần sau '.' đúng 3 chữ số
        if s.count('.') == 1 and s.count(',') == 0:
            left, right = s.split('.')
            if right.isdigit() and len(right) == 3 and left.replace('-', '').isdigit():
                s = left + right  # bỏ dấu chấm thousand separator
        # -------------------------------------------------

        # Logic nhận diện dấu chấm/phẩy
        dot_count = s.count('.')
        comma_count = s.count(',')

        if dot_count > 1:  # VN format: 1.500.000
            s = s.replace('.', '').replace(',', '.')
        elif comma_count > 1:  # US format: 1,500,000
            s = s.replace(',', '')
        elif dot_count == 1 and comma_count == 1:
            if s.rfind('.') > s.rfind(','):  # US: 1,500.00
                s = s.replace(',', '')
            else:  # VN: 1.500,00
                s = s.replace('.', '').replace(',', '.')
        elif comma_count == 1:
            # An toàn nhất: coi dấu phẩy là dấu thập phân (25000,5 -> 25000.5)
            s = s.replace(',', '.')

        # Xóa hết ký tự lạ, chỉ để lại số và dấu chấm
        clean_s = re.sub(r'[^\d.]', '', s)
        try:
            return float(clean_s) if clean_s else 0.0
        except ValueError:
            return 0.0

    return series.apply(convert)



def clean_promotion_column(series):
    def convert(val):
        s = str(val).lower().strip()
        if s in ['nan', 'none', '', '0', 'false', 'no', 'null']:
            return 0.0

        s = s.replace('%', '').replace(' ', '').replace(',', '.')
        try:
            num = float(s)
            # Nếu nhập 20 (nghĩa là 20%) -> chia 100
            if num > 1.0: return min(num / 100.0, 1.0)
            return max(0.0, min(num, 1.0))
        except ValueError:
            return 0.0

    return series.apply(convert)


def normalize_columns(df):
    df.columns = df.columns.str.strip().str.lower()

    column_mapping = {
        'Order_Date': ['date', 'ngày', 'ngày đặt', 'thời gian', 'order date', 'ngay_dat_hang', 'order_date',
                       'transaction_date'],
        'Product_Name': ['product', 'tên sản phẩm', 'tên hàng', 'item', 'product name', 'ten_sp', 'san_pham',
                         'product_name'],
        'Category': ['loại', 'danh mục', 'category', 'nhóm hàng', 'phan_loai', 'type'],
        'Region': ['vùng', 'miền', 'tỉnh thành', 'region', 'location', 'khu vực', 'city'],
        'Quantity': ['số lượng', 'sl', 'qty', 'quantity', 'so_luong', 'amount'],
        'Unit_Price': ['giá', 'đơn giá', 'giá bán', 'price', 'unit price', 'unit_price', 'don_gia', 'revenue'],
        'Cost_Price': ['giá vốn', 'giá nhập', 'cost', 'cost price', 'gia_von', 'cost_price', 'buying_price', 'Cost_Price'],
        'Promotion': ['khuyến mãi', 'giảm giá', 'discount', 'promotion', '%', 'km']
    }

    for standard_col, aliases in column_mapping.items():
        for alias in aliases:
            if alias in df.columns:
                df.rename(columns={alias: standard_col}, inplace=True)
                break
    return df


def validate_dataframe(df):
    """Kiểm tra logic lần cuối sau khi đã Clean & Impute"""
    initial_rows = len(df)

    for col in ['Quantity', 'Unit_Price', 'Cost_Price']:
        df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)

    # Lọc dữ liệu logic:
    # Cost_Price > 0: Lúc này đã impute rồi, nếu vẫn = 0 thì là lỗi -> xóa
    df = df[
        (df['Quantity'] > 0) &
        (df['Unit_Price'] > 0) &
        (df['Cost_Price'] > 0)
        ]

    # dayfirst=True: Xử lý ngày 02/10/2023 là ngày 2 tháng 10
    df['Order_Date'] = pd.to_datetime(df['Order_Date'], errors='coerce', dayfirst=True)
    df = df.dropna(subset=['Order_Date'])

    # Lọc ngày tương lai
    df = df[df['Order_Date'] <= pd.Timestamp(datetime.now().date())]

    # Chuẩn hóa Text
    if 'Region' in df.columns:
        df['Region'] = df['Region'].fillna('Unknown').astype(str).str.title().str.strip()
    if 'Category' in df.columns:
        df['Category'] = df['Category'].fillna('Chưa phân loại').astype(str).str.title().str.strip()

    return df, initial_rows - len(df)


# ======================================================================
# 2. HÀM XỬ LÝ CHÍNH (MAIN PROCESS)
# ======================================================================
def process_data_file(uploaded_file_instance):
    file_path = uploaded_file_instance.file.path
    original_name = uploaded_file_instance.original_name
    df = None

    with transaction.atomic():
        try:
            if original_name.lower().endswith(('.csv', '.txt')):
                try:
                    df = pd.read_csv(file_path, encoding='utf-8')
                except UnicodeDecodeError:
                    df = pd.read_csv(file_path, encoding='windows-1252')
            elif original_name.lower().endswith(('.xlsx', '.xls')):
                df = pd.read_excel(file_path)
            else:
                raise ValueError("Định dạng file không hỗ trợ")

            # --- BƯỚC 2: CHUẨN HÓA CỘT ---
            df = normalize_columns(df)

            # Check cột bắt buộc
            required = ['Order_Date', 'Product_Name', 'Quantity', 'Unit_Price', 'Cost_Price']
            if not all(col in df.columns for col in required):
                raise ValueError(f"Thiếu cột bắt buộc. Cần có tối thiểu: {', '.join(required)}")

            # --- BƯỚC 3: LÀM SẠCH DỮ LIỆU THÔ ---
            print(f"--- Bắt đầu xử lý {len(df)} dòng ---")

            if 'Unit_Price' in df.columns: df['Unit_Price'] = clean_currency_column(df['Unit_Price'])

            if 'Cost_Price' in df.columns:
                df['Cost_Price'] = clean_currency_column(df['Cost_Price'])
            else:
                df['Cost_Price'] = 0.0  # Tạo cột mới nếu thiếu

            if 'Promotion' in df.columns:
                df['Promotion'] = clean_promotion_column(df['Promotion'])
            else:
                df['Promotion'] = 0.0

            if 'Region' not in df.columns: df['Region'] = 'Unknown'
            if 'Category' not in df.columns: df['Category'] = 'Chưa phân loại'

            # --- BƯỚC 4: RULE BASE COST (ƯỚC TÍNH GIÁ VỐN) ---
            # Logic: Nếu Giá vốn <= 0 và Giá bán > 0 -> Gán Giá vốn = 70% Giá bán
            # Mục đích: Giữ lại dòng dữ liệu doanh thu mà không làm hỏng biểu đồ lợi nhuận
            mask_fix = (df['Cost_Price'] <= 0) & (df['Unit_Price'] > 0)
            count_fix = mask_fix.sum()

            if count_fix > 0:
                ESTIMATED_RATIO = 0.7  # Giả định giá vốn chiếm 70%
                df.loc[mask_fix, 'Cost_Price'] = df.loc[mask_fix, 'Unit_Price'] * ESTIMATED_RATIO
                print(f"--> [Smart Fix] Đã tự động ước tính giá vốn cho {count_fix} dòng (Cost = 70% Price).")

            # --- BƯỚC 5: VALIDATION & FILTERING ---
            df, dropped_count = validate_dataframe(df)
            print(f"--> [Validation] Đã lọc bỏ {dropped_count} dòng lỗi logic (ngày sai, giá âm...).")

            if len(df) == 0:
                raise ValueError("File không còn dữ liệu hợp lệ sau khi lọc.")

            # --- BƯỚC 6: XÓA DỮ LIỆU CŨ & LƯU MỚI (BATCH INSERT) ---
            uploaded_file_instance.sales_records.all().delete()

            BATCH_SIZE = 2000  # Lưu mỗi lần 2000 dòng để không tràn RAM
            sales_records_batch = []

            for index, row in df.iterrows():
                try:
                    # [AN TOÀN] Ép kiểu int(float) xử lý được cả chuỗi "5.0"
                    qty = int(float(row['Quantity']))
                    u_price = float(row['Unit_Price'])
                    c_price = float(row['Cost_Price'])
                    promo = float(row['Promotion'])

                    # Xử lý 'nan' string cho các cột text
                    product_name = str(row['Product_Name']).strip()
                    if product_name.lower() in ['nan', 'none', '', 'null']:
                        product_name = 'Sản phẩm không tên'

                    category = str(row['Category']).strip()
                    if category.lower() in ['nan', 'none', '', 'null', 'n/a']:
                        category = 'Chưa phân loại'

                    region = str(row['Region']).strip()
                    if region.lower() in ['nan', 'none', '', 'null']:
                        region = 'Unknown'

                    # Tính toán Revenue & Profit
                    actual_price = u_price * (1 - promo)
                    revenue = actual_price * qty
                    profit = (actual_price - c_price) * qty

                    sales_records_batch.append(SalesRecord(
                        uploaded_file=uploaded_file_instance,
                        order_date=row['Order_Date'].date(),
                        product_name=product_name[:255],
                        category=category[:100],
                        region=region[:50],
                        quantity=qty,
                        unit_price=u_price,
                        cost_price=c_price,
                        total_revenue=revenue,
                        total_profit=profit,
                        promotion_percent=promo
                    ))

                    # Khi đầy batch -> Ghi vào DB -> Giải phóng bộ nhớ
                    if len(sales_records_batch) >= BATCH_SIZE:
                        SalesRecord.objects.bulk_create(sales_records_batch)
                        sales_records_batch = []

                except Exception as e:
                    print(f"Bỏ qua dòng lỗi index {index}: {e}")
                    continue

            # Ghi nốt những dòng còn lại
            if sales_records_batch:
                SalesRecord.objects.bulk_create(sales_records_batch)

            # --- BƯỚC 7: HOÀN TẤT ---
            print(f"=== THÀNH CÔNG: Đã lưu {len(df)} dòng vào database. ===")
            uploaded_file_instance.status = 'COMPLETED'
            uploaded_file_instance.save()
            return True

        except Exception as e:
            print(f"FATAL ERROR tại file {original_name}: {e}")
            uploaded_file_instance.status = 'FAILED'
            uploaded_file_instance.save()
            return False