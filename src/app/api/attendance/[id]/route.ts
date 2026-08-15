import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth, requireRole, handleAuthError } from '@/lib/authorize';
import { ROLES } from '@/lib/constants';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(request);
    const { id } = await params;

    const attendance = await prisma.attendance.findUnique({
      where: { id },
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

    if (!attendance) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบ Attendance' },
        { status: 404 }
      );
    }

    if (user.role === ROLES.STUDENT && attendance.studentId !== user.userId) {
      return NextResponse.json(
        { success: false, message: 'ไม่มีสิทธิ์ดูข้อมูลนี้' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: attendance,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireRole(request, [ROLES.ADMIN, ROLES.TEACHER]);
    const { id } = await params;

    const body = await request.json();
    const { status, method, confidence, checkInTime, note } = body;

    const existingAttendance = await prisma.attendance.findUnique({
      where: { id },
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

    if (!existingAttendance) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบ Attendance' },
        { status: 404 }
      );
    }

    const updatedAttendance = await prisma.attendance.update({
      where: { id },
      data: {
        status: status || existingAttendance.status,
        method: method || existingAttendance.method,
        confidence: confidence ?? existingAttendance.confidence,
        checkInTime: checkInTime ? new Date(checkInTime) : existingAttendance.checkInTime,
        note: note !== undefined ? note : existingAttendance.note,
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

    await prisma.auditLog.create({
      data: {
        userId: user.userId,
        action: 'UPDATE',
        entity: 'Attendance',
        entityId: id,
        details: JSON.stringify({
          before: {
            status: existingAttendance.status,
            method: existingAttendance.method,
            note: existingAttendance.note,
          },
          after: {
            status: updatedAttendance.status,
            method: updatedAttendance.method,
            note: updatedAttendance.note,
          },
        }),
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedAttendance,
      message: 'แก้ไข Attendance สำเร็จ',
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireRole(request, [ROLES.ADMIN]);
    const { id } = await params;

    const existingAttendance = await prisma.attendance.findUnique({
      where: { id },
    });

    if (!existingAttendance) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบ Attendance' },
        { status: 404 }
      );
    }

    await prisma.attendance.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'ลบ Attendance สำเร็จ',
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
