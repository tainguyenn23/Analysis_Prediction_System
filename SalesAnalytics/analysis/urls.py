from django.urls import path
from .views import (
    FileUploadView,
    FileListView,
    FileDetailView,
    DashboardView,
    SalesRecordListView,
    RecordsExportView,
    ChartsDataView,
    FilterOptionsView,
    SummaryStatisticsView,
    ProductClusteringView,
)



urlpatterns = [
    # GET: Xuất tất cả records ra CSV hoặc Excel
    path('export-records/<int:file_id>/', RecordsExportView.as_view(), name='export-records'),
    # ====== File Management ======
    # POST: Upload file mới | GET: Danh sách file
    path('upload/', FileUploadView.as_view(), name='upload'),
    
    # GET: Danh sách tất cả file của user (có search, ordering)
    path('files/', FileListView.as_view(), name='file-list'),
    
    # GET: Chi tiết file | DELETE: Xóa file
    path('files/<int:pk>/', FileDetailView.as_view(), name='file-detail'),

    # ====== Dashboard & Analytics ======
    # GET: Tổng quan dashboard cho 1 file
    path('dashboard/<int:file_id>/', DashboardView.as_view(), name='dashboard'),
    
    # GET: Thống kê nâng cao
    path('summary/<int:file_id>/', SummaryStatisticsView.as_view(), name='summary'),

    # ====== Sales Records ======

    # GET: Danh sách chi tiết bản ghi (có filter, pagination, search)
    path('records/<int:file_id>/', SalesRecordListView.as_view(), name='records'),


    # ====== Charts Data ======
    # GET: Dữ liệu cho tất cả biểu đồ
    path('charts/<int:file_id>/', ChartsDataView.as_view(), name='charts'),

    # ====== Filter Options ======
    # GET: Danh sách categories, regions, date range cho dropdown filter
    path('filters/<int:file_id>/', FilterOptionsView.as_view(), name='filters'),

    # ====== Clustering ======
    # GET: K-means clustering cho sản phẩm
    path('clusters/<int:file_id>/', ProductClusteringView.as_view(), name='clusters'),
]

