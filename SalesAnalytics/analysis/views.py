from django.db.models import Sum, Avg, Count, Min, Max
from django.db.models.functions import TruncMonth, TruncDate
from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.pagination import PageNumberPagination

import pandas as pd
from io import BytesIO
from datetime import datetime
from django.http import HttpResponse

from .models import UploadedFile, SalesRecord
from .serializers import (
    UploadedFileSerializer,
    UploadedFileListSerializer,
    SalesRecordSerializer,
    DashboardSerializer,
    ChartsDataSerializer,
)
from .utils import process_data_file

# ======================================================================
# Pagination Classes
# ======================================================================
class StandardResultsSetPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


# ======================================================================
# 1. File Upload View (Đã có - giữ nguyên)
# ======================================================================
class FileUploadView(generics.CreateAPIView):
    queryset = UploadedFile.objects.all()
    serializer_class = UploadedFileSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    def get_queryset(self):
        return UploadedFile.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        file_obj = self.request.data.get('file')

        uploaded_file_instance = serializer.save(
            user=self.request.user,
            original_name=file_obj.name if file_obj else None,
            file_size=file_obj.size if file_obj else None,
            status=UploadedFile.StatusChoices.PROCESSING,
        )

        # (Sơ chế, Làm sạch, Lưu vào SalesRecord)
        success = process_data_file(uploaded_file_instance)

        if not success:
            uploaded_file_instance.delete()
            raise Exception("Lỗi xử lý dữ liệu. Vui lòng kiểm tra lại")

        return uploaded_file_instance

    def post(self, request, *args, **kwargs):
        try:
            return super().post(request, *args, **kwargs)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ======================================================================
# 2. File List View (Danh sách file của user)
# ======================================================================
class FileListView(generics.ListAPIView):
    """API lấy danh sách tất cả file đã upload của user"""
    serializer_class = UploadedFileListSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['original_name']
    ordering_fields = ['uploaded_at', 'file_size', 'status']
    ordering = ['-uploaded_at']

    def get_queryset(self):
        return UploadedFile.objects.filter(user=self.request.user)


# ======================================================================
# 3. File Detail View (Chi tiết 1 file)
# ======================================================================
class FileDetailView(generics.RetrieveDestroyAPIView):
    """API lấy chi tiết hoặc xóa 1 file"""
    serializer_class = UploadedFileListSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return UploadedFile.objects.filter(user=self.request.user)


# ======================================================================
# 4. Dashboard View (Tổng quan cho 1 file)
# ======================================================================
class DashboardView(APIView):
    """
    API Dashboard - Trả về tổng quan thống kê cho 1 file
    GET /api/analysis/dashboard/{file_id}/
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, file_id):
        # Sử dụng helper để lấy records đã được lọc
        records, uploaded_file = build_records_queryset(request, file_id)
        
        if records is None:
            return Response(
                {"error": "File không tồn tại hoặc chưa xử lý xong"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if not records.exists():
            return Response(
                {"error": "File không có dữ liệu (hoặc không có dữ liệu phù hợp với bộ lọc)"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Tính toán các chỉ số - đổi tên biến để tránh conflict với tên field
        aggregates = records.aggregate(
            sum_revenue=Sum('total_revenue'),
            sum_profit=Sum('total_profit'),
            count_records=Count('id'),
            count_products=Count('product_name', distinct=True),
            count_categories=Count('category', distinct=True),
            count_regions=Count('region', distinct=True),
            date_start=Min('order_date'),
            date_end=Max('order_date'),
        )

        total_revenue = aggregates['sum_revenue'] or 0
        total_profit = aggregates['sum_profit'] or 0
        total_records = aggregates['count_records'] or 0

        # Tính avg_order_value riêng để tránh conflict
        avg_order_value = float(total_revenue) / total_records if total_records > 0 else 0

        # Tính profit margin
        profit_margin = 0
        if total_revenue > 0:
            profit_margin = round((float(total_profit) / float(total_revenue)) * 100, 2)

        dashboard_data = {
            'file_id': uploaded_file.id,
            'file_name': uploaded_file.original_name,
            'uploaded_at': uploaded_file.uploaded_at,
            'total_records': total_records,
            'total_revenue': total_revenue,
            'total_profit': total_profit,
            'profit_margin': profit_margin,
            'total_products': aggregates['count_products'],
            'total_categories': aggregates['count_categories'],
            'total_regions': aggregates['count_regions'],
            'avg_order_value': round(avg_order_value, 2),
            'date_range_start': aggregates['date_start'],
            'date_range_end': aggregates['date_end'],
        }

        serializer = DashboardSerializer(dashboard_data)
        return Response(serializer.data)


# ======================================================================
# Helper: Build Filtered Queryset (Shared by List and Export)
# ======================================================================
def build_records_queryset(request, file_id):
    from django.db.models import Q
    try:
        uploaded_file = UploadedFile.objects.get(
            id=file_id,
            user=request.user
        )
    except UploadedFile.DoesNotExist:
        return None, None
    queryset = SalesRecord.objects.filter(uploaded_file=uploaded_file)
    # Filter by category
    category = request.query_params.get('category')
    if category:
        queryset = queryset.filter(category__icontains=category)
    
    # Filter by region
    region = request.query_params.get('region')
    if region:
        queryset = queryset.filter(region__icontains=region)
    
    # Filter by date range
    start_date = request.query_params.get('start_date')
    end_date = request.query_params.get('end_date')
    if start_date:
        queryset = queryset.filter(order_date__gte=start_date)
    if end_date:
        queryset = queryset.filter(order_date__lte=end_date)
    
    # Search across product_name, category, region
    search = request.query_params.get('search')
    if search:
        queryset = queryset.filter(
            Q(product_name__icontains=search) |
            Q(category__icontains=search) |
            Q(region__icontains=search)
        )
    
    # Apply ordering (default: newest first)
    ordering = request.query_params.get('ordering', '-order_date')
    queryset = queryset.order_by(ordering)
    
    return queryset, uploaded_file


# ======================================================================
# 5. Sales Records View (Danh sách chi tiết bản ghi)
# ======================================================================
class SalesRecordListView(generics.ListAPIView):
    """
    API lấy danh sách SalesRecord của 1 file với filter & pagination
    GET /api/analysis/records/{file_id}/
    
    Query params:
    - page: Trang hiện tại
    - page_size: Số bản ghi/trang (max 100)
    - search: Tìm theo tên sản phẩm
    - category: Lọc theo danh mục
    - region: Lọc theo vùng miền
    - ordering: Sắp xếp (order_date, total_revenue, total_profit, quantity)
    - start_date, end_date: Lọc theo khoảng ngày
    """
    serializer_class = SalesRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = StandardResultsSetPagination
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['product_name', 'category', 'region']
    ordering_fields = ['order_date', 'total_revenue', 'total_profit', 'quantity', 'product_name']
    ordering = ['-order_date']

    def get_queryset(self):
        file_id = self.kwargs.get('file_id')
        queryset, _ = build_records_queryset(self.request, file_id)
        
        if queryset is None:
            return SalesRecord.objects.none()
        
        return queryset


# ======================================================================
# 5a. Records Export View (Xuất dữ liệu ra CSV/Excel)
# ======================================================================
class RecordsExportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, file_id):
        queryset, uploaded_file = build_records_queryset(request, file_id)

        if queryset is None:
            return Response({"error": "File không tồn tại hoặc bạn không có quyền"}, status=404)

        export_format = request.query_params.get('format', 'csv').lower()

        # 2. Xử lý dữ liệu với Pandas
        records = queryset.values(
            'order_date', 'product_name', 'category', 'region',
            'quantity', 'unit_price', 'cost_price', 'promotion_percent',
            'total_revenue', 'total_profit'
        )
        df = pd.DataFrame(list(records))

        # Đổi tên cột sang tiếng Việt
        column_map = {
            'order_date': 'Ngày', 'product_name': 'Sản phẩm', 'category': 'Danh mục',
            'region': 'Khu vực', 'quantity': 'Số lượng', 'unit_price': 'Đơn giá',
            'cost_price': 'Giá vốn', 'promotion_percent': 'Khuyến mãi (%)',
            'total_revenue': 'Doanh thu', 'total_profit': 'Lợi nhuận'
        }
        df = df.rename(columns=column_map) if not df.empty else pd.DataFrame(columns=column_map.values())

        # 3. Tạo file response
        buffer = BytesIO()
        if export_format == 'csv':
            df.to_csv(buffer, index=False, encoding='utf-8-sig')
            content_type = 'text/csv'
        else:
            df.to_excel(buffer, index=False, engine='openpyxl')
            content_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

        buffer.seek(0)
        filename = f"records_{file_id}_{datetime.now().strftime('%Y%m%d')}.{export_format}"
        response = HttpResponse(buffer.getvalue(), content_type=content_type)
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response



# ======================================================================
# 6. Charts Data View (Dữ liệu cho biểu đồ)
# ======================================================================
class ChartsDataView(APIView):
    """
    API trả về dữ liệu cho tất cả biểu đồ
    GET /api/analysis/charts/{file_id}/
    
    Query params:
    - group_by: 'day' hoặc 'month' (mặc định: 'month')
    - top_n: Số lượng top sản phẩm (mặc định: 10)
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, file_id):
        # Sử dụng helper để lấy records đã được lọc
        records, uploaded_file = build_records_queryset(request, file_id)
        
        if records is None:
            return Response(
                {"error": "File không tồn tại hoặc chưa xử lý xong"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if not records.exists():
            return Response(
                {"error": "File không có dữ liệu (hoặc không có dữ liệu phù hợp với bộ lọc)"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Lấy params
        group_by = request.query_params.get('group_by', 'month')
        top_n = int(request.query_params.get('top_n', 10))

        # 1. Doanh thu theo thời gian
        revenue_over_time = self._get_revenue_over_time(records, group_by)

        # 2. Top sản phẩm
        top_products = self._get_top_products(records, top_n)

        # 3. Doanh thu theo danh mục
        category_breakdown = self._get_category_breakdown(records)

        # 4. Doanh thu theo vùng miền
        region_breakdown = self._get_region_breakdown(records)

        charts_data = {
            'revenue_over_time': revenue_over_time,
            'top_products': top_products,
            'category_breakdown': category_breakdown,
            'region_breakdown': region_breakdown,
        }

        serializer = ChartsDataSerializer(charts_data)
        return Response(serializer.data)

    def _get_revenue_over_time(self, records, group_by):
        """Tính doanh thu theo ngày hoặc tháng"""
        if group_by == 'day':
            truncate_func = TruncDate('order_date')
            date_format = '%Y-%m-%d'
        else:
            truncate_func = TruncMonth('order_date')
            date_format = '%Y-%m'

        data = records.annotate(
            period=truncate_func
        ).values('period').annotate(
            revenue=Sum('total_revenue'),
            profit=Sum('total_profit')
        ).order_by('period')

        return [
            {
                'date': item['period'].strftime(date_format) if item['period'] else 'N/A',
                'revenue': item['revenue'] or 0,
                'profit': item['profit'] or 0,
            }
            for item in data
        ]

    def _get_top_products(self, records, top_n):
        """Lấy top N sản phẩm theo doanh thu"""
        data = records.values('product_name').annotate(
            total_revenue=Sum('total_revenue'),
            total_quantity=Sum('quantity'),
            total_profit=Sum('total_profit')
        ).order_by('-total_revenue')[:top_n]

        return list(data)

    def _get_category_breakdown(self, records):
        """Phân tích doanh thu theo danh mục"""
        total_revenue = records.aggregate(total=Sum('total_revenue'))['total'] or 1

        data = records.values('category').annotate(
            total_revenue=Sum('total_revenue'),
            total_profit=Sum('total_profit')
        ).order_by('-total_revenue')

        return [
            {
                'category': item['category'] or 'Không xác định',
                'total_revenue': item['total_revenue'] or 0,
                'total_profit': item['total_profit'] or 0,
                'percentage': round((float(item['total_revenue'] or 0) / float(total_revenue)) * 100, 2)
            }
            for item in data
        ]

    def _get_region_breakdown(self, records):
        """Phân tích doanh thu theo vùng miền"""
        total_revenue = records.aggregate(total=Sum('total_revenue'))['total'] or 1

        data = records.values('region').annotate(
            total_revenue=Sum('total_revenue'),
            total_profit=Sum('total_profit')
        ).order_by('-total_revenue')

        return [
            {
                'region': item['region'] or 'Không xác định',
                'total_revenue': item['total_revenue'] or 0,
                'total_profit': item['total_profit'] or 0,
                'percentage': round((float(item['total_revenue'] or 0) / float(total_revenue)) * 100, 2)
            }
            for item in data
        ]


# ======================================================================
# 7. Filter Options View (Lấy danh sách filter)
# ======================================================================
class FilterOptionsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request, file_id):
        try:
            uploaded_file = UploadedFile.objects.get(
                id=file_id,
                user=request.user
            )
        except UploadedFile.DoesNotExist:
            return Response(
                {"error": "File không tồn tại"},
                status=status.HTTP_404_NOT_FOUND
            )

        records = SalesRecord.objects.filter(uploaded_file=uploaded_file)

        categories = list(records.values_list('category', flat=True).distinct().order_by('category'))
        regions = list(records.values_list('region', flat=True).distinct().order_by('region'))

        date_range = records.aggregate(
            min_date=Min('order_date'),
            max_date=Max('order_date')
        )

        return Response({
            'categories': categories,
            'regions': regions,
            'date_range': {
                'min': date_range['min_date'],
                'max': date_range['max_date']
            }
        })


# ======================================================================
# 8. Summary Statistics View (Thống kê nâng cao)
# ======================================================================
class SummaryStatisticsView(APIView):
    """
    API thống kê nâng cao
    GET /api/analysis/summary/{file_id}/
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, file_id):
        # Sử dụng helper để lấy records đã được lọc
        records, uploaded_file = build_records_queryset(request, file_id)
        
        if records is None:
            return Response(
                {"error": "File không tồn tại hoặc chưa xử lý xong"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if not records.exists():
            return Response(
                {"error": "File không có dữ liệu (hoặc không có dữ liệu phù hợp với bộ lọc)"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Thống kê tổng quan - đổi tên biến để tránh conflict với tên field
        basic_stats = records.aggregate(
            count_records=Count('id'),
            sum_revenue=Sum('total_revenue'),
            sum_profit=Sum('total_profit'),
            sum_quantity=Sum('quantity'),
            avg_unit_price=Avg('unit_price'),
            avg_quantity=Avg('quantity'),
            min_order_revenue=Min('total_revenue'),
            max_order_revenue=Max('total_revenue'),
        )

        # Sản phẩm bán chạy nhất
        best_seller = records.values('product_name').annotate(
            total_qty=Sum('quantity')
        ).order_by('-total_qty').first()

        # Sản phẩm có doanh thu cao nhất
        top_revenue_product = records.values('product_name').annotate(
            sum_rev=Sum('total_revenue')
        ).order_by('-sum_rev').first()

        # Sản phẩm có lợi nhuận cao nhất
        top_profit_product = records.values('product_name').annotate(
            sum_prof=Sum('total_profit')
        ).order_by('-sum_prof').first()

        # Vùng có doanh số cao nhất
        top_region = records.values('region').annotate(
            sum_rev=Sum('total_revenue')
        ).order_by('-sum_rev').first()

        # Tính profit margin
        total_revenue = basic_stats['sum_revenue'] or 0
        total_profit = basic_stats['sum_profit'] or 0
        profit_margin = 0
        if total_revenue > 0:
            profit_margin = round((float(total_profit) / float(total_revenue)) * 100, 2)

        return Response({
            'basic_statistics': {
                'total_records': basic_stats['count_records'],
                'total_revenue': total_revenue,
                'total_profit': total_profit,
                'total_quantity': basic_stats['sum_quantity'],
                'avg_unit_price': basic_stats['avg_unit_price'],
                'avg_quantity': basic_stats['avg_quantity'],
                'min_order_revenue': basic_stats['min_order_revenue'],
                'max_order_revenue': basic_stats['max_order_revenue'],
                'profit_margin': profit_margin,
            },
            'highlights': {
                'best_selling_product': best_seller,
                'top_revenue_product': top_revenue_product,
                'top_profit_product': top_profit_product,
                'top_region': top_region,
            }
        })


# ======================================================================
# 9. Product Clustering View (K-means)
# ======================================================================
class ProductClusteringView(APIView):
    """
    API phân cụm sản phẩm bằng K-means
    GET /api/analysis/clusters/{file_id}/?k=4
    
    Query params:
    - k: Số cụm (cluster) muốn tạo (3-8, mặc định: 4)
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, file_id):
        try:
            uploaded_file = UploadedFile.objects.get(
                id=file_id,
                user=request.user,
                status=UploadedFile.StatusChoices.COMPLETED
            )
        except UploadedFile.DoesNotExist:
            return Response(
                {"error": "File không tồn tại hoặc chưa xử lý xong"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Lấy tham số k từ query params
        try:
            k = int(request.query_params.get('k', 4))
            if k < 2 or k > 8:
                return Response(
                    {"error": "Số cụm (k) phải trong khoảng từ 2 đến 8"},
                    status=status.HTTP_400_BAD_REQUEST
                )
        except ValueError:
            return Response(
                {"error": "Tham số k phải là số nguyên"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Lấy và tổng hợp dữ liệu theo sản phẩm
        records = SalesRecord.objects.filter(uploaded_file=uploaded_file)
        
        if not records.exists():
            return Response(
                {"error": "File không có dữ liệu"},
                status=status.HTTP_404_NOT_FOUND
            )

        # Aggregate theo product_name
        product_data = records.values('product_name').annotate(
            order_count=Count('id'),
            total_revenue=Sum('total_revenue'),
            total_profit=Sum('total_profit'),
            total_quantity=Sum('quantity'),
            avg_unit_price=Avg('unit_price')
        ).order_by('-total_revenue')

        # Chuyển đổi QuerySet thành list
        products = list(product_data)
        num_products = len(products)

        # Kiểm tra số lượng sản phẩm
        if num_products < k:
            return Response(
                {"error": f"Không đủ sản phẩm để phân thành {k} cụm. Chỉ có {num_products} sản phẩm."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Import scikit-learn
        from sklearn.preprocessing import StandardScaler
        from sklearn.cluster import KMeans
        from sklearn.metrics import silhouette_score
        import numpy as np

        # Chuẩn bị feature matrix (5 features bắt buộc)
        features = []
        for p in products:
            features.append([
                float(p['total_revenue'] or 0),
                float(p['order_count'] or 0),
                float(p['total_profit'] or 0),
                float(p['total_quantity'] or 0),
                float(p['avg_unit_price'] or 0),
            ])
        
        X = np.array(features)

        # Chuẩn hóa dữ liệu
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)

        # Thực hiện K-means
        kmeans = KMeans(n_clusters=k, random_state=42, n_init="auto")
        labels = kmeans.fit_predict(X_scaled)

        # Tính inertia
        inertia = float(kmeans.inertia_)

        # Tính silhouette score (nếu hợp lệ)
        silhouette = None
        if num_products >= 2 and k >= 2:
            try:
                silhouette = float(silhouette_score(X_scaled, labels))
            except:
                silhouette = None

        # Gắn cluster cho từng sản phẩm
        for i, product in enumerate(products):
            product['cluster'] = int(labels[i])

        # ============================================================
        # INTELLIGENT CLUSTER LABELING
        # ============================================================
        
        cluster_stats = {}
        for cluster_id in range(k):
            cluster_products = [p for p in products if p['cluster'] == cluster_id]
            
            if len(cluster_products) > 0:
                cluster_stats[cluster_id] = {
                    'count': len(cluster_products),
                    'mean_revenue': sum(p['total_revenue'] for p in cluster_products) / len(cluster_products),
                    'mean_profit': sum(p['total_profit'] for p in cluster_products) / len(cluster_products),
                    'mean_quantity': sum(p['total_quantity'] for p in cluster_products) / len(cluster_products),
                    'mean_order_count': sum(p['order_count'] for p in cluster_products) / len(cluster_products),
                    'mean_unit_price': sum(p['avg_unit_price'] for p in cluster_products) / len(cluster_products),
                    'total_revenue': sum(p['total_revenue'] for p in cluster_products),
                    'total_profit': sum(p['total_profit'] for p in cluster_products),
                }
        
        total_revenue = sum(stats['total_revenue'] for stats in cluster_stats.values())
        
        revenue_ranks = {c: idx for idx, c in enumerate(
            sorted(cluster_stats.keys(), 
                   key=lambda c: cluster_stats[c]['mean_revenue'], 
                   reverse=True)
        )}
        
        profit_ranks = {c: idx for idx, c in enumerate(
            sorted(cluster_stats.keys(), 
                   key=lambda c: cluster_stats[c]['mean_profit'], 
                   reverse=True)
        )}
        
        price_ranks = {c: idx for idx, c in enumerate(
            sorted(cluster_stats.keys(), 
                   key=lambda c: cluster_stats[c]['mean_unit_price'], 
                   reverse=True)
        )}
        
        volume_ranks = {c: idx for idx, c in enumerate(
            sorted(cluster_stats.keys(), 
                   key=lambda c: cluster_stats[c]['mean_order_count'], 
                   reverse=True)
        )}
        
        cluster_labels = {}
        assigned = set()
        
        for cluster_id in cluster_stats.keys():
            if revenue_ranks[cluster_id] == 0 and profit_ranks[cluster_id] == 0:
                cluster_labels[cluster_id] = {
                    'label': 'Sản phẩm Ngôi sao',
                    'color': 'yellow',
                    'description': 'Nhóm sản phẩm chiến lược, đóng góp doanh thu và lợi nhuận cao nhất'
                }
                assigned.add(cluster_id)
        
        for cluster_id in cluster_stats.keys():
            if cluster_id not in assigned and price_ranks[cluster_id] == 0:
                cluster_labels[cluster_id] = {
                    'label': 'Phân khúc Cao cấp',
                    'color': 'purple',
                    'description': 'Sản phẩm cao cấp với giá bán trung bình cao nhất'
                }
                assigned.add(cluster_id)
        
        # Rule 3: High Volume (top volume/orders, not labeled)
        for cluster_id in cluster_stats.keys():
            if cluster_id not in assigned and volume_ranks[cluster_id] == 0:
                cluster_labels[cluster_id] = {
                    'label': 'Hàng bán chạy',
                    'color': 'blue',
                    'description': 'Sản phẩm có số lượng đơn hàng hoặc khối lượng bán ra cao'
                }
                assigned.add(cluster_id)
        
        # Rule 4: Underperforming (bottom revenue AND profit)
        for cluster_id in cluster_stats.keys():
            if (cluster_id not in assigned and 
                revenue_ranks[cluster_id] == k-1 and 
                profit_ranks[cluster_id] == k-1):
                cluster_labels[cluster_id] = {
                    'label': 'Nhóm Cần thúc đẩy',
                    'color': 'orange',
                    'description': 'Nhóm cần cải thiện chiến lược bán hàng hoặc marketing'
                }
                assigned.add(cluster_id)
        
        # Rule 5: Standard (remaining clusters)
        for cluster_id in cluster_stats.keys():
            if cluster_id not in assigned:
                cluster_labels[cluster_id] = {
                    'label': 'Nhóm Phổ thông',
                    'color': 'green',
                    'description': 'Nhóm sản phẩm ổn định với các chỉ số trung bình'
                }
        
        clusters_summary = []
        for cluster_id in sorted(cluster_stats.keys()):
            stats = cluster_stats[cluster_id]
            label_info = cluster_labels[cluster_id]
            
            clusters_summary.append({
                "cluster": cluster_id,
                "count": stats['count'],
                "label": label_info['label'],
                "description": label_info['description'],
                "color": label_info['color'],
                "statistics": {
                    "mean_revenue": round(stats['mean_revenue'], 2),
                    "mean_profit": round(stats['mean_profit'], 2),
                    "mean_quantity": round(stats['mean_quantity'], 2),
                    "mean_order_count": round(stats['mean_order_count'], 2),
                    "mean_unit_price": round(stats['mean_unit_price'], 2),
                    "total_revenue": round(stats['total_revenue'], 2),
                    "total_profit": round(stats['total_profit'], 2),
                    "total_revenue_share": round(stats['total_revenue'] / total_revenue if total_revenue > 0 else 0, 4)
                }
            })

        # Danh sách features
        feature_names = [
            "total_revenue",
            "order_count",
            "total_profit",
            "total_quantity",
            "avg_unit_price"
        ]

        # Format kết quả (sắp xếp theo total_revenue DESC)
        items = []
        for p in products:
            label_info = cluster_labels[p['cluster']]
            items.append({
                "name": p['product_name'],
                "cluster": p['cluster'],
                "cluster_label": label_info['label'],
                "cluster_color": label_info['color'],
                "order_count": p['order_count'],
                "total_revenue": float(p['total_revenue'] or 0),
                "total_profit": float(p['total_profit'] or 0),
                "total_quantity": p['total_quantity'],
                "avg_unit_price": float(p['avg_unit_price'] or 0),
            })

        return Response({
            "k": k,
            "entity": "product",
            "features": feature_names,
            "inertia": inertia,
            "silhouette": silhouette,
            "clusters": clusters_summary,
            "items": items
        })