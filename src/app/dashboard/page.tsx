'use client';

import { useState, useEffect, useCallback } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import SummaryCards from '@/components/dashboard/SummaryCards';
import AttendanceChart from '@/components/dashboard/AttendanceChart';
import ClassroomComparison from '@/components/dashboard/ClassroomComparison';
import LateStudents from '@/components/dashboard/LateStudents';
import Filters from '@/components/dashboard/Filters';

export interface DashboardData {
  summary: {
    total: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
  };
  todayAttendance: Array<Record<string, unknown>>;
  last7Days: Array<Record<string, unknown>>;
  monthlyData: Array<Record<string, unknown>>;
  classroomComparison: Array<Record<string, unknown>>;
  lateStudents: Array<Record<string, unknown>>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    classroomId: '',
    grade: '',
    status: '',
  });
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (filters.date) params.set('date', filters.date);
      if (filters.classroomId) params.set('classroomId', filters.classroomId);
      if (filters.grade) params.set('grade', filters.grade);
      if (filters.status) params.set('status', filters.status);

      const res = await fetch(`/api/dashboard?${params}`, {
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to fetch dashboard data');
      }

      setData(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchDashboard();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh, fetchDashboard]);

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
              <p className="mt-1 text-sm text-gray-500">
                ภาพรวมการเข้าแถวประจำวัน
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">Auto Refresh (30s)</span>
              </label>
              <button
                onClick={fetchDashboard}
                disabled={loading}
                className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? 'กำลังโหลด...' : 'Refresh'}
              </button>
            </div>
          </div>

          <Filters filters={filters} onFilterChange={(newFilters) => setFilters({ ...filters, ...newFilters })} />

          {error && (
            <div className="mt-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {loading && !data && (
            <div className="mt-6 flex items-center justify-center">
              <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-600"></div>
            </div>
          )}

          {data && (
            <>
              <SummaryCards summary={data.summary} />

              <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-lg bg-white p-6 shadow">
                  <h3 className="mb-4 text-lg font-semibold text-gray-900">
                    Attendance วันนี้
                  </h3>
                  <AttendanceChart
                    data={data.todayAttendance}
                    type="today"
                  />
                </div>

                <div className="rounded-lg bg-white p-6 shadow">
                  <h3 className="mb-4 text-lg font-semibold text-gray-900">
                    Attendance 7 วันล่าสุด
                  </h3>
                  <AttendanceChart
                    data={data.last7Days}
                    type="weekly"
                  />
                </div>

                <div className="rounded-lg bg-white p-6 shadow">
                  <h3 className="mb-4 text-lg font-semibold text-gray-900">
                    Attendance รายเดือน
                  </h3>
                  <AttendanceChart
                    data={data.monthlyData}
                    type="monthly"
                  />
                </div>

                <div className="rounded-lg bg-white p-6 shadow">
                  <h3 className="mb-4 text-lg font-semibold text-gray-900">
                    เปรียบเทียบแต่ละห้อง
                  </h3>
                  <ClassroomComparison data={data.classroomComparison as Array<{ id: string; name: string; grade: string; room: string; total: number; present: number; late: number; absent: number }>} />
                </div>
              </div>

              <div className="mt-8 rounded-lg bg-white p-6 shadow">
                <h3 className="mb-4 text-lg font-semibold text-gray-900">
                  นักเรียนที่มาสายบ่อย (30 วันล่าสุด)
                </h3>
                <LateStudents students={data.lateStudents as Array<{ id: string; studentCode: string; studentName: string; classroom: string; date: string; checkInTime: string | null; confidence: number | null }>} />
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
