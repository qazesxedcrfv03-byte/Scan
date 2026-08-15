import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRole, handleAuthError } from '@/lib/authorize';
import { ROLES } from '@/lib/constants';

interface ScanRequestBody {
  embedding: number[];
  confidence?: number;
}

function calculateStatus(checkInTime: Date, setting: { presentStart: string; presentEnd: string; lateStart: string; lateEnd: string }): 'PRESENT' | 'LATE' | 'ABSENT' {
  const time = checkInTime.toTimeString().slice(0, 5);

  if (time >= setting.presentStart && time <= setting.presentEnd) {
    return 'PRESENT';
  }

  if (time >= setting.lateStart && time <= setting.lateEnd) {
    return 'LATE';
  }

  return 'ABSENT';
}

export async function POST(request: NextRequest) {
  try {
    const user = requireRole(request, [ROLES.ADMIN, ROLES.TEACHER]);

    const body = await request.json() as ScanRequestBody;
    const { embedding, confidence } = body;

    if (!embedding || !Array.isArray(embedding) || embedding.length !== 128) {
      return NextResponse.json(
        { success: false, message: 'ข้อมูลใบหน้าไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const faceProfiles = await prisma.faceProfile.findMany({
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

    if (faceProfiles.length === 0) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบข้อมูลใบหน้าที่ลงทะเบียน' },
        { status: 404 }
      );
    }

    const candidates = faceProfiles.map((fp) => ({
      id: fp.studentId,
      studentCode: fp.student.studentCode,
      embedding: JSON.parse(fp.faceEmbedding) as number[],
    }));

    const faceSetting = await prisma.faceSetting.findFirst();
    const threshold = faceSetting?.recognitionThreshold ?? 0.6;

    let bestMatch: { id: string; studentCode: string; distance: number } | null = null;
    let bestDistance = Infinity;

    for (const candidate of candidates) {
      let sum = 0;
      for (let i = 0; i < embedding.length; i++) {
        sum += Math.pow(embedding[i] - candidate.embedding[i], 2);
      }
      const distance = Math.sqrt(sum);

      if (distance < bestDistance) {
        bestDistance = distance;
        bestMatch = {
          id: candidate.id,
          studentCode: candidate.studentCode,
          distance,
        };
      }
    }

    if (!bestMatch || bestDistance >= threshold) {
      return NextResponse.json(
        {
          success: false,
          message: 'ไม่สามารถยืนยันตัวตนได้ กรุณาลองใหม่',
          confidence: Math.max(0, Math.min(1, 1 - bestDistance)),
        },
        { status: 401 }
      );
    }

    const matchedProfile = faceProfiles.find((fp) => fp.studentId === bestMatch!.id);
    if (!matchedProfile) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบข้อมูลนักเรียน' },
        { status: 404 }
      );
    }

    const student = matchedProfile.student;

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        studentId: student.id,
        date: { gte: startOfDay, lte: endOfDay },
      },
    });

    if (existingAttendance) {
      return NextResponse.json({
        success: false,
        message: 'นักเรียนคนนี้เช็กชื่อแล้ว',
        data: {
          studentId: student.id,
          studentCode: student.studentCode,
          firstName: student.firstName,
          lastName: student.lastName,
          classroom: student.classroom,
          checkInTime: existingAttendance.checkInTime,
          status: existingAttendance.status,
        },
      });
    }

    const setting = await prisma.attendanceSetting.findFirst();
    const presentStart = setting?.presentStart || '06:00';
    const presentEnd = setting?.presentEnd || '07:50';
    const lateStart = setting?.lateStart || '07:51';
    const lateEnd = setting?.lateEnd || '08:10';

    const status = calculateStatus(now, { presentStart, presentEnd, lateStart, lateEnd });

    const attendance = await prisma.attendance.create({
      data: {
        studentId: student.id,
        date: now,
        checkInTime: now,
        status,
        method: 'FACE',
        confidence: confidence ?? 1 - bestDistance,
        note: null,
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
        action: 'CREATE',
        entity: 'Attendance',
        entityId: attendance.id,
        details: JSON.stringify({
          studentId: student.id,
          studentCode: student.studentCode,
          status,
          method: 'FACE',
          confidence: attendance.confidence,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'เช็กชื่อสำเร็จ',
      data: {
        studentId: student.id,
        studentCode: student.studentCode,
        firstName: student.firstName,
        lastName: student.lastName,
        classroom: student.classroom,
        checkInTime: attendance.checkInTime,
        status: attendance.status,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
