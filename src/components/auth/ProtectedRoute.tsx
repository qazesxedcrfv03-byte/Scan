'use client';

import { ReactNode } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Role } from '@/types/auth';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: Role[];
  fallback?: ReactNode;
}

export function ProtectedRoute({ children, allowedRoles, fallback }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">กรุณาเข้าสู่ระบบ</p>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">ไม่มีสิทธิ์เข้าถึง</h1>
          <p className="mt-2 text-gray-600">คุณไม่มีสิทธิ์เข้าถึงหน้า này</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
