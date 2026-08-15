import { Role } from '@/types/auth';

export const ROLES = {
  ADMIN: 'ADMIN',
  TEACHER: 'TEACHER',
  STUDENT: 'STUDENT',
} as const;

export const ROLE_HIERARCHY: Record<Role, number> = {
  ADMIN: 3,
  TEACHER: 2,
  STUDENT: 1,
};

export const PERMISSIONS = {
  ADMIN: [
    'dashboard',
    'students',
    'teachers',
    'classrooms',
    'face_register',
    'face_scan',
    'attendance',
    'reports',
    'settings',
    'audit_logs',
  ],
  TEACHER: [
    'dashboard',
    'face_scan',
    'students_view',
    'attendance',
    'reports',
  ],
  STUDENT: ['profile', 'attendance_history'],
} as const;

export const PUBLIC_ROUTES = ['/login', '/register'];
export const AUTH_ROUTES = ['/login', '/register'];

export const DEFAULT_REDIRECT: Record<Role, string> = {
  ADMIN: '/admin',
  TEACHER: '/teacher',
  STUDENT: '/student',
};

export const COOKIE_NAMES = {
  ACCESS_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
} as const;

export const TOKEN_CONFIG = {
  ACCESS_TOKEN_EXPIRY: '15m',
  REFRESH_TOKEN_EXPIRY: '7d',
  COOKIE_MAX_AGE: 60 * 60 * 24 * 7, // 7 days
} as const;
