import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth, handleAuthError } from '@/lib/authorize';

export async function GET(request: NextRequest) {
  try {
    requireAuth(request);

    const classrooms = await prisma.classroom.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        grade: true,
        room: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: classrooms,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = requireAuth(request);

    if (user.role !== 'ADMIN' && user.role !== 'TEACHER') {
      return NextResponse.json(
        { success: false, message: 'ไม่มีสิทธิ์สร้างห้องเรียน' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, grade, room } = body;

    if (!name || !grade || !room) {
      return NextResponse.json(
        { success: false, message: 'กรุณากรอกข้อมูลให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const classroom = await prisma.classroom.create({
      data: { name, grade, room },
      select: {
        id: true,
        name: true,
        grade: true,
        room: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.userId,
        action: 'CREATE',
        entity: 'Classroom',
        entityId: classroom.id,
        details: JSON.stringify({ name, grade, room }),
      },
    });

    return NextResponse.json({
      success: true,
      data: classroom,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
