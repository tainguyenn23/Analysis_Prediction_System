from rest_framework import serializers

from .models import UploadedFile, SalesRecord


# ======================================================================
# 1. UploadedFile Serializer
# ======================================================================
class UploadedFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UploadedFile
        fields = [
            'id',
            'user',
            'file',
            'original_name',
            'file_size',
            'status',
            'uploaded_at'
        ]
        read_only_fields = [
            'id',
            'user',
            'original_name',
            'file_size',
            'status',
            'uploaded_at'
        ]


# ======================================================================
# 2. UploadedFile List Serializer (Cho danh sách file)
# ======================================================================
class UploadedFileListSerializer(serializers.ModelSerializer):
    """Serializer nhẹ hơn để hiển thị danh sách file"""
    records_count = serializers.SerializerMethodField()

    class Meta:
        model = UploadedFile
        fields = [
            'id',
            'original_name',
            'file_size',
            'status',
            'uploaded_at',
            'records_count',
        ]

    def get_records_count(self, obj):
        return obj.sales_records.count()


# ======================================================================
# 3. SalesRecord Serializer
# ======================================================================
class SalesRecordSerializer(serializers.ModelSerializer):
    date= serializers.DateField(source='order_date')
    product = serializers.CharField(source='product_name')
    revenue = serializers.DecimalField(source='total_revenue', max_digits=15, decimal_places=2)
    profit = serializers.DecimalField(source='total_profit', max_digits=15, decimal_places=2)
    class Meta:
        model = SalesRecord
        fields = [
            'id',
            'date',
            'product',
            'category',
            'region',
            'quantity',
            'unit_price',
            'cost_price',
            'revenue',
            'profit',
            'promotion_percent'
        ]


# ======================================================================
# 4. Dashboard Serializer (Tổng hợp thông tin dashboard)
# ======================================================================
class DashboardSerializer(serializers.Serializer):
    # Thông tin file
    file_id = serializers.IntegerField()
    file_name = serializers.CharField()
    uploaded_at = serializers.DateTimeField()
    
    # Tổng quan
    total_records = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_profit = serializers.DecimalField(max_digits=15, decimal_places=2)
    profit_margin = serializers.FloatField()
    
    # Thống kê bổ sung
    total_products = serializers.IntegerField()
    total_categories = serializers.IntegerField()
    total_regions = serializers.IntegerField()
    avg_order_value = serializers.DecimalField(max_digits=15, decimal_places=2)
    
    # Khoảng thời gian dữ liệu
    date_range_start = serializers.DateField()
    date_range_end = serializers.DateField()


# ======================================================================
# 6. Chart Data Serializers
# ======================================================================
class RevenueOverTimeSerializer(serializers.Serializer):
    """Dữ liệu biểu đồ doanh thu theo thời gian"""
    date = serializers.CharField()  # Có thể là ngày hoặc tháng
    revenue = serializers.DecimalField(max_digits=15, decimal_places=2)
    profit = serializers.DecimalField(max_digits=15, decimal_places=2)


class TopProductSerializer(serializers.Serializer):
    """Dữ liệu top sản phẩm"""
    product_name = serializers.CharField()
    total_revenue = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_quantity = serializers.IntegerField()
    total_profit = serializers.DecimalField(max_digits=15, decimal_places=2)


class CategoryRevenueSerializer(serializers.Serializer):
    """Dữ liệu doanh thu theo danh mục"""
    category = serializers.CharField()
    total_revenue = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_profit = serializers.DecimalField(max_digits=15, decimal_places=2)
    percentage = serializers.FloatField()


class RegionRevenueSerializer(serializers.Serializer):
    """Dữ liệu doanh thu theo vùng miền"""
    region = serializers.CharField()
    total_revenue = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_profit = serializers.DecimalField(max_digits=15, decimal_places=2)
    percentage = serializers.FloatField()


class ChartsDataSerializer(serializers.Serializer):
    """Tổng hợp tất cả dữ liệu biểu đồ"""
    revenue_over_time = RevenueOverTimeSerializer(many=True)
    top_products = TopProductSerializer(many=True)
    category_breakdown = CategoryRevenueSerializer(many=True)
    region_breakdown = RegionRevenueSerializer(many=True)

