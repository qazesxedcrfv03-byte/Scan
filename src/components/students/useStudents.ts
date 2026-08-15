'use client';

import { useState, useEffect, useCallback } from 'react';

export interface Student {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  classroomId: string;
  classroom: {
    id: string;
    name: string;
    grade: string;
    room: string;
  };
  number: number | null;
  status: string;
  faceProfiles: Array<{
    id: string;
    modelVersion: string;
    createdAt: string;
  }>;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function useStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const fetchStudents = useCallback(async (search = '', classroomId = '', status = '', page = 1) => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (classroomId) params.set('classroomId', classroomId);
      if (status) params.set('status', status);
      params.set('page', String(page));
      params.set('limit', '10');

      const res = await fetch(`/api/students?${params}`, {
        credentials: 'include',
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch students');
      }

      setStudents(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStudents();
  }, [fetchStudents]);

  return { students, loading, error, pagination, refetch: fetchStudents };
}
