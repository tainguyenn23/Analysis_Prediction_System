import { Navigate } from 'react-router-dom';
import { storage } from '@/services/storage';

interface AuthGuardProps {
    children: React.ReactNode;
}

export const AuthGuard = ({ children }: AuthGuardProps) => {
    if (!storage.hasToken()) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
};
