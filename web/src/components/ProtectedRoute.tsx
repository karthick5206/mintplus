import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { customer, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return null;
  if (!customer) return <Navigate to="/signin" state={{ from: location }} replace />;
  return <>{children}</>;
}
