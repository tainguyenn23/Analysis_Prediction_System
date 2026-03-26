import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '@/services/auth.service';
import { storage } from '@/services/storage';
import { useToast } from '@/hooks/use-toast';
import type { LoginRequest, RegisterRequest } from '@/types/auth.types';

export const useAuth = () => {
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { toast } = useToast();

    const isAuthenticated = storage.hasToken();

    const login = async (credentials: LoginRequest) => {
        setIsLoading(true);
        try {
            const response = await authService.login(credentials);
            storage.setToken(response.access);
            toast({
                title: 'Thành công',
                description: 'Đăng nhập vào thành công',
            });
            navigate('/dashboard');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            toast({
                title: 'Đăng nhập thất bại',
                description: error.response?.data?.detail || 'Email hoặc mật khẩu không đúng',
                variant: 'destructive',
            });
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const register = async (data: RegisterRequest) => {
        setIsLoading(true);
        try {
            await authService.register(data);
            toast({
                title: 'Thành công',
                description: 'Đăng ký thành công, vui lòng đăng nhập',
            });
            navigate('/login');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            const errorMsg = error.response?.data?.username?.[0] ||
                error.response?.data?.email?.[0] ||
                'Đăng ký thất bại, vui lòng thử lại';
            toast({
                title: 'Đăng ký thất bại',
                description: errorMsg,
                variant: 'destructive',
            });
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        storage.clearToken();
        toast({
            title: 'Đã đăng xuất',
            description: 'Bạn đã đăng xuất khỏi hệ thống',
        });
        navigate('/login');
    };

    return {
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
    };
};
