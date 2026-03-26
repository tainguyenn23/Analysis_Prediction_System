import * as XLSX from 'xlsx';
import type { RecordItem } from '@/types/analysis.types';
import type { FilterState } from '@/components/dashboard/FilterBar';

/**
 * Build query params from filter state for API calls
 */
export const buildQueryParams = (
    filters: FilterState,
    page: number,
    pageSize: number
): Record<string, string | number> => {
    const params: Record<string, string | number> = {
        page,
        page_size: pageSize,
    };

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

    return params;
};

/**
 * Download a blob with a given filename
 */
export const downloadBlob = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};

/**
 * Generate filename with timestamp
 */
export const generateFilename = (prefix: string, extension: string): string => {
    const now = new Date();
    const timestamp = now
        .toISOString()
        .replace(/[-:]/g, '')
        .replace('T', '_')
        .substring(0, 15); // YYYYMMDD_HHMMSS
    return `${prefix}_${timestamp}.${extension}`;
};

/**
 * Convert array to CSV with UTF-8 BOM
 */
export const exportToCSV = (data: RecordItem[], filename: string) => {
    if (!data || data.length === 0) {
        throw new Error('No data to export');
    }

    const headers = [
        'Ngày',
        'Sản phẩm',
        'Danh mục',
        'Khu vực',
        'Số lượng',
        'Đơn giá',
        'Doanh thu',
        'Lợi nhuận',
    ];

    // Map data to rows
    const rows = data.map((record) => [
        record.date,
        record.product,
        record.category || '-',
        record.region || '-',
        record.quantity.toString(),
        record.unit_price ? record.unit_price.toString() : '-',
        record.revenue.toString(),
        record.profit ? record.profit.toString() : '-',
    ]);

    // Convert to CSV string
    const csvContent = [
        headers.join(','),
        ...rows.map((row) =>
            row.map((cell) => {
                // Escape quotes and wrap in quotes if contains comma or quote
                const cellStr = String(cell);
                if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
                    return `"${cellStr.replace(/"/g, '""')}"`;
                }
                return cellStr;
            }).join(',')
        ),
    ].join('\n');

    // Add UTF-8 BOM for proper Vietnamese character rendering
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

    downloadBlob(blob, filename);
};

/**
 * Convert RecordItem array to Excel (.xlsx)
 */
export const exportToExcel = (data: RecordItem[], filename: string) => {
    if (!data || data.length === 0) {
        throw new Error('No data to export');
    }

    // Define column headers in Vietnamese
    const headers = [
        'Ngày',
        'Sản phẩm',
        'Danh mục',
        'Khu vực',
        'Số lượng',
        'Đơn giá',
        'Doanh thu',
        'Lợi nhuận',
    ];

    // Map data to rows
    const rows = data.map((record) => [
        record.date,
        record.product,
        record.category || '-',
        record.region || '-',
        record.quantity,
        record.unit_price || '-',
        record.revenue,
        record.profit || '-',
    ]);

    // Create workbook
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Bản ghi');

    // Set column widths
    const colWidths = [
        { wch: 12 }, // Ngày
        { wch: 30 }, // Sản phẩm
        { wch: 20 }, // Danh mục
        { wch: 15 }, // Khu vực
        { wch: 12 }, // Số lượng
        { wch: 15 }, // Đơn giá
        { wch: 15 }, // Doanh thu
        { wch: 15 }, // Lợi nhuận
    ];
    worksheet['!cols'] = colWidths;

    // Generate Excel file
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    downloadBlob(blob, filename);
};
