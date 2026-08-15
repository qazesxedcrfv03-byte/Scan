import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRole, handleAuthError } from '@/lib/authorize';
import { ROLES } from '@/lib/constants';

export async function GET(request: NextRequest) {
  try {
    void requireRole(request, [ROLES.ADMIN, ROLES.TEACHER]);
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || '';
    const studentCode = searchParams.get('studentCode') || '';
    const studentName = searchParams.get('studentName') || '';
    const classroomId = searchParams.get('classroomId') || '';
    const status = searchParams.get('status') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};

    if (date) {
      const targetDate = new Date(date);
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);
      where.date = { gte: startOfDay, lte: endOfDay };
    }

    if (studentCode) {
      where.student = { studentCode: { contains: studentCode, mode: 'insensitive' as const } };
    }

    if (studentName) {
      where.student = {
        ...(where.student as Record<string, unknown>),
        OR: [
          { firstName: { contains: studentName, mode: 'insensitive' as const } },
          { lastName: { contains: studentName, mode: 'insensitive' as const } },
        ],
      };
    }

    if (classroomId) {
      where.student = {
        ...(where.student as Record<string, unknown>),
        classroomId,
      };
    }

    if (status) {
      where.status = status;
    }

    const [attendances, total] = await Promise.all([
      prisma.attendance.findMany({
        where,
        include: {
          student: {
            include: {
              classroom: {
                select: { id: true, name: true, grade: true, room: true },
              },
            },
          },
        },
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.attendance.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: attendances,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    void requireRole(request, [ROLES.ADMIN, ROLES.TEACHER]);

    const body = await request.json();
    const { studentId, date, status, method, confidence, note } = body;

    if (!studentId || !date || !status) {
      return NextResponse.json(
        { success: false, message: 'กรุณากรอกข้อมูลให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบนักเรียน' },
        { status: 404 }
      );
    }

    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        studentId,
        date: { gte: startOfDay, lte: endOfDay },
      },
    });

    let attendance;
    if (existingAttendance) {
      attendance = await prisma.attendance.update({
        where: { id: existingAttendance.id },
        data: {
          status,
          method: method || 'MANUAL',
          confidence: confidence || null,
          checkInTime: new Date(),
          note: note || null,
        },
        include: {
          student: {
            include: {
              classroom: {
                select: { id: true, name: true, grade: true, room: true },
              },
            },
          },
        },
      });
    } else {
      attendance = await prisma.attendance.create({
        data: {
          studentId,
          date: targetDate,
          status,
          method: method || 'MANUAL',
          confidence: confidence || null,
          checkInTime: new Date(),
          note: note || null,
        },
        include: {
          student: {
            include: {
              classroom: {
                select: { id: true, name: true, grade: true, room: true },
              },
            },
          },
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: attendance,
      message: existingAttendance ? 'อัปเดต Attendance สำเร็จ' : 'สร้าง Attendance สำเร็จ',
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
