export interface UploadedFile {
  id: number;
  original_name: string;
  file_size: number;
  status: 'UPLOADED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  uploaded_at: string;
  records_count?: number;
}

export interface DashboardData {
  file_id: number;
  file_name: string;
  uploaded_at: string;
  total_records: number;
  total_revenue: string;
  total_profit: string;
  profit_margin: number;
  total_products: number;
  total_categories: number;
  total_regions: number;
  avg_order_value: string;
  date_range_start: string;
  date_range_end: string;
}

export interface ChartsData {
  revenue_over_time: Array<{
    date: string;
    revenue: string;
    profit: string;
  }>;
  top_products: Array<{
    product_name: string;
    total_revenue: string;
    total_quantity: number;
    total_profit: string;
  }>;
  category_breakdown: Array<{
    category: string;
    total_revenue: string;
    total_profit: string;
    percentage: number;
  }>;
  region_breakdown: Array<{
    region: string;
    total_revenue: string;
    total_profit: string;
    percentage: number;
  }>;
}

// Summary Data Response
export interface SummaryData {
  basic_statistics?: {
    total_records?: number;
    total_revenue?: string | number;
    total_profit?: string | number;
    total_quantity?: number;
    avg_unit_price?: string | number;
    avg_quantity?: number;
    min_order_revenue?: string | number;
    max_order_revenue?: string | number;
    profit_margin?: number;
  };
  highlights?: {
    best_selling_product?: {
      product_name?: string;
      total_qty?: number;
    };
    top_revenue_product?: {
      product_name?: string;
      sum_rev?: string | number;
    };
    top_profit_product?: {
      product_name?: string;
      sum_prof?: string | number;
    };
    top_region?: {
      region?: string;
      sum_rev?: string | number;
    };
  };
  dateRange?: {
    start: string;
    end: string;
  };
}

// Filter Options Response
export interface FilterOptions {
  products?: string[];
  categories?: string[];
  regions?: string[];
}

// Single Record Item
export interface RecordItem {
  id: number | string;
  date: string;
  product: string;
  category?: string;
  region?: string;
  quantity: number;
  revenue: string | number;
  profit?: string | number;
  unit_price?: string | number;
  cost_price?: string | number;
  promotion_percent?: number;
}

// Paginated Records Response
export interface PaginatedRecords {
  results: RecordItem[];
  count: number;
  next: string | null;
  previous: string | null;
}

// Chart Types
export interface ChartPoint {
  date: string;
  revenue: string | number;
  profit?: string | number;
}

export interface NamedValue {
  name: string;
  value: string | number;
  percentage?: number;
}

export interface ChartsResponse {
  revenueOverTime: ChartPoint[];
  topProducts: NamedValue[];
  categoryBreakdown: NamedValue[];
  regionBreakdown: NamedValue[];
}
