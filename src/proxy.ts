import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractUserFromToken } from '@/lib/authorize';
import { AUTH_ROUTES, DEFAULT_REDIRECT } from '@/lib/constants';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const user = extractUserFromToken(request);

  if (AUTH_ROUTES.includes(pathname)) {
    if (user) {
      const redirectUrl = DEFAULT_REDIRECT[user.role];
      return NextResponse.redirect(new URL(redirectUrl, request.url));
    }
    return NextResponse.next();
  }

  if (pathname === '/') {
    if (user) {
      const redirectUrl = DEFAULT_REDIRECT[user.role];
      return NextResponse.redirect(new URL(redirectUrl, request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (pathname.startsWith('/api/')) {
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (user.role === 'ADMIN') {
    return NextResponse.next();
  }

  const publicRoutes = ['/dashboard'];
  const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route));
  if (isPublicRoute) {
    return NextResponse.next();
  }

  const roleBasedRoutes: Record<string, string[]> = {
    ADMIN: ['/admin', '/attendance', '/reports', '/students', '/settings'],
    TEACHER: ['/teacher', '/attendance', '/reports', '/students', '/dashboard'],
    STUDENT: ['/student', '/dashboard'],
  };

  const allowedRoutes = roleBasedRoutes[user.role] || [];
  const isAllowed = allowedRoutes.some((route) => pathname.startsWith(route));

  if (!isAllowed) {
    const redirectUrl = DEFAULT_REDIRECT[user.role];
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
