import { NextRequest, NextResponse } from 'next/server';
import { extractUserFromToken } from '@/lib/authorize';
import prisma from '@/lib/prisma';
import { isRole } from '@/types/auth';

export async function GET(request: NextRequest) {
  try {
    const user = extractUserFromToken(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.userId },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!dbUser) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    const role = isRole(dbUser.role) ? dbUser.role : 'STUDENT';

    return NextResponse.json(
      {
        success: true,
        user: {
          id: dbUser.id,
          username: dbUser.username,
          firstName: dbUser.firstName,
          lastName: dbUser.lastName,
          role,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
