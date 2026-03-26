import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { forecastService } from '@/services/forecast.service';
import { formatCurrency, formatNumber, parseDecimal } from '@/lib/formatters';
import type { ForecastAlgorithm, ForecastHorizon, ForecastTarget, ForecastResult } from '@/types/forecast.types';

interface ForecastCardProps {
    fileId: number;
    title: string;
    target: ForecastTarget;
    selectedRegion: string;
    selectedCategory?: string;
    chartColor?: string;
}

export const ForecastCard = ({ fileId, title, target, selectedRegion, selectedCategory }: ForecastCardProps) => {
    const [algorithm, setAlgorithm] = useState<ForecastAlgorithm>('LINEAR_REGRESSION');
    const [horizon, setHorizon] = useState<ForecastHorizon>('30_days');
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<ForecastResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Collapsible states
    const [showHistory, setShowHistory] = useState(false);
    const [showAllHistory, setShowAllHistory] = useState(false);
    const [showMetrics, setShowMetrics] = useState(false);
    const [showFeatures, setShowFeatures] = useState(false);

    const { toast } = useToast();

    const formatValue = (value: number | string) => {
        const num = parseDecimal(value);
        if (target === 'revenue' || target === 'profit') {
            return formatCurrency(num);
        }
        return formatNumber(num);
    };

    const handleRun = async () => {
        setIsLoading(true);
        setError(null);

        try {
            // Build filters based on selectedRegion and selectedCategory
            const filters: Record<string, string> = {};

            if (selectedRegion && selectedRegion !== 'ALL') {
                filters.region = selectedRegion;
            }

            if (selectedCategory && selectedCategory !== 'ALL') {
                filters.category = selectedCategory;
            }

            const filtersToSend = Object.keys(filters).length > 0 ? filters : null;

            const forecastResult = await forecastService.runForecast({
                file_id: fileId,
                model_name: algorithm,
                target,
                horizon,
                filters: filtersToSend,
            });

            setResult(forecastResult);
            toast({
                title: 'Thành công',
                description: 'Dự báo đã được tạo thành công',
            });
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Không thể tạo dự báo';
            setError(errorMsg);
            toast({
                title: 'Lỗi',
                description: errorMsg,
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const historyData = result?.results_data?.history || [];
    const displayedHistory = showAllHistory ? historyData : historyData.slice(-10);
    const featureImportance = result?.feature_importance
        ? Object.entries(result.feature_importance).sort((a, b) => b[1] - a[1])
        : [];

    return (
        <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">{title}</h2>

            {/* Controls */}
            <div className="space-y-4 mb-6">
                <div>
                    <Label htmlFor={`algorithm-${target}`}>Thuật toán</Label>
                    <Select value={algorithm} onValueChange={(val) => setAlgorithm(val as ForecastAlgorithm)}>
                        <SelectTrigger id={`algorithm-${target}`}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="LINEAR_REGRESSION">Linear Regression</SelectItem>
                            <SelectItem value="RANDOM_FOREST">Random Forest</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div>
                    <Label htmlFor={`horizon-${target}`}>Khoảng dự báo</Label>
                    <Select value={horizon} onValueChange={(val) => setHorizon(val as ForecastHorizon)}>
                        <SelectTrigger id={`horizon-${target}`}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="7_days">7 ngày</SelectItem>
                            <SelectItem value="30_days">30 ngày</SelectItem>
                            <SelectItem value="90_days">90 ngày</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <Button onClick={handleRun} disabled={isLoading} className="w-full">
                    {isLoading ? 'Đang xử lý...' : 'Chạy dự báo'}
                </Button>
            </div>

            {/* Error State */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded mb-4">
                    {error}
                </div>
            )}

            {/* Loading State */}
            {isLoading && (
                <div className="space-y-3">
                    <Skeleton className="h-8 w-32" />
                    <Skeleton className="h-64 w-full" />
                </div>
            )}

            {/* Results */}
            {result && !isLoading && (
                <div className="space-y-6">
                    {/* Summary */}
                    {result.results_data.summary && (
                        <div className="bg-blue-50 border border-blue-200 p-4 rounded">
                            <h3 className="font-semibold text-gray-900 mb-2">Tóm tắt</h3>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                {result.results_data.summary.total_future_val !== undefined && (
                                    <div className="flex flex-col gap-1">
                                        <span className="text-gray-600">Tổng:</span>
                                        <span className="font-medium">{formatValue(result.results_data.summary.total_future_val)}</span>
                                    </div>
                                )}
                                {result.results_data.summary.avg_future_val !== undefined && (
                                    <div className="flex flex-col gap-1">
                                        <span className="text-gray-600">Trung bình:</span>
                                        <span className="font-medium">{formatValue(result.results_data.summary.avg_future_val)}</span>
                                    </div>
                                )}
                                {result.results_data.summary.min_future_val !== undefined && (
                                    <div className="flex flex-col gap-1">
                                        <span className="text-gray-600">Nhỏ nhất:</span>
                                        <span className="font-medium">{formatValue(result.results_data.summary.min_future_val)}</span>
                                    </div>
                                )}
                                {result.results_data.summary.max_future_val !== undefined && (
                                    <div className="flex flex-col gap-1">
                                        <span className="text-gray-600">Lớn nhất:</span>
                                        <span className="font-medium">{formatValue(result.results_data.summary.max_future_val)}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Insights */}
                    {result.results_data.insights && (
                        <div className="text-sm text-gray-600 space-y-1">
                            {result.results_data.insights.trend && (
                                <p><span className="font-medium">Xu hướng dữ liệu:</span> {(() => {
                                    const trend = result.results_data.insights.trend.toLowerCase();
                                    if (trend === 'decreasing') return 'Giảm';
                                    if (trend === 'increasing') return 'Tăng';
                                    if (trend === 'stable' || trend === 'flat' || trend === 'neutral') return 'Ổn định';
                                    return 'Không xác định';
                                })()}</p>
                            )}
                            {result.results_data.insights.data_points !== undefined && (
                                <p><span className="font-medium">Số mốc dữ liệu lịch sử:</span> {result.results_data.insights.data_points}{(() => {
                                    const freq = result.results_data.insights.freq_type?.toLowerCase();
                                    if (freq === 'weekly') return ' (tuần)';
                                    if (freq === 'daily') return ' (ngày)';
                                    if (freq === 'monthly') return ' (tháng)';
                                    return freq ? ' (mốc)' : '';
                                })()}</p>
                            )}
                            {result.results_data.insights.train_points !== undefined && (
                                <p><span className="font-medium">Số mốc dùng để huấn luyện:</span> {result.results_data.insights.train_points}{(() => {
                                    const freq = result.results_data.insights.freq_type?.toLowerCase();
                                    if (freq === 'weekly') return ' (tuần)';
                                    if (freq === 'daily') return ' (ngày)';
                                    if (freq === 'monthly') return ' (tháng)';
                                    return freq ? ' (mốc)' : '';
                                })()}</p>
                            )}
                            {result.results_data.insights.feature_count !== undefined && (
                                <p><span className="font-medium">Số yếu tố mô hình sử dụng:</span> {result.results_data.insights.feature_count}</p>
                            )}
                        </div>
                    )}

                    {/* Future Forecast Table */}
                    <div>
                        <h3 className="font-semibold text-gray-900 mb-2">Dự báo tương lai</h3>
                        <div className="overflow-x-auto max-h-96 overflow-y-auto border rounded">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Ngày</TableHead>
                                        <TableHead>Dự báo</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {result.results_data.future.map((item, idx) => (
                                        <TableRow key={idx}>
                                            <TableCell>{item.date}</TableCell>
                                            <TableCell>{formatValue(item.predicted)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                    {/* Backtest History (Collapsible) */}
                    {historyData.length > 0 && (
                        <div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowHistory(!showHistory)}
                                className="mb-2"
                            >
                                {showHistory ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
                                Xem lịch sử (Backtest)
                            </Button>

                            {showHistory && (
                                <div className="mt-2">
                                    <div className="overflow-x-auto max-h-96 overflow-y-auto border rounded">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Ngày</TableHead>
                                                    <TableHead>Thực tế</TableHead>
                                                    <TableHead>Dự đoán</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {displayedHistory.map((item, idx) => (
                                                    <TableRow key={idx}>
                                                        <TableCell>{item.date}</TableCell>
                                                        <TableCell>{formatValue(item.actual)}</TableCell>
                                                        <TableCell>{formatValue(item.predicted)}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                    {historyData.length > 10 && !showAllHistory && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowAllHistory(true)}
                                            className="mt-2"
                                        >
                                            Xem tất cả ({historyData.length} dòng)
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Model Metrics (Collapsible) */}
                    {result.metrics && (
                        <div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowMetrics(!showMetrics)}
                                className="mb-2"
                            >
                                {showMetrics ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
                                Đánh giá mô hình (nâng cao)
                            </Button>

                            {showMetrics && (
                                <div className="mt-2 bg-gray-50 p-4 rounded space-y-3 text-sm">
                                    {result.metrics.r2_score !== undefined && (
                                        <div>
                                            <p><span className="font-medium">R² (độ phù hợp mô hình):</span> {result.metrics.r2_score.toFixed(4)}</p>
                                            <p className="text-gray-600 ml-2">→ Giải thích ~{(result.metrics.r2_score * 100).toFixed(0)}% biến động dữ liệu</p>
                                        </div>
                                    )}
                                    {result.metrics.mae !== undefined && (
                                        <div>
                                            <p><span className="font-medium">MAE (sai số trung bình):</span> ~{(result.metrics.mae / 1000000).toFixed(2)} triệu</p>
                                            <p className="text-gray-600 ml-2">→ Sai lệch trung bình mỗi điểm dự đoán</p>
                                        </div>
                                    )}
                                    {result.metrics.rmse !== undefined && (
                                        <div>
                                            <p><span className="font-medium">RMSE (sai số căn bậc hai):</span> ~{(result.metrics.rmse / 1000000).toFixed(2)} triệu</p>
                                            <p className="text-gray-600 ml-2">→ Có một số thời điểm sai lệch lớn hơn</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Feature Importance (Collapsible) */}
                    {featureImportance.length > 0 && (
                        <div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowFeatures(!showFeatures)}
                                className="mb-2"
                            >
                                {showFeatures ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
                                Độ quan trọng đặc trưng (nâng cao)
                            </Button>

                            {showFeatures && (
                                <div className="mt-2 overflow-x-auto border rounded">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Đặc trưng</TableHead>
                                                <TableHead>Độ quan trọng</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {featureImportance.map(([feature, importance]) => (
                                                <TableRow key={feature}>
                                                    <TableCell>{feature}</TableCell>
                                                    <TableCell>{importance.toFixed(4)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </Card>
    );
};
