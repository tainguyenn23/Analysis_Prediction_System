import { Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { LoginPage } from '@/pages/Auth/LoginPage';
import { RegisterPage } from '@/pages/Auth/RegisterPage';
import { DashboardHome } from '@/pages/Dashboard/DashboardHome';
import { DashboardDetail } from '@/pages/Dashboard/DashboardDetail';
import { RecordsPage } from '@/pages/Dashboard/RecordsPage';
import { ForecastPage } from '@/pages/Dashboard/ForecastPage';
import { RootRedirect } from '@/pages/RootRedirect';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { AppShell } from '@/components/layout/AppShell';

function App() {
    return (
        <>
            <Routes>
                {/* Public routes */}
                <Route path="/" element={<RootRedirect />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                {/* Protected routes with AppShell layout */}
                <Route
                    path="/dashboard"
                    element={
                        <AuthGuard>
                            <AppShell />
                        </AuthGuard>
                    }
                >
                    {/* Nested routes - rendered in AppShell's <Outlet /> */}
                    <Route index element={<DashboardHome />} />
                    <Route path=":fileId" element={<DashboardDetail />} />
                    <Route path=":fileId/records" element={<RecordsPage />} />
                    <Route path=":fileId/forecast" element={<ForecastPage />} />
                </Route>
            </Routes>
            <Toaster />
        </>
    );
}

export default App;
