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

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        classroom: {
          select: {
            id: true,
            name: true,
            grade: true,
            room: true,
          },
        },
        faceProfiles: {
          select: {
            id: true,
            modelVersion: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        attendances: {
          orderBy: { date: 'desc' },
          take: 10,
        },
      },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบนักเรียน' },
        { status: 404 }
      );
    }

    if (user.role === ROLES.STUDENT && student.id !== user.userId) {
      return NextResponse.json(
        { success: false, message: 'ไม่มีสิทธิ์ดูข้อมูลนี้' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: student,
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
    const { firstName, lastName, classroomId, number, status } = body;

    const existingStudent = await prisma.student.findUnique({
      where: { id },
    });

    if (!existingStudent) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบนักเรียน' },
        { status: 404 }
      );
    }

    if (classroomId) {
      const classroom = await prisma.classroom.findUnique({
        where: { id: classroomId },
      });

      if (!classroom) {
        return NextResponse.json(
          { success: false, message: 'ไม่พบห้องเรียน' },
          { status: 404 }
        );
      }
    }

    const beforeData = {
      firstName: existingStudent.firstName,
      lastName: existingStudent.lastName,
      classroomId: existingStudent.classroomId,
      number: existingStudent.number,
      status: existingStudent.status,
    };

    const student = await prisma.student.update({
      where: { id },
      data: {
        firstName: firstName || existingStudent.firstName,
        lastName: lastName || existingStudent.lastName,
        classroomId: classroomId || existingStudent.classroomId,
        number: number !== undefined ? number : existingStudent.number,
        status: status || existingStudent.status,
      },
      include: {
        classroom: {
          select: {
            id: true,
            name: true,
            grade: true,
            room: true,
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.userId,
        action: 'UPDATE',
        entity: 'Student',
        entityId: id,
        details: JSON.stringify({ before: beforeData, after: { firstName: student.firstName, lastName: student.lastName, classroomId: student.classroomId, number: student.number, status: student.status } }),
      },
    });

    return NextResponse.json({
      success: true,
      data: student,
      message: 'แก้ไขข้อมูลนักเรียนสำเร็จ',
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
    const user = requireRole(request, [ROLES.ADMIN]);
    const { id } = await params;

    const existingStudent = await prisma.student.findUnique({
      where: { id },
    });

    if (!existingStudent) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบนักเรียน' },
        { status: 404 }
      );
    }

    await prisma.auditLog.create({
      data: {
        userId: user.userId,
        action: 'DELETE',
        entity: 'Student',
        entityId: id,
        details: JSON.stringify({ studentCode: existingStudent.studentCode, firstName: existingStudent.firstName, lastName: existingStudent.lastName }),
      },
    });

    await prisma.student.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'ลบนักเรียนสำเร็จ',
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
