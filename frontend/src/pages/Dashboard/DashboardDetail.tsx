/* eslint-disable @typescript-eslint/no-unused-vars */
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
    DollarSign,
    TrendingUp,
    Package,
    Grid3x3,
    MapPin,
    ShoppingCart,
    FileText,
    Calendar,
} from 'lucide-react';
import { analysisService } from '@/services/analysis.service';
import { DashboardFilters, type FilterParams } from '@/components/dashboard/DashboardFilters';
import { KPICard } from '@/components/dashboard/KPICard';
import { ChartPanel } from '@/components/dashboard/ChartPanel';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    formatCurrency,
    formatPercentage,
    formatNumber,
    formatDateRange,
} from '@/lib/formatters';

export const DashboardDetail = () => {
    const { fileId } = useParams<{ fileId: string }>();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const filters: FilterParams = {
        category: searchParams.get('category') || undefined,
        region: searchParams.get('region') || undefined,
        start_date: searchParams.get('start_date') || undefined,
        end_date: searchParams.get('end_date') || undefined,
        search: searchParams.get('search') || undefined,
    };

    // Remove undefined values for cleaner API calls
    const filterParams = Object.fromEntries(
        Object.entries(filters).filter(([_, value]) => value !== undefined)
    );

    // Fetch dashboard KPI data (with filters)
    const {
        data: dashboard,
        isLoading: isDashboardLoading,
        error: dashboardError,
        refetch: refetchDashboard,
    } = useQuery({
        queryKey: ['dashboard', fileId, filterParams],
        queryFn: () => analysisService.getDashboard(Number(fileId), filterParams),
        enabled: !!fileId,
        placeholderData: (previousData) => previousData,
    });

    // Fetch summary data (with filters)
    const {
        data: summary,
        isLoading: isSummaryLoading,
        error: summaryError,
        refetch: refetchSummary,
    } = useQuery({
        queryKey: ['summary', fileId, filterParams],
        queryFn: () => analysisService.getSummary(Number(fileId), filterParams),
        enabled: !!fileId,
        placeholderData: (previousData) => previousData,
    });

    

    

    const isLoading = isDashboardLoading || isSummaryLoading;
    const hasError = dashboardError || summaryError;

    if (isLoading) {
        return (
            <div className="max-w-7xl">
                <div className="mb-8">
                    <Skeleton className="h-10 w-64 mb-2" />
                    <Skeleton className="h-6 w-96" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {[...Array(8)].map((_, i) => (
                        <Skeleton key={i} className="h-40" />
                    ))}
                </div>
            </div>
        );
    }

    if (hasError) {
        return (
            <div className="max-w-7xl">
                <Card className="p-8 text-center">
                    <p className="text-red-600 font-medium mb-4">
                        Không thể tải dữ liệu. Vui lòng thử lại.
                    </p>
                    <Button
                        onClick={() => {
                            refetchDashboard();
                            refetchSummary();
                        }}
                    >
                        Thử lại
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="max-w-7xl">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                    {dashboard?.file_name || 'Chi tiết phân tích'}
                </h1>
                <p className="text-gray-600 mt-2">
                    Tổng quan dữ liệu bán hàng và các chỉ số quan trọng
                </p>
            </div>

            {/* Filter Component */}
            {fileId && (
                <div className="mb-8">
                    <DashboardFilters fileId={fileId} />
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <KPICard
                    title="Tổng doanh thu"
                    value={formatCurrency(dashboard?.total_revenue || 0)}
                    icon={<DollarSign className="h-6 w-6 text-primary" />}
                />

                <KPICard
                    title="Tổng lợi nhuận"
                    value={formatCurrency(dashboard?.total_profit || 0)}
                    icon={<TrendingUp className="h-6 w-6 text-green-600" />}
                />

                <KPICard
                    title="Biên lợi nhuận"
                    value={formatPercentage(dashboard?.profit_margin || 0)}
                    icon={<TrendingUp className="h-6 w-6 text-blue-600" />}
                />

                <KPICard
                    title="Số bản ghi"
                    value={formatNumber(dashboard?.total_records || 0)}
                    icon={<FileText className="h-6 w-6 text-purple-600" />}
                />

                <KPICard
                    title="Sản phẩm"
                    value={formatNumber(dashboard?.total_products || 0)}
                    icon={<Package className="h-6 w-6 text-orange-600" />}
                    subtitle="Sản phẩm khác nhau"
                />

                <KPICard
                    title="Danh mục"
                    value={formatNumber(dashboard?.total_categories || 0)}
                    icon={<Grid3x3 className="h-6 w-6 text-indigo-600" />}
                    subtitle="Danh mục sản phẩm"
                />

                <KPICard
                    title="Vùng miền"
                    value={formatNumber(dashboard?.total_regions || 0)}
                    icon={<MapPin className="h-6 w-6 text-red-600" />}
                    subtitle="Khu vực bán hàng"
                />

                <KPICard
                    title="Giá trị trung bình/đơn"
                    value={formatCurrency(dashboard?.avg_order_value || 0)}
                    icon={<ShoppingCart className="h-6 w-6 text-teal-600" />}
                    subtitle="AOV"
                />
            </div>

            {/* Charts Section */}
            {fileId && (
                <div className="mb-8">
                    <ChartPanel fileId={fileId} filters={filterParams} />
                </div>
            )}

            {/* Date Range */}
            {dashboard?.date_range_start && dashboard?.date_range_end && (
                <Card className="p-6 mb-8">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-gray-600" />
                        <div>
                            <p className="text-sm font-medium text-gray-600">Khoảng thời gian</p>
                            <p className="text-lg font-semibold text-gray-900">
                                {formatDateRange(dashboard.date_range_start, dashboard.date_range_end)}
                            </p>
                        </div>
                    </div>
                </Card>
            )}

            {/* Summary Section */}
            {summary && (
                <Card className="p-6 mb-8">
                    <h2 className="text-xl font-semibold text-gray-900 mb-6">
                        Thống kê chi tiết
                    </h2>

                    {/* Basic Statistics */}
                    {summary.basic_statistics && (
                        <div className="mb-8">
                            <h3 className="text-lg font-medium text-gray-800 mb-4">
                                Thống kê cơ bản
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Tổng bản ghi</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.total_records
                                            ? formatNumber(summary.basic_statistics.total_records)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Tổng doanh thu</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.total_revenue
                                            ? formatCurrency(summary.basic_statistics.total_revenue)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Tổng lợi nhuận</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.total_profit
                                            ? formatCurrency(summary.basic_statistics.total_profit)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Tổng số lượng</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.total_quantity
                                            ? formatNumber(summary.basic_statistics.total_quantity)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Đơn giá trung bình</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.avg_unit_price
                                            ? formatCurrency(summary.basic_statistics.avg_unit_price)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Số sản phẩm trung bình / đơn</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.avg_quantity
                                            ? Math.round(summary.basic_statistics.avg_quantity)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Doanh thu đơn nhỏ nhất</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.min_order_revenue
                                            ? formatCurrency(summary.basic_statistics.min_order_revenue)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Doanh thu đơn lớn nhất</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.max_order_revenue
                                            ? formatCurrency(summary.basic_statistics.max_order_revenue)
                                            : '—'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center py-2 border-b">
                                    <span className="text-sm text-gray-600">Biên lợi nhuận</span>
                                    <span className="font-semibold text-gray-900">
                                        {summary.basic_statistics.profit_margin
                                            ? formatPercentage(summary.basic_statistics.profit_margin)
                                            : '—'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Highlights */}
                    {summary.highlights && (
                        <div>
                            <h3 className="text-lg font-medium text-gray-800 mb-4">
                                Điểm nổi bật
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Best Selling Product */}
                                {summary.highlights.best_selling_product && (
                                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                                        <p className="text-xs font-medium text-blue-600 uppercase mb-1">
                                            Bán chạy nhất
                                        </p>
                                        <p className="font-semibold text-gray-900">
                                            {summary.highlights.best_selling_product.product_name || '—'}
                                        </p>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {summary.highlights.best_selling_product.total_qty
                                                ? `${formatNumber(summary.highlights.best_selling_product.total_qty)} sản phẩm`
                                                : '—'}
                                        </p>
                                    </div>
                                )}

                                {/* Top Revenue Product */}
                                {summary.highlights.top_revenue_product && (
                                    <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                                        <p className="text-xs font-medium text-green-600 uppercase mb-1">
                                            Doanh thu cao nhất
                                        </p>
                                        <p className="font-semibold text-gray-900">
                                            {summary.highlights.top_revenue_product.product_name || '—'}
                                        </p>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {summary.highlights.top_revenue_product.sum_rev
                                                ? formatCurrency(summary.highlights.top_revenue_product.sum_rev)
                                                : '—'}
                                        </p>
                                    </div>
                                )}

                                {/* Top Profit Product */}
                                {summary.highlights.top_profit_product && (
                                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-100">
                                        <p className="text-xs font-medium text-purple-600 uppercase mb-1">
                                            Lợi nhuận cao nhất
                                        </p>
                                        <p className="font-semibold text-gray-900">
                                            {summary.highlights.top_profit_product.product_name || '—'}
                                        </p>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {summary.highlights.top_profit_product.sum_prof
                                                ? formatCurrency(summary.highlights.top_profit_product.sum_prof)
                                                : '—'}
                                        </p>
                                    </div>
                                )}

                                {/* Top Region */}
                                {summary.highlights.top_region && (
                                    <div className="p-4 bg-orange-50 rounded-lg border border-orange-100">
                                        <p className="text-xs font-medium text-orange-600 uppercase mb-1">
                                            Khu vực doanh thu cao nhất
                                        </p>
                                        <p className="font-semibold text-gray-900">
                                            {summary.highlights.top_region.region || '—'}
                                        </p>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {summary.highlights.top_region.sum_rev
                                                ? formatCurrency(summary.highlights.top_region.sum_rev)
                                                : '—'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </Card>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
                <Button
                    size="lg"
                    onClick={() => navigate(`/dashboard/${fileId}/records`)}
                >
                    Xem bản ghi
                </Button>

                <Button
                    size="lg"
                    variant="outline"
                    onClick={() => navigate(`/dashboard/${fileId}/forecast`)}
                >
                    Xem dự báo
                </Button>
            </div>
        </div>
    );
};
