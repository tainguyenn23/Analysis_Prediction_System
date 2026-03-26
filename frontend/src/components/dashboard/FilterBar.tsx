/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { analysisService } from '@/services/analysis.service';

export type FilterState = {
    category: string;
    region: string;
    start_date: string;
    end_date: string;
    search: string;
};

interface FilterBarProps {
    fileId: string;
    initialFilters?: FilterState;
    onApply: (filters: FilterState) => void;
    onClear: () => void;
    isLoading?: boolean;
}

export const FilterBar = ({ fileId, initialFilters, onApply, onClear, isLoading }: FilterBarProps) => {
    const [filters, setFilters] = useState<FilterState>(
        initialFilters || {
            category: '',
            region: '',
            start_date: '',
            end_date: '',
            search: '',
        }
    );
    

    // Load filter options
    const { data: options, isLoading: optionsLoading } = useQuery({
        queryKey: ['filters', fileId],
        queryFn: () => analysisService.getFilters(Number(fileId)),
        enabled: !!fileId,
    });

    const handleApply = () => {
        onApply(filters);
    };

    const handleClear = () => {
        setFilters({
            category: '',
            region: '',
            start_date: '',
            end_date: '',
            search: '',
        });
        onClear();
    };

    const disabled = isLoading || optionsLoading;

    return (
        <Card className="p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {/* Category Select */}
                <div>
                    <Label htmlFor="category">Danh mục</Label>
                    <Select
                        value={filters.category}
                        onValueChange={(value) => setFilters({ ...filters, category: value })}
                        disabled={disabled}
                    >
                        <SelectTrigger id="category">
                            <SelectValue placeholder="Tất cả danh mục" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="__all_">Tất cả danh mục</SelectItem>
                            {options?.categories?.map((cat: any) => (
                                <SelectItem key={cat} value={cat}>
                                    {cat}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Region Select */}
                <div>
                    <Label htmlFor="region">Khu vực</Label>
                    <Select
                        value={filters.region}
                        onValueChange={(value) => setFilters({ ...filters, region: value })}
                        disabled={disabled}
                    >
                        <SelectTrigger id="region">
                            <SelectValue placeholder="Tất cả khu vực" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="__all_">Tất cả khu vực</SelectItem>
                            {options?.regions?.map((reg: any) => (
                                <SelectItem key={reg} value={reg}>
                                    {reg}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Start Date */}
                <div>
                    <Label htmlFor="start_date">Từ ngày</Label>
                    <Input
                        id="start_date"
                        type="date"
                        value={filters.start_date}
                        onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                        disabled={disabled}
                    />
                </div>

                {/* End Date */}
                <div>
                    <Label htmlFor="end_date">Đến ngày</Label>
                    <Input
                        id="end_date"
                        type="date"
                        value={filters.end_date}
                        onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                        disabled={disabled}
                    />
                </div>
            </div>

            {/* Search */}
            <div className="mb-4">
                <Label htmlFor="search">Tìm kiếm</Label>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        id="search"
                        type="text"
                        placeholder="Tìm theo tên sản phẩm..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        disabled={disabled}
                        className="pl-10"
                    />
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
                <Button onClick={handleApply} disabled={disabled}>
                    Áp dụng
                </Button>
                <Button onClick={handleClear} variant="outline" disabled={disabled}>
                    Xóa lọc
                </Button>
            </div>
        </Card>
    );
};
