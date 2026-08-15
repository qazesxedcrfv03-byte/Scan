'use client';

import { useState, useEffect, useCallback } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';

interface Attendance {
  id: string;
  date: string;
  checkInTime: string | null;
  status: string;
  confidence: number | null;
  method: string;
  note: string | null;
  student: {
    id: string;
    studentCode: string;
    firstName: string;
    lastName: string;
    classroom: {
      id: string;
      name: string;
      grade: string;
      room: string;
    };
  };
}

export default function AttendancePage() {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    studentCode: '',
    studentName: '',
    classroomId: '',
    status: '',
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    status: '',
    note: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchAttendances = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (filters.date) params.set('date', filters.date);
      if (filters.studentCode) params.set('studentCode', filters.studentCode);
      if (filters.studentName) params.set('studentName', filters.studentName);
      if (filters.classroomId) params.set('classroomId', filters.classroomId);
      if (filters.status) params.set('status', filters.status);
      params.set('page', String(pagination.page));
      params.set('limit', String(pagination.limit));

      const res = await fetch(`/api/attendance?${params}`, {
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to fetch attendance');
      }

      setAttendances(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page, pagination.limit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAttendances();
  }, [fetchAttendances]);

  async function handleEdit(id: string) {
    const attendance = attendances.find((a) => a.id === id);
    if (!attendance) return;

    setEditingId(id);
    setEditForm({
      status: attendance.status,
      note: attendance.note || '',
    });
  }

  async function handleSaveEdit(id: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/attendance/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to update attendance');
      }

      setEditingId(null);
      fetchAttendances();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบ Attendance นี้?')) {
      return;
    }

    try {
      const res = await fetch(`/api/attendance/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to delete attendance');
      }

      fetchAttendances();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  function getStatusBadge(status: string) {
    const styles: Record<string, string> = {
      PRESENT: 'bg-green-100 text-green-800',
      LATE: 'bg-yellow-100 text-yellow-800',
      ABSENT: 'bg-red-100 text-red-800',
      EXCUSED: 'bg-purple-100 text-purple-800',
    };
    const labels: Record<string, string> = {
      PRESENT: 'มา',
      LATE: 'สาย',
      ABSENT: 'ขาด',
      EXCUSED: 'ยกเว้น',
    };
    return (
      <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">จัดการ Attendance</h1>
              <p className="mt-1 text-sm text-gray-500">
                ดูและแก้ไขข้อมูลการเข้าแถว
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-white p-4 shadow">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              <div>
                <label className="block text-sm font-medium text-gray-700">วันที่</label>
                <input
                  type="date"
                  value={filters.date}
                  onChange={(e) => setFilters({ ...filters, date: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">รหัสนักเรียน</label>
                <input
                  type="text"
                  value={filters.studentCode}
                  onChange={(e) => setFilters({ ...filters, studentCode: e.target.value })}
                  placeholder="รหัสนักเรียน"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">ชื่อ</label>
                <input
                  type="text"
                  value={filters.studentName}
                  onChange={(e) => setFilters({ ...filters, studentName: e.target.value })}
                  placeholder="ชื่อ或นามสกุล"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">ห้อง</label>
                <input
                  type="text"
                  value={filters.classroomId}
                  onChange={(e) => setFilters({ ...filters, classroomId: e.target.value })}
                  placeholder="ID ห้องเรียน"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">สถานะ</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                >
                  <option value="">ทั้งหมด</option>
                  <option value="PRESENT">มา</option>
                  <option value="LATE">สาย</option>
                  <option value="ABSENT">ขาด</option>
                  <option value="EXCUSED">ยกเว้น</option>
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="mt-6 rounded-lg bg-white shadow">
            {loading ? (
              <div className="p-8 text-center text-gray-500">กำลังโหลด...</div>
            ) : attendances.length === 0 ? (
              <div className="p-8 text-center text-gray-500">ไม่พบข้อมูล Attendance</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        วันที่
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        รหัสนักเรียน
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        ชื่อ
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        ห้อง
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        เวลา
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        สถานะ
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        วิธี
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Confidence
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        การจัดการ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {attendances.map((attendance) => (
                      <tr key={attendance.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                          {new Date(attendance.date).toLocaleDateString('th-TH')}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                          {attendance.student.studentCode}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {attendance.student.firstName} {attendance.student.lastName}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {attendance.student.classroom.name}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {attendance.checkInTime
                            ? new Date(attendance.checkInTime).toLocaleTimeString('th-TH', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '-'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          {editingId === attendance.id ? (
                            <select
                              value={editForm.status}
                              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                              className="rounded-md border border-gray-300 px-2 py-1 text-sm"
                            >
                              <option value="PRESENT">มา</option>
                              <option value="LATE">สาย</option>
                              <option value="ABSENT">ขาด</option>
                              <option value="EXCUSED">ยกเว้น</option>
                            </select>
                          ) : (
                            getStatusBadge(attendance.status)
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {attendance.method === 'FACE' ? 'ใบหน้า' : 'Manual'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {attendance.confidence
                            ? `${(attendance.confidence * 100).toFixed(1)}%`
                            : '-'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                          {editingId === attendance.id ? (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleSaveEdit(attendance.id)}
                                disabled={saving}
                                className="text-green-600 hover:text-green-900"
                              >
                                บันทึก
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="text-gray-600 hover:text-gray-900"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEdit(attendance.id)}
                                className="text-indigo-600 hover:text-indigo-900"
                              >
                                แก้ไข
                              </button>
                              <button
                                onClick={() => handleDelete(attendance.id)}
                                className="text-red-600 hover:text-red-900"
                              >
                                ลบ
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-gray-700">
                หน้า {pagination.page} จาก {pagination.totalPages} ({pagination.total} รายการ)
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                  disabled={pagination.page <= 1}
                  className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50"
                >
                  ก่อนหน้า
                </button>
                <button
                  onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                  disabled={pagination.page >= pagination.totalPages}
                  className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50"
                >
                  ถัดไป
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
