# forecasting/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .services.forecasting_service import ForecastingService
from .serializers import MLResultSerializer


class RunForecastView(APIView):
    def post(self, request):
        try:
            file_id = request.data.get('file_id')
            if not file_id:
                return Response({"error": "file_id is required"}, status=status.HTTP_400_BAD_REQUEST)

            algorithm = request.data.get('model_name') or request.data.get('algorithm', 'RANDOM_FOREST')

            target = request.data.get('target', 'revenue')
            horizon = request.data.get('horizon', '30_days')

            filters = request.data.get('filters', None)

            # --- GỌI SERVICE ---
            service = ForecastingService(file_id)
            result_obj = service.run_forecast(
                algorithm=algorithm, 
                target=target, 
                horizon=horizon, 
                filters=filters
            )
            if isinstance(result_obj, dict) and "error" in result_obj:
                return Response(result_obj, status=status.HTTP_400_BAD_REQUEST)

            serializer = MLResultSerializer(result_obj)
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

