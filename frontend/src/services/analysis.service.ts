/* eslint-disable @typescript-eslint/no-explicit-any */
import api from './api';

// Types
export interface UploadedFile {
    id: number;
    original_name: string;
    file_size: number;
    status: 'UPLOADED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    uploaded_at: string;
    records_count?: number;
}

export interface ClusterItem {
    name: string;
    cluster: number;
    cluster_label: string;
    cluster_color: string;
    order_count: number;
    total_revenue: number;
    total_profit: number;
    total_quantity: number;
    avg_unit_price: number;
}

export interface ClusterSummary {
    cluster: number;
    count: number;
    label: string;
    description: string;
    color: string;
    statistics: {
        mean_revenue: number;
        mean_profit: number;
        mean_quantity: number;
        mean_order_count: number;
        mean_unit_price: number;
        total_revenue: number;
        total_profit: number;
        total_revenue_share: number;
    };
}

export interface ProductClusteringResponse {
    k: number;
    entity: string;
    features: string[];
    inertia: number;
    silhouette: number | null;
    clusters: ClusterSummary[];
    items: ClusterItem[];
}

export const analysisService = {
    // Upload file with progress tracking
    uploadFile: async (
        file: File,
        onProgress?: (percent: number) => void
    ): Promise<UploadedFile> => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await api.post<UploadedFile>('/api/analysis/upload/', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (onProgress && progressEvent.total) {
                    const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    onProgress(percent);
                }
            },
        });
        return response.data;
    },

    // Get all files
    getFiles: async (): Promise<UploadedFile[]> => {
        const response = await api.get<UploadedFile[]>('/api/analysis/files/');
        return response.data;
    },

    // Get file by ID
    getFileById: async (id: number): Promise<UploadedFile> => {
        const response = await api.get<UploadedFile>(`/api/analysis/files/${id}/`);
        return response.data;
    },

    // Delete file
    deleteFile: async (id: number): Promise<void> => {
        await api.delete(`/api/analysis/files/${id}/`);
    },

    // Get dashboard data (with optional filters)
    getDashboard: async (fileId: number, params?: Record<string, any>): Promise<any> => {
        const response = await api.get(`/api/analysis/dashboard/${fileId}/`, { params });
        return response.data;
    },

    // Get summary data (with optional filters)
    getSummary: async (fileId: number, params?: Record<string, any>): Promise<any> => {
        const response = await api.get(`/api/analysis/summary/${fileId}/`, { params });
        return response.data;
    },

    // Get charts data (with optional filters) //
    getCharts: async (fileId: number, params?: Record<string, any>): Promise<any> => {
        const response = await api.get(`/api/analysis/charts/${fileId}/`, { params });
        return response.data;
    },



    exportRecords: async (
        fileId: number,
        params: Record<string, any>,
        exportFormat: 'csv' | 'xlsx'
    ): Promise<{ blob: Blob; filename: string } | null> => {
        try {
            const response = await api.get(
                `/api/analysis/export-records/${fileId}/`,
                {
                    params: { ...params, exportFormat: exportFormat },
                    responseType: 'blob', // Bắt buộc để xử lý file binary
                }
            );

            const contentDisposition = response.headers['content-disposition'];
            let filename = `export_data_${fileId}.${exportFormat}`;

            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1].replace(/['"]/g, '');
                }
            }

            return {
                blob: response.data,
                filename: filename,
            };
        } catch (error: any) {
            console.error("Export error:", error);
            if (error.response?.status === 404) {
                return null;
            }
            throw error;
        }
    },

    // Get records with pagination/filters
    getRecords: async (fileId: number, params?: Record<string, any>): Promise<any> => {
        const response = await api.get(`/api/analysis/records/${fileId}/`, { params });
        return response.data;
    },

    // Get filter options
    getFilters: async (fileId: number): Promise<any> => {
        const response = await api.get(`/api/analysis/filters/${fileId}/`);
        return response.data;
    },

    // Get product clusters (K-means)
    getProductClusters: async (fileId: number, k: number): Promise<ProductClusteringResponse> => {
        const response = await api.get<ProductClusteringResponse>(
            `/api/analysis/clusters/${fileId}/`,
            { params: { k } }
        );
        return response.data;
    },

    // Export records (try backend first, fallback to frontend
};

