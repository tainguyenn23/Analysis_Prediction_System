/**
 * Parse Django Decimal string to number
 * Handles both string ("6944836008.40") and number (123.45)
 */
export const parseDecimal = (value: string | number): number => {
    if (typeof value === 'number') return value;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? 0 : parsed;
};

export const formatCurrency = (value: string | number): string => {
    const num = parseDecimal(value);
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(num);
};

/**
 * Format as percentage
 * Example: 36.67 → "36,67%"
 */
export const formatPercentage = (value: number): string => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'percent',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value / 100);
};

/**
 * Format number with thousands separator
 * Example: 123456 → "123.456"
 */
export const formatNumber = (value: number): string => {
    return new Intl.NumberFormat('vi-VN').format(value);
};

/**
 * Format date range
 * Example: "2024-01-01" to "2024-12-31" → "01/01/2024 - 31/12/2024"
 */
export const formatDateRange = (start: string, end: string): string => {
    const startDate = new Date(start).toLocaleDateString('vi-VN');
    const endDate = new Date(end).toLocaleDateString('vi-VN');
    return `${startDate} - ${endDate}`;
};
