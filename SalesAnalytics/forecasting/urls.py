from django.urls import path
from .views import RunForecastView

urlpatterns = [
    path('run/', RunForecastView.as_view(), name='run-forecast'),
]












