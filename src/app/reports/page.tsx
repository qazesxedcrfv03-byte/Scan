'use client';

import { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';

interface ReportData {
  type: string;
  data: Record<string, unknown>[];
}

export default function ReportsPage() {
  const [reportType, setReportType] = useState('daily');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [classroomId, setClassroomId] = useState('');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reportTypes = [
    { value: 'daily', label: 'รายงานประจำวัน' },
    { value: 'weekly', label: 'รายงานรายสัปดาห์' },
    { value: 'monthly', label: 'รายงานรายเดือน' },
    { value: 'classroom', label: 'รายงานแยกห้อง' },
    { value: 'late_students', label: 'นักเรียนสายบ่อย' },
    { value: 'absent_students', label: 'นักเรียนขาดบ่อย' },
  ];

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      params.set('type', reportType);
      params.set('startDate', startDate);
      params.set('endDate', endDate);
      if (classroomId) params.set('classroomId', classroomId);

      const res = await fetch(`/api/reports?${params}`, {
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to fetch report');
      }

      setReportData(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleExportCSV() {
    if (!reportData?.data?.length) {
      alert('ไม่มีข้อมูลสำหรับ export');
      return;
    }
    const { exportToCSV } = await import('@/lib/export');
    exportToCSV(reportData.data, `report-${reportType}-${Date.now()}`);
  }

  async function handleExportExcel() {
    if (!reportData?.data?.length) {
      alert('ไม่มีข้อมูลสำหรับ export');
      return;
    }
    const { exportToExcel } = await import('@/lib/export');
    await exportToExcel(reportData.data, `report-${reportType}-${Date.now()}`);
  }

  async function handleExportPDF() {
    if (!reportData?.data?.length) {
      alert('ไม่มีข้อมูลสำหรับ export');
      return;
    }
    const { exportToPDF } = await import('@/lib/export');
    const title = reportTypes.find((r) => r.value === reportType)?.label || 'Report';
    await exportToPDF(reportData.data, `report-${reportType}-${Date.now()}`, title);
  }

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
            <p className="mt-1 text-sm text-gray-500">
              รายงานการเข้าแถวต่างๆ
            </p>
          </div>

          <div className="rounded-lg bg-white p-4 shadow">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  ประเภทรายงาน
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                >
                  {reportTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  วันที่เริ่มต้น
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  วันที่สิ้นสุด
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  ห้องเรียน
                </label>
                <input
                  type="text"
                  value={classroomId}
                  onChange={(e) => setClassroomId(e.target.value)}
                  placeholder="ID ห้องเรียน"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={fetchReport}
                  disabled={loading}
                  className="w-full rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {loading ? 'กำลังโหลด...' : 'ดูรายงาน'}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {reportData && (
            <div className="mt-6 rounded-lg bg-white shadow">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {reportTypes.find((r) => r.value === reportType)?.label}
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleExportCSV}
                    className="rounded-md bg-green-600 px-3 py-1 text-sm text-white hover:bg-green-700"
                  >
                    Export CSV
                  </button>
                  <button
                    onClick={handleExportExcel}
                    className="rounded-md bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                  >
                    Export Excel
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                  >
                    Export PDF
                  </button>
                </div>
              </div>

              <div className="p-6">
                {reportData.data.length === 0 ? (
                  <div className="py-8 text-center text-gray-500">
                    ไม่มีข้อมูลในช่วงเวลาที่เลือก
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          {Object.keys(reportData.data[0]).map((key) => (
                            <th
                              key={key}
                              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                            >
                              {key}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 bg-white">
                        {reportData.data.map((row, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            {Object.values(row).map((value, cellIndex) => (
                              <td
                                key={cellIndex}
                                className="whitespace-nowrap px-6 py-4 text-sm text-gray-900"
                              >
                                {value !== null && value !== undefined ? String(value) : '-'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
