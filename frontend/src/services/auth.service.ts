import api from './api';
import type { LoginRequest, RegisterRequest, TokenResponse } from '@/types/auth.types';

export const authService = {
    login: async (credentials: LoginRequest): Promise<TokenResponse> => {
        const response = await api.post<TokenResponse>('api/auth/token/', credentials);
        return response.data;
    },

    register: async (data: RegisterRequest): Promise<void> => {
        await api.post('/auth/register/', data);
    },
};
