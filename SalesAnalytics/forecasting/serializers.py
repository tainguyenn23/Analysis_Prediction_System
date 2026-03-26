# forecasting/serializers.py
from rest_framework import serializers
from .models import MLResult

class MLResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = MLResult
        fields = [
            'id',
            'file',
            'ml_type',
            'algorithm',
            'target_column',
            'parameters',
            'results_data',
            'feature_importance',
            'metrics',
            'created_at'
        ]