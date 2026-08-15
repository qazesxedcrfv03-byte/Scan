'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';

interface StudentDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function StudentDetailPage({ params }: StudentDetailPageProps) {
  const [student, setStudent] = useState<{ id: string; studentCode: string; firstName: string; lastName: string; classroom: { id: string; name: string; grade: string; room: string }; number: number | null; status: string; faceProfiles: Array<{ id: string; modelVersion: string; createdAt: string }>; attendances: Array<{ id: string; date: string; status: string }> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studentId, setStudentId] = useState<string>('');
  const router = useRouter();

  useEffect(() => {
    params.then((resolved) => setStudentId(resolved.id));
  }, [params]);

  async function fetchStudent() {
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        credentials: 'include',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch student');
      }

      setStudent(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!studentId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStudent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT]}>
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-600"></div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!student) {
    return (
      <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT]}>
        <div className="flex min-h-screen items-center justify-center">
          <p className="text-gray-500">ไม่พบนักเรียน</p>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">รายละเอียดนักเรียน</h1>
              <p className="mt-1 text-sm text-gray-500">
                {student.studentCode}
              </p>
            </div>
            <button
              onClick={() => router.back()}
              className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              ย้อนกลับ
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="rounded-lg bg-white p-6 shadow">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-gray-500">รหัสนักเรียน</dt>
                <dd className="mt-1 text-sm text-gray-900">{student.studentCode}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">ชื่อ-นามสกุล</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {student.firstName} {student.lastName}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">ห้องเรียน</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {student.classroom.name} - {student.classroom.grade} ห้อง {student.classroom.room}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">ลำดับที่</dt>
                <dd className="mt-1 text-sm text-gray-900">{student.number || '-'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">สถานะ</dt>
                <dd className="mt-1">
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
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">ข้อมูลใบหน้า</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {student.faceProfiles.length > 0 ? (
                    <span className="text-green-600">✓ ลงทะเบียนแล้ว ({student.faceProfiles.length} รายการ)</span>
                  ) : (
                    <span className="text-red-600">ยังไม่ได้ลงทะเบียน</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => router.push(`/students/${student.id}/face`)}
              className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
            >
              ลงทะเบียนใบหน้า
            </button>
            <button
              onClick={() => router.push('/students')}
              className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              กลับสู่รายการ
            </button>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
