from django.conf import settings
from django.db import models

# ======================================================================
# 1. UploadedFile
# ======================================================================

class UploadedFile(models.Model):
    class StatusChoices(models.TextChoices):
        UPLOADED = 'UPLOADED', 'Đã tải lên'
        PROCESSING = 'PROCESSING', 'Đang xử lý'
        COMPLETED = 'COMPLETED', 'Hoàn thành'
        FAILED = 'FAILED', 'Thất bại'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="files"
    )
    file = models.FileField(upload_to='uploads/')

    original_name = models.CharField(max_length=255, null=True, blank=True)
    file_size = models.BigIntegerField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=StatusChoices.choices,
        default=StatusChoices.UPLOADED,
        db_index=True  # Thêm index vì ta sẽ lọc theo status
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.original_name or self.file.name} (by {self.user.username})"

    class Meta:
        ordering = ['-uploaded_at']
        indexes = [
            models.Index(fields=['user', '-uploaded_at']),
        ]



# ======================================================================
# 2. SalesRecord
# ======================================================================
class SalesRecord(models.Model):
    uploaded_file = models.ForeignKey(UploadedFile, on_delete=models.CASCADE, related_name="sales_records")

    order_date = models.DateField()
    product_name = models.CharField(max_length=255)
    category = models.CharField(max_length=100)
    region = models.CharField(max_length=50, null=True, blank=True)  # MỚI

    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=15, decimal_places=2)
    cost_price = models.DecimalField(max_digits=15, decimal_places=2, default=0)  # MỚI

    total_revenue = models.DecimalField(max_digits=15, decimal_places=2)
    total_profit = models.DecimalField(max_digits=15, decimal_places=2)  # MỚI

    promotion_percent = models.FloatField(default=0.0)

    class Meta:
        indexes = [
            models.Index(fields=['uploaded_file', 'order_date']),
        ]

