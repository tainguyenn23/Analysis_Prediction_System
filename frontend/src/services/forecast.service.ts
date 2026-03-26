import api from './api';
import type { ForecastRequest, ForecastResult } from '@/types/forecast.types';

export const forecastService = {
    // Run forecast prediction
    runForecast: async (payload: ForecastRequest): Promise<ForecastResult> => {
        const response = await api.post<ForecastResult>('/api/forecasting/run/', payload);
        return response.data;
    },
};
