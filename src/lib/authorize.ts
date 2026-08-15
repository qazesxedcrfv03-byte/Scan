import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken, getTokenFromCookies } from '@/lib/auth';
import { UserPayload, Role } from '@/types/auth';
import { COOKIE_NAMES } from '@/lib/constants';

export interface AuthenticatedRequest extends NextRequest {
  user?: UserPayload;
}

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export function extractUserFromToken(request: NextRequest): UserPayload | null {
  const token = getTokenFromCookies(request.headers.get('cookie'), COOKIE_NAMES.ACCESS_TOKEN);
  if (!token) return null;

  const session = verifyAccessToken(token);
  if (!session) return null;

  return session.user;
}

export function requireAuth(request: NextRequest): UserPayload {
  const user = extractUserFromToken(request);
  if (!user) {
    throw new UnauthorizedError('Authentication required');
  }
  return user;
}

export function requireRole(request: NextRequest, allowedRoles: Role[]): UserPayload {
  const user = requireAuth(request);
  const allowed = allowedRoles.includes(user.role);
  if (!allowed) {
    throw new ForbiddenError(`Role ${user.role} is not allowed`);
  }
  return user;
}

export function createUnauthorizedResponse(): NextResponse {
  return NextResponse.json(
    { success: false, message: 'Unauthorized' },
    { status: 401 }
  );
}

export function createForbiddenResponse(): NextResponse {
  return NextResponse.json(
    { success: false, message: 'Forbidden' },
    { status: 403 }
  );
}

export function handleAuthError(error: unknown): NextResponse {
  if (error instanceof UnauthorizedError) {
    return createUnauthorizedResponse();
  }
  if (error instanceof ForbiddenError) {
    return createForbiddenResponse();
  }
  console.error('Auth error:', error);
  return NextResponse.json(
    { success: false, message: 'Internal server error' },
    { status: 500 }
  );
}
