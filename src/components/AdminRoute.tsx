import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

export const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAdmin, isInitialized, isLoading } = useAuthStore();

  if (!isInitialized || isLoading) {
    return null;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
