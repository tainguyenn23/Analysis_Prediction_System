import api from './api';
import type { User, UserUpdateRequest } from '@/types/auth.types';

const BASE = '/api/auth/users';

export const userService = {
    /**
     * Lấy danh sách tất cả người dùng.
     * Chỉ Admin mới có quyền gọi endpoint này.
     */
    getUsers: async (): Promise<User[]> => {
        const response = await api.get<User[]>(`${BASE}/`);
        return response.data;
    },

    /**
     * Lấy thông tin chi tiết của một người dùng theo id.
     * User chỉ có thể xem chính mình; Admin xem được tất cả.
     */
    getUser: async (id: number): Promise<User> => {
        const response = await api.get<User>(`${BASE}/${id}/`);
        return response.data;
    },

    /**
     * Cập nhật thông tin (email, first_name, last_name) của người dùng.
     * Gửi partial payload — chỉ cần gửi field muốn thay đổi.
     */
    updateUser: async (id: number, data: UserUpdateRequest): Promise<User> => {
        const response = await api.put<User>(`${BASE}/${id}/`, data);
        return response.data;
    },
};
