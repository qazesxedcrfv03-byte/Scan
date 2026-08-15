'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { ROLES } from '@/lib/constants';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push('/login');
    router.refresh();
  }

  if (!user) return null;

  return (
    <header className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-6">
            <Link href="/dashboard" className="text-xl font-bold text-gray-900">
              ระบบสแกนใบหน้าเช็กชื่อเข้าแถว
            </Link>
            <nav className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Dashboard
              </Link>
              {(user.role === ROLES.ADMIN || user.role === ROLES.TEACHER) && (
                <Link
                  href="/attendance"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Attendance
                </Link>
              )}
              {(user.role === ROLES.ADMIN || user.role === ROLES.TEACHER) && (
                <Link
                  href="/reports"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Reports
                </Link>
              )}
              {user.role === ROLES.ADMIN && (
                <Link
                  href="/settings"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Settings
                </Link>
              )}
              {user.role === ROLES.ADMIN && (
                <Link
                  href="/admin"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Admin
                </Link>
              )}
              {(user.role === ROLES.ADMIN || user.role === ROLES.TEACHER) && (
                <Link
                  href="/students"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  นักเรียน
                </Link>
              )}
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-700">
              {user.firstName} {user.lastName} ({user.role})
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
