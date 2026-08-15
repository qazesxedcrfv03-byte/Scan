'use client';

import { useState, FormEvent } from 'react';

export interface Classroom {
  id: string;
  name: string;
  grade: string;
  room: string;
}

interface StudentFormProps {
  classrooms: Classroom[];
  onSubmit: (data: {
    studentCode: string;
    firstName: string;
    lastName: string;
    classroomId: string;
    number?: number;
    status?: string;
  }) => Promise<void>;
  initialData?: {
    id: string;
    studentCode: string;
    firstName: string;
    lastName: string;
    classroomId: string;
    number: number | null;
    status: string;
  };
  mode: 'create' | 'edit';
}

export function StudentForm({ classrooms, onSubmit, initialData, mode }: StudentFormProps) {
  const [studentCode, setStudentCode] = useState(initialData?.studentCode || '');
  const [firstName, setFirstName] = useState(initialData?.firstName || '');
  const [lastName, setLastName] = useState(initialData?.lastName || '');
  const [classroomId, setClassroomId] = useState(initialData?.classroomId || '');
  const [number, setNumber] = useState(initialData?.number?.toString() || '');
  const [status, setStatus] = useState(initialData?.status || 'ACTIVE');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await onSubmit({
        studentCode,
        firstName,
        lastName,
        classroomId,
        number: number ? parseInt(number) : undefined,
        status,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <div>
        <label htmlFor="studentCode" className="block text-sm font-medium text-gray-700">
          รหัสนักเรียน *
        </label>
        <input
          id="studentCode"
          type="text"
          required
          disabled={mode === 'edit'}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 disabled:bg-gray-100"
          value={studentCode}
          onChange={(e) => setStudentCode(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
          ชื่อ *
        </label>
        <input
          id="firstName"
          type="text"
          required
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
          นามสกุล *
        </label>
        <input
          id="lastName"
          type="text"
          required
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="classroomId" className="block text-sm font-medium text-gray-700">
          ห้องเรียน *
        </label>
        <select
          id="classroomId"
          required
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          value={classroomId}
          onChange={(e) => setClassroomId(e.target.value)}
        >
          <option value="">เลือกห้องเรียน</option>
          {classrooms.map((classroom) => (
            <option key={classroom.id} value={classroom.id}>
              {classroom.name} - {classroom.grade} ห้อง {classroom.room}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="number" className="block text-sm font-medium text-gray-700">
          ลำดับที่
        </label>
        <input
          id="number"
          type="number"
          min="1"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="status" className="block text-sm font-medium text-gray-700">
          สถานะ
        </label>
        <select
          id="status"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="GRADUATED">GRADUATED</option>
        </select>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
      >
        {loading ? 'กำลังบันทึก...' : mode === 'create' ? 'สร้างนักเรียน' : 'บันทึกการแก้ไข'}
      </button>
    </form>
  );
}
