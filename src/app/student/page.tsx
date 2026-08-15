import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { Header } from '@/components/layout/Header';

export default function StudentDashboard() {
  return (
    <ProtectedRoute allowedRoles={[ROLES.STUDENT]}>
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900">Student Dashboard</h1>
            <p className="mt-2 text-gray-600">ยินดีต้อนรับเข้าสู่ระบบ Student</p>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="text-3xl">👤</div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          ข้อมูลส่วนตัว
                        </dt>
                        <dd className="text-lg font-medium text-gray-900">
                          ดูและแก้ไขข้อมูลส่วนตัว
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="text-3xl">📋</div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          ประวัติการเข้าแถว
                        </dt>
                        <dd className="text-lg font-medium text-gray-900">
                          ดูประวัติการเข้าแถวของตนเอง
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
