import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ForecastCard } from '@/components/forecast/ForecastCard';
import { analysisService } from '@/services/analysis.service';

export const ForecastPage = () => {
    const { fileId } = useParams<{ fileId: string }>();
    const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
    const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

    // Fetch region list from backend
    const {
        data: filtersData,
        isLoading: isLoadingFilters,
        error: filtersError,
    } = useQuery({
        queryKey: ['filters', fileId],
        queryFn: () => analysisService.getFilters(Number(fileId)),
        enabled: !!fileId,
    });

    // Reset filters when fileId changes
    useEffect(() => {
        setSelectedRegion('ALL');
        setSelectedCategory('ALL');
    }, [fileId]);

    if (!fileId) {
        return (
            <div className="max-w-7xl">
                <Card className="p-8 text-center">
                    <p className="text-gray-600">Không tìm thấy file.</p>
                </Card>
            </div>
        );
    }

    // Extract regions and categories from filters data
    const regions: string[] = filtersData?.regions || [];
    const categories: string[] = filtersData?.categories || [];

    return (
        <div className="max-w-7xl">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Dự báo bán hàng</h1>
                <p className="text-gray-600 mt-2">
                    Dự báo xu hướng doanh thu, lợi nhuận và nhu cầu sản phẩm
                </p>
            </div>

            {/* Shared Filters */}
            <Card className="p-6 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Region Filter */}
                    <div>
                        <Label htmlFor="region-filter">Khu vực</Label>
                        <Select
                            value={selectedRegion}
                            onValueChange={setSelectedRegion}
                            disabled={isLoadingFilters}
                        >
                            <SelectTrigger id="region-filter">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Tất cả khu vực</SelectItem>
                                {regions.map((region) => (
                                    <SelectItem key={region} value={region}>
                                        {region}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Category Filter */}
                    <div>
                        <Label htmlFor="category-filter">Danh mục</Label>
                        <Select
                            value={selectedCategory}
                            onValueChange={setSelectedCategory}
                            disabled={isLoadingFilters}
                        >
                            <SelectTrigger id="category-filter">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Tất cả danh mục</SelectItem>
                                {categories.map((category) => (
                                    <SelectItem key={category} value={category}>
                                        {category}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                {filtersError && (
                    <p className="text-sm text-red-600 mt-2">
                        Không thể tải danh sách bộ lọc
                    </p>
                )}
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Revenue Forecast Card */}
                <ForecastCard
                    fileId={Number(fileId)}
                    title="Dự báo doanh thu"
                    target="revenue"
                    selectedRegion={selectedRegion}
                    selectedCategory={selectedCategory}
                    chartColor="#3b82f6"
                />

                {/* Profit Forecast Card - NEW */}
                <ForecastCard
                    fileId={Number(fileId)}
                    title="Dự báo lợi nhuận"
                    target="profit"
                    selectedRegion={selectedRegion}
                    selectedCategory={selectedCategory}
                    chartColor="#10b981"
                />

                {/* Quantity Forecast Card */}
                <ForecastCard
                    fileId={Number(fileId)}
                    title="Dự báo nhu cầu"
                    target="quantity"
                    selectedRegion={selectedRegion}
                    selectedCategory={selectedCategory}
                    chartColor="#f59e0b"
                />
            </div>
        </div>
    );
};
