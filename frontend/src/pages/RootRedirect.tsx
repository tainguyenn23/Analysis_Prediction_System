import { Navigate } from 'react-router-dom';
import { storage } from '@/services/storage';

export const RootRedirect = () => {
    return storage.hasToken() ? (
        <Navigate to="/dashboard" replace />
    ) : (
        <Navigate to="/login" replace />
    );
};
