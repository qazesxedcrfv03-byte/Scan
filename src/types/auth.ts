export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';

export function isRole(value: unknown): value is Role {
  return value === 'ADMIN' || value === 'TEACHER' || value === 'STUDENT';
}

export interface UserPayload {
  userId: string;
  username: string;
  firstName: string;
  lastName: string;
  role: Role;
}

export interface SessionPayload {
  user: UserPayload;
  exp: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  user?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    role: Role;
  };
  message?: string;
}

export interface AuthContextType {
  user: UserPayload | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}
