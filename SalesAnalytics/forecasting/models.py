
from django.db import models
from django.db.models import JSONField
from analysis.models import UploadedFile  # Import từ app analysis


class MLResult(models.Model):
    """
    Model duy nhất lưu kết quả cho cả:
    1. Forecasting (Linear, Random Forest)
    2. Clustering (K-Means)
    """
    # --- 1. Định nghĩa các loại thuật toán ---
    class MLType(models.TextChoices):
        FORECASTING = 'FORECASTING', 'Dự báo chuỗi thời gian'
        CLUSTERING = 'CLUSTERING', 'Phân cụm dữ liệu'

    class AlgorithmName(models.TextChoices):
        # Forecasting
        LINEAR_REGRESSION = 'LINEAR_REGRESSION', 'Linear Regression'
        RANDOM_FOREST = 'RANDOM_FOREST', 'Random Forest'
        # Clustering
        KMEANS = 'KMEANS', 'K-Means Clustering'

    # --- 2. Liên kết ---
    file = models.ForeignKey(UploadedFile, on_delete=models.CASCADE, related_name="ml_results")

    # --- 3. Cấu hình chạy (Input) ---
    ml_type = models.CharField(max_length=20, choices=MLType.choices)
    algorithm = models.CharField(max_length=50, choices=AlgorithmName.choices)
    target_column = models.CharField(max_length=50, default='revenue')  # revenue, quantity, profit

    # Lưu tham số lúc chạy (Horizon, số cụm K, v.v...)
    # VD: {"horizon": "30_days", "k_clusters": 3}
    parameters = JSONField(default=dict)

    # --- 4. Kết quả (Output) ---
    # Lưu toàn bộ dữ liệu để vẽ biểu đồ
    # Forecasting: { "future": [...], "history": [...] }
    # Clustering: { "clusters": [{"name": "Nhóm Vip", "value": 100}, ...] }
    results_data = JSONField(default=dict)

    # Lưu Feature Importance (quan trọng với Random Forest)
    # VD: {"Promotion": 0.4, "Region": 0.2}
    feature_importance = JSONField(default=dict, null=True, blank=True)

    # --- 5. Đánh giá (Metrics) ---
    # Forecasting: { "r2": 0.8, "mae": 1000 }
    # Clustering: { "silhouette_score": 0.65 }
    metrics = JSONField(default=dict)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['file', 'ml_type']),
        ]

    def __str__(self):
        return f"{self.algorithm} ({self.target_column}) - {self.file.original_name}"