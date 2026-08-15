import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyRefreshToken, getTokenFromCookies, createAccessToken, createRefreshToken, setAuthCookies } from '@/lib/auth';
import { isRole } from '@/types/auth';
import { COOKIE_NAMES } from '@/lib/constants';

export async function POST(request: NextRequest) {
  try {
    const refreshToken = getTokenFromCookies(request.headers.get('cookie'), COOKIE_NAMES.REFRESH_TOKEN);
    if (!refreshToken) {
      return NextResponse.json(
        { success: false, message: 'Refresh token not found' },
        { status: 401 }
      );
    }

    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired refresh token' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    const role = isRole(user.role) ? user.role : 'STUDENT';

    const userPayload = {
      userId: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role,
    };

    const newAccessToken = createAccessToken(userPayload);
    const newRefreshToken = createRefreshToken(user.id);

    const response = NextResponse.json(
      { success: true },
      { status: 200 }
    );

    setAuthCookies(response, userPayload, newAccessToken, newRefreshToken);

    return response;
  } catch (error) {
    console.error('Refresh token error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
