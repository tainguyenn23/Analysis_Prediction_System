import { useState } from 'react';
import { Download, FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { analysisService } from '@/services/analysis.service';
import { downloadBlob } from '@/lib/export';
import type { FilterState } from '@/components/dashboard/FilterBar';

interface ExportRecordsButtonProps {
    fileId: string;
    filters: FilterState;
    disabled?: boolean;
}

export const ExportRecordsButton = ({
    fileId,
    filters,
    disabled = false,
}: ExportRecordsButtonProps) => {
    const [isExporting, setIsExporting] = useState(false);
    const { toast } = useToast();

    const handleExport = async (format: 'csv' | 'xlsx') => {
        setIsExporting(true);

        try {
            // Build query params from current filters (NO pagination params)
            const params: Record<string, string> = {};

            // Add filters (normalize __all_ to empty string)
            if (filters.category && filters.category !== '__all_') {
                params.category = filters.category;
            }
            if (filters.region && filters.region !== '__all_') {
                params.region = filters.region;
            }
            if (filters.start_date) {
                params.start_date = filters.start_date;
            }
            if (filters.end_date) {
                params.end_date = filters.end_date;
            }
            if (filters.search) {
                params.search = filters.search;
            }

            // Call backend export API
            const result = await analysisService.exportRecords(
                Number(fileId),
                params,
                format
            );

            if (result) {
                // Backend export successful
                downloadBlob(result.blob, result.filename);
                toast({
                    title: 'Thành công',
                    description: `Đã tải xuống file ${result.filename}`,
                });
            } else {
                // Backend returned null (should not happen with new backend)
                toast({
                    title: 'Lỗi',
                    description: 'Không thể xuất dữ liệu. Vui lòng thử lại.',
                    variant: 'destructive',
                });
            }
        } catch (error) {
            console.error('Export error:', error);
            toast({
                title: 'Lỗi',
                description: 'Không thể xuất dữ liệu. Vui lòng thử lại.',
                variant: 'destructive',
            });
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    disabled={disabled || isExporting}
                    className="gap-2"
                >
                    {isExporting ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Đang xuất...
                        </>
                    ) : (
                        <>
                            <Download className="h-4 w-4" />
                            Xuất dữ liệu
                        </>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem
                    onClick={() => handleExport('csv')}
                    disabled={isExporting}
                    className="gap-2 cursor-pointer"
                >
                    <FileText className="h-4 w-4" />
                    Tải CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => handleExport('xlsx')}
                    disabled={isExporting}
                    className="gap-2 cursor-pointer"
                >
                    <FileSpreadsheet className="h-4 w-4" />
                    Tải Excel (.xlsx)
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
