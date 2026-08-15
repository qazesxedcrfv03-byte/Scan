import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRole, handleAuthError } from '@/lib/authorize';
import { ROLES } from '@/lib/constants';

export async function GET(request: NextRequest) {
  try {
    void requireRole(request, [ROLES.ADMIN, ROLES.TEACHER]);

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const classroomId = searchParams.get('classroomId') || '';
    const status = searchParams.get('status') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { studentCode: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (classroomId) {
      where.classroomId = classroomId;
    }

    if (status) {
      where.status = status;
    }

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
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
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.student.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: students,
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
    const user = requireRole(request, [ROLES.ADMIN, ROLES.TEACHER]);

    const body = await request.json();
    const { studentCode, firstName, lastName, classroomId, number, status } = body;

    if (!studentCode || !firstName || !lastName || !classroomId) {
      return NextResponse.json(
        { success: false, message: 'กรุณากรอกข้อมูลให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const existingStudent = await prisma.student.findUnique({
      where: { studentCode },
    });

    if (existingStudent) {
      return NextResponse.json(
        { success: false, message: 'รหัสนักเรียนนี้มีอยู่แล้ว' },
        { status: 409 }
      );
    }

    const classroom = await prisma.classroom.findUnique({
      where: { id: classroomId },
    });

    if (!classroom) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบห้องเรียน' },
        { status: 404 }
      );
    }

    const student = await prisma.student.create({
      data: {
        studentCode,
        firstName,
        lastName,
        classroomId,
        number: number || null,
        status: status || 'ACTIVE',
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
        action: 'CREATE',
        entity: 'Student',
        entityId: student.id,
        details: JSON.stringify({ studentCode, firstName, lastName, classroomId, number, status }),
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: student,
        message: 'สร้างนักเรียนสำเร็จ',
      },
      { status: 201 }
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
