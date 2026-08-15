import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { UserPayload, SessionPayload, isRole, Role } from '@/types/auth';
import { COOKIE_NAMES } from '@/lib/constants';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}

const SECRET: string = JWT_SECRET;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function createAccessToken(user: UserPayload): string {
  const payload: SessionPayload = {
    user,
    exp: Math.floor(Date.now() / 1000) + 15 * 60, // 15 minutes
  };
  return jwt.sign(payload, SECRET, { algorithm: 'HS256' });
}

export function createRefreshToken(userId: string): string {
  return jwt.sign(
    { userId, type: 'refresh' },
    SECRET,
    { algorithm: 'HS256', expiresIn: '7d' }
  );
}

export function verifyAccessToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): { userId: string } | null {
  try {
    const decoded = jwt.verify(token, SECRET) as { userId: string; type: string };
    if (decoded.type !== 'refresh') return null;
    return { userId: decoded.userId };
  } catch {
    return null;
  }
}

function buildCookieString(name: string, value: string, maxAge?: number): string {
  const isProduction = process.env.NODE_ENV === 'production';
  let cookie = `${name}=${value}; Path=/; HttpOnly; SameSite=Strict`;
  if (isProduction) {
    cookie += '; Secure';
  }
  if (maxAge !== undefined) {
    cookie += `; Max-Age=${maxAge}`;
  }
  return cookie;
}

export function setAuthCookies(
  response: NextResponse,
  user: UserPayload,
  accessToken: string,
  refreshToken: string
): void {
  const accessCookie = buildCookieString(COOKIE_NAMES.ACCESS_TOKEN, accessToken, 15 * 60);
  const refreshCookie = buildCookieString(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, 60 * 60 * 24 * 7);

  response.headers.append('Set-Cookie', accessCookie);
  response.headers.append('Set-Cookie', refreshCookie);
}

export function clearAuthCookies(response: NextResponse): void {
  const accessCookie = buildCookieString(COOKIE_NAMES.ACCESS_TOKEN, '', 0);
  const refreshCookie = buildCookieString(COOKIE_NAMES.REFRESH_TOKEN, '', 0);

  response.headers.append('Set-Cookie', accessCookie);
  response.headers.append('Set-Cookie', refreshCookie);
}

export function getTokenFromCookies(cookieHeader: string | null, cookieName: string): string | null {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
    const [name, value] = cookie.trim().split('=');
    acc[name] = value;
    return acc;
  }, {} as Record<string, string>);

  return cookies[cookieName] || null;
}

export function hasRole(userRole: string, allowedRoles: Role[]): boolean {
  return isRole(userRole) && allowedRoles.includes(userRole);
}

export function isHigherOrEqualRole(userRole: string, requiredRole: Role): boolean {
  const hierarchy: Record<string, number> = {
    ADMIN: 3,
    TEACHER: 2,
    STUDENT: 1,
  };
  return (hierarchy[userRole] || 0) >= (hierarchy[requiredRole] || 0);
}
