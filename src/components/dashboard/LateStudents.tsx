'use client';

interface LateStudentsProps {
  students: Array<{
    id: string;
    studentCode: string;
    studentName: string;
    classroom: string;
    date: string;
    checkInTime: string | null;
    confidence: number | null;
  }>;
}

export default function LateStudents({ students }: LateStudentsProps) {
  if (students.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-gray-500">
        ไม่มีนักเรียนมาสายในเดือนนี้
      </div>
    );
  }

  return (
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
              วันที่
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              เวลาเช็กชื่อ
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              ความเชื่อมั่น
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
                {student.studentName}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {student.classroom}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {new Date(student.date).toLocaleDateString('th-TH')}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {student.checkInTime
                  ? new Date(student.checkInTime).toLocaleTimeString('th-TH', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '-'}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {student.confidence
                  ? `${(student.confidence * 100).toFixed(1)}%`
                  : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
