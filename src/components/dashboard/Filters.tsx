'use client';

import { useState, useEffect } from 'react';

interface FiltersProps {
  filters: {
    date: string;
    classroomId: string;
    grade: string;
    status: string;
  };
  onFilterChange: (filters: Record<string, string>) => void;
}

export default function Filters({ filters, onFilterChange }: FiltersProps) {
  const [classrooms, setClassrooms] = useState<Array<{ id: string; name: string; grade: string; room: string }>>([]);

  useEffect(() => {
    fetch('/api/classrooms')
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          setClassrooms(result.data);
        }
      })
      .catch(console.error);
  }, []);

  const handleChange = (key: string, value: string) => {
    onFilterChange({ ...filters, [key]: value });
  };

  return (
    <div className="rounded-lg bg-white p-4 shadow">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            วันที่
          </label>
          <input
            type="date"
            value={filters.date}
            onChange={(e) => handleChange('date', e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            ห้องเรียน
          </label>
          <select
            value={filters.classroomId}
            onChange={(e) => handleChange('classroomId', e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          >
            <option value="">ทั้งหมด</option>
            {classrooms.map((classroom) => (
              <option key={classroom.id} value={classroom.id}>
                {classroom.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            ระดับชั้น
          </label>
          <input
            type="text"
            value={filters.grade}
            onChange={(e) => handleChange('grade', e.target.value)}
            placeholder="เช่น ม.1"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            สถานะ
          </label>
          <select
            value={filters.status}
            onChange={(e) => handleChange('status', e.target.value)}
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
  );
}
