import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRole, handleAuthError } from '@/lib/authorize';
import { ROLES } from '@/lib/constants';

function isValidTime(value: string): boolean {
  return /^\d{2}:\d{2}$/.test(value);
}

function isValidTimezone(value: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  try {
    requireRole(request, [ROLES.ADMIN]);

    const [attendanceSettings, faceSettings, systemSettings] = await Promise.all([
      prisma.attendanceSetting.findFirst(),
      prisma.faceSetting.findFirst(),
      prisma.systemSetting.findFirst(),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        attendance: attendanceSettings
          ? {
              presentStart: attendanceSettings.presentStart,
              presentEnd: attendanceSettings.presentEnd,
              lateStart: attendanceSettings.lateStart,
              lateEnd: attendanceSettings.lateEnd,
              timezone: attendanceSettings.timezone,
            }
          : {
              presentStart: '06:00',
              presentEnd: '07:50',
              lateStart: '07:51',
              lateEnd: '08:10',
              timezone: 'Asia/Bangkok',
            },
        face: faceSettings
          ? {
              recognitionThreshold: faceSettings.recognitionThreshold,
              minFaceSize: faceSettings.minFaceSize,
              modelVersion: faceSettings.modelVersion,
            }
          : {
              recognitionThreshold: 0.6,
              minFaceSize: 50,
              modelVersion: 'v1.0',
            },
        system: systemSettings
          ? {
              schoolName: systemSettings.schoolName,
              systemName: systemSettings.systemName,
              schoolLogo: systemSettings.schoolLogo,
            }
          : {
              schoolName: 'โรงเรียนตัวอย่าง',
              systemName: 'ระบบสแกนใบหน้าเช็กชื่อเข้าแถว',
              schoolLogo: '',
            },
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = requireRole(request, [ROLES.ADMIN]);

    const body = await request.json();
    const {
      presentStart,
      presentEnd,
      lateStart,
      lateEnd,
      timezone,
      recognitionThreshold,
      minFaceSize,
      modelVersion,
      schoolName,
      systemName,
      schoolLogo,
    } = body;

    const results: Array<{ category: string; entityId: string; before: Record<string, unknown> | null; after: Record<string, unknown> }> = [];

    if (
      presentStart !== undefined ||
      presentEnd !== undefined ||
      lateStart !== undefined ||
      lateEnd !== undefined ||
      timezone !== undefined
    ) {
      if (!presentStart || !presentEnd || !lateStart || !lateEnd || !timezone) {
        return NextResponse.json(
          { success: false, message: 'กรุณากรอกข้อมูลการตั้งค่าเวลาให้ครบถ้วน' },
          { status: 400 }
        );
      }

      if (!isValidTime(presentStart) || !isValidTime(presentEnd) || !isValidTime(lateStart) || !isValidTime(lateEnd)) {
        return NextResponse.json(
          { success: false, message: 'รูปแบบเวลาไม่ถูกต้อง (ต้องเป็น HH:MM)' },
          { status: 400 }
        );
      }

      if (!isValidTimezone(timezone)) {
        return NextResponse.json(
          { success: false, message: 'Timezone ไม่ถูกต้อง' },
          { status: 400 }
        );
      }

      const existing = await prisma.attendanceSetting.findFirst();
      const before = existing
        ? { presentStart: existing.presentStart, presentEnd: existing.presentEnd, lateStart: existing.lateStart, lateEnd: existing.lateEnd, timezone: existing.timezone }
        : null;

      const settings = existing
        ? await prisma.attendanceSetting.update({
            where: { id: existing.id },
            data: { presentStart, presentEnd, lateStart, lateEnd, timezone, updatedAt: new Date() },
          })
        : await prisma.attendanceSetting.create({
            data: { presentStart, presentEnd, lateStart, lateEnd, timezone },
          });

      results.push({
        category: 'AttendanceSettings',
        entityId: settings.id,
        before,
        after: { presentStart, presentEnd, lateStart, lateEnd, timezone },
      });
    }

    if (
      recognitionThreshold !== undefined ||
      minFaceSize !== undefined ||
      modelVersion !== undefined
    ) {
      if (recognitionThreshold === undefined || minFaceSize === undefined || !modelVersion) {
        return NextResponse.json(
          { success: false, message: 'กรุณากรอกข้อมูลการตั้งค่าการรู้จำใบหน้าให้ครบถ้วน' },
          { status: 400 }
        );
      }

      if (recognitionThreshold < 0.1 || recognitionThreshold > 0.95) {
        return NextResponse.json(
          { success: false, message: 'Recognition Threshold ต้องอยู่ระหว่าง 0.1 - 0.95' },
          { status: 400 }
        );
      }

      if (minFaceSize < 20 || minFaceSize > 200) {
        return NextResponse.json(
          { success: false, message: 'Minimum Face Size ต้องอยู่ระหว่าง 20 - 200 px' },
          { status: 400 }
        );
      }

      const existing = await prisma.faceSetting.findFirst();
      const before = existing
        ? { recognitionThreshold: existing.recognitionThreshold, minFaceSize: existing.minFaceSize, modelVersion: existing.modelVersion }
        : null;

      const settings = existing
        ? await prisma.faceSetting.update({
            where: { id: existing.id },
            data: { recognitionThreshold, minFaceSize, modelVersion, updatedAt: new Date() },
          })
        : await prisma.faceSetting.create({
            data: { recognitionThreshold, minFaceSize, modelVersion },
          });

      results.push({
        category: 'FaceSettings',
        entityId: settings.id,
        before,
        after: { recognitionThreshold, minFaceSize, modelVersion },
      });
    }

    if (
      schoolName !== undefined ||
      systemName !== undefined ||
      schoolLogo !== undefined
    ) {
      if (schoolName === undefined || systemName === undefined || schoolLogo === undefined) {
        return NextResponse.json(
          { success: false, message: 'กรุณากรอกข้อมูลการตั้งค่าระบบให้ครบถ้วน' },
          { status: 400 }
        );
      }

      const existing = await prisma.systemSetting.findFirst();
      const before = existing
        ? { schoolName: existing.schoolName, systemName: existing.systemName, schoolLogo: existing.schoolLogo }
        : null;

      const settings = existing
        ? await prisma.systemSetting.update({
            where: { id: existing.id },
            data: { schoolName, systemName, schoolLogo, updatedAt: new Date() },
          })
        : await prisma.systemSetting.create({
            data: { schoolName, systemName, schoolLogo },
          });

      results.push({
        category: 'SystemSettings',
        entityId: settings.id,
        before,
        after: { schoolName, systemName, schoolLogo },
      });
    }

    if (results.length === 0) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบข้อมูลที่ต้องอัปเดต' },
        { status: 400 }
      );
    }

    await prisma.auditLog.createMany({
      data: results.map((r) => ({
        userId: user.userId,
        action: 'UPDATE',
        entity: r.category,
        entityId: r.entityId,
        details: JSON.stringify({ before: r.before, after: r.after }),
      })),
    });

    return NextResponse.json({
      success: true,
      message: 'บันทึกการตั้งค่าสำเร็จ',
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
