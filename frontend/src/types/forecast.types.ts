// Forecast Algorithm Types
export type ForecastAlgorithm = 'LINEAR_REGRESSION' | 'RANDOM_FOREST';

// Forecast Target Types
export type ForecastTarget = 'revenue' | 'quantity' | 'profit';

// Forecast Horizon Types
export type ForecastHorizon = '7_days' | '30_days' | '90_days';

// Forecast Request Payload
export interface ForecastRequest {
    file_id: number;
    model_name: ForecastAlgorithm;
    target: ForecastTarget;
    horizon: ForecastHorizon;
    filters?: { region?: string } | null;
}

// Results Data Structure
export interface ForecastResultsData {
    history?: Array<{
        date: string;
        actual: number | string;
        predicted: number | string;
    }>;
    future: Array<{
        date: string;
        predicted: number | string;
    }>;
    summary?: {
        total_future_val?: number | string;
        avg_future_val?: number | string;
        min_future_val?: number | string;
        max_future_val?: number | string;
    };
    insights?: {
        trend?: string;
        freq_type?: string;
        data_points?: number;
        train_points?: number;
        feature_count?: number;
    };
}

// Feature Importance
export interface FeatureImportance {
    [feature: string]: number;
}

// Metrics
export interface ForecastMetrics {
    r2_score?: number;
    mae?: number;
    rmse?: number;
    mse?: number;
    mape?: number;
    // Baseline metrics (less priority)
    baseline_mae?: number;
    baseline_rmse?: number;
}

// Forecast Result (MLResultSerializer)
export interface ForecastResult {
    id: number;
    file: number;
    ml_type: string;
    algorithm: string;
    target_column: string;
    parameters?: Record<string, any>;
    results_data: ForecastResultsData;
    feature_importance?: FeatureImportance;
    metrics?: ForecastMetrics;
    created_at: string;
}
