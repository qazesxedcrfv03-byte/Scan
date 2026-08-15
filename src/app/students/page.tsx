'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useStudents, Student } from '@/components/students/useStudents';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { StudentForm } from '@/components/students/StudentForm';
import type { Classroom } from '@/components/students/StudentForm';

export default function StudentsPage() {
  const { students, loading, error, pagination, refetch } = useStudents();
  const [search, setSearch] = useState('');
  const [classroomFilter, setClassroomFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [success, setSuccess] = useState('');
  const router = useRouter();

  async function fetchClassrooms() {
    try {
      const res = await fetch('/api/classrooms', {
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setClassrooms(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch classrooms:', err);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchClassrooms();
  }, []);

  async function handleDelete(studentId: string, studentCode: string) {
    const confirmed = confirm(`คุณแน่ใจหรือไม่ที่จะลบนักเรียนรหัส ${studentCode}? การดำเนินการนี้ไม่สามารถย้อนกลับได้`);
    if (!confirmed) {
      return;
    }

    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (res.ok) {
        setSuccess('ลบนักเรียนสำเร็จ');
        refetch(search, classroomFilter, statusFilter, pagination.page);
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const data = await res.json();
        alert(data.message || 'ลบไม่สำเร็จ');
      }
    } catch {
      alert('เกิดข้อผิดพลาดในการลบนักเรียน');
    }
  }

  const handleSubmit = useCallback(async (data: {
    studentCode: string;
    firstName: string;
    lastName: string;
    classroomId: string;
    number?: number;
    status?: string;
  }) => {
    const url = editingStudent ? `/api/students/${editingStudent.id}` : '/api/students';
    const method = editingStudent ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'include',
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Operation failed');
    }

    setSuccess(editingStudent ? 'แก้ไขข้อมูลนักเรียนสำเร็จ' : 'สร้างนักเรียนสำเร็จ');
    setShowModal(false);
    setEditingStudent(null);
    refetch(search, classroomFilter, statusFilter, pagination.page);
    setTimeout(() => setSuccess(''), 3000);
  }, [editingStudent, refetch, search, classroomFilter, statusFilter, pagination.page]);

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">จัดการนักเรียน</h1>
              <p className="mt-1 text-sm text-gray-500">
                รายการนักเรียนทั้งหมดในระบบ
              </p>
            </div>
            <button
              onClick={() => {
                setEditingStudent(null);
                setShowModal(true);
              }}
              className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              + เพิ่มนักเรียน
            </button>
          </div>

          {success && (
            <div className="mt-4 rounded-md bg-green-50 p-4">
              <p className="text-sm text-green-800">{success}</p>
            </div>
          )}

          <div className="mt-6 rounded-lg bg-white p-4 shadow">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="search" className="block text-sm font-medium text-gray-700">
                  ค้นหา
                </label>
                <input
                  id="search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && refetch(search, classroomFilter, statusFilter)}
                  placeholder="รหัส, ชื่อ, นามสกุล"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="classroomFilter" className="block text-sm font-medium text-gray-700">
                  ห้องเรียน
                </label>
                <select
                  id="classroomFilter"
                  value={classroomFilter}
                  onChange={(e) => {
                    setClassroomFilter(e.target.value);
                    refetch(search, e.target.value, statusFilter);
                  }}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                >
                  <option value="">ทั้งหมด</option>
                  {classrooms.map((classroom) => (
                    <option key={classroom.id} value={classroom.id}>
                      {classroom.name} - {classroom.grade} ห้อง {classroom.room}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="statusFilter" className="block text-sm font-medium text-gray-700">
                  สถานะ
                </label>
                <select
                  id="statusFilter"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    refetch(search, classroomFilter, e.target.value);
                  }}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                >
                  <option value="">ทั้งหมด</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="GRADUATED">GRADUATED</option>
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
              <div className="flex items-center justify-center p-8">
                <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-indigo-600"></div>
                <span className="ml-2 text-gray-500">กำลังโหลด...</span>
              </div>
            ) : students.length === 0 ? (
              <div className="p-8 text-center">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 014 4V7.5h1.25a2.25 2.25 0 012.25 2.25v9.5a2.25 2.25 0 01-2.25 2.25h-9.5A2.25 2.25 0 015.5 19.25v-9.5a2.25 2.25 0 012.25-2.25H9V8.354a4 4 0 014-4z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">ไม่พบนักเรียน</h3>
                <p className="mt-1 text-sm text-gray-500">เริ่มต้นโดยการเพิ่มนักเรียนใหม่เข้าสู่ระบบ</p>
                <div className="mt-6">
                  <button
                    onClick={() => {
                      setEditingStudent(null);
                      setShowModal(true);
                    }}
                    className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
                  >
                    + เพิ่มนักเรียน
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        รหัสนักเรียน
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        ชื่อ-นามสกุล
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        ห้องเรียน
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        ลำดับที่
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        สถานะ
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        ใบหน้า
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        การจัดการ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {students.map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                          {student.studentCode}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {student.firstName} {student.lastName}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {student.classroom.name}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {student.number || '-'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                              student.status === 'ACTIVE'
                                ? 'bg-green-100 text-green-800'
                                : student.status === 'INACTIVE'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {student.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {student.faceProfiles.length > 0 ? (
                            <span className="text-green-600">✓</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                          <button
                            onClick={() => router.push(`/students/${student.id}`)}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            ดูรายละเอียด
                          </button>
                          <button
                            onClick={() => router.push(`/students/${student.id}/face`)}
                            className="ml-3 text-green-600 hover:text-green-900"
                          >
                            ลงทะเบียนใบหน้า
                          </button>
                          <button
                            onClick={() => {
                              setEditingStudent(student);
                              setShowModal(true);
                            }}
                            className="ml-3 text-yellow-600 hover:text-yellow-900"
                          >
                            แก้ไข
                          </button>
                          <button
                            onClick={() => handleDelete(student.id, student.studentCode)}
                            className="ml-3 text-red-600 hover:text-red-900"
                          >
                            ลบ
                          </button>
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
                  onClick={() => refetch(search, classroomFilter, statusFilter, pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50 hover:bg-gray-50"
                >
                  ก่อนหน้า
                </button>
                <button
                  onClick={() => refetch(search, classroomFilter, statusFilter, pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50 hover:bg-gray-50"
                >
                  ถัดไป
                </button>
              </div>
            </div>
          )}

          {showModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
              <div className="w-full max-w-md rounded-lg bg-white p-6">
                <h2 className="mb-4 text-xl font-bold">
                  {editingStudent ? 'แก้ไขนักเรียน' : 'เพิ่มนักเรียน'}
                </h2>
                <StudentForm
                  classrooms={classrooms}
                  onSubmit={handleSubmit}
                  initialData={editingStudent || undefined}
                  mode={editingStudent ? 'edit' : 'create'}
                />
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingStudent(null);
                  }}
                  className="mt-4 w-full rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
                >
                  ยกเลิก
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
