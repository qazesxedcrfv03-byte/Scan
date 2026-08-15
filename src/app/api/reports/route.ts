import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireRole, handleAuthError } from '@/lib/authorize';
import { ROLES } from '@/lib/constants';

export async function GET(request: NextRequest) {
  try {
    void requireRole(request, [ROLES.ADMIN, ROLES.TEACHER]);
    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get('type') || 'daily';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const classroomId = searchParams.get('classroomId') || '';

    if (!startDate || !endDate) {
      return NextResponse.json(
        { success: false, message: 'กรุณาระบุช่วงวันที่' },
        { status: 400 }
      );
    }

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const where: Record<string, unknown> = {
      date: { gte: start, lte: end },
    };

    if (classroomId) {
      where.student = { classroomId };
    }

    if (reportType === 'daily') {
      const days = [];
      const current = new Date(start);
      while (current <= end) {
        const dayStart = new Date(current);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(current);
        dayEnd.setHours(23, 59, 59, 999);

        const counts = await prisma.attendance.groupBy({
          by: ['status'],
          where: {
            ...where,
            date: { gte: dayStart, lte: dayEnd },
          },
          _count: { status: true },
        });

        const summary = { PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
        counts.forEach((c) => {
          summary[c.status as keyof typeof summary] = c._count.status;
        });

        days.push({
          date: current.toISOString().split('T')[0],
          ...summary,
        });

        current.setDate(current.getDate() + 1);
      }

      return NextResponse.json({
        success: true,
        data: { type: 'daily', data: days },
      });
    }

    if (reportType === 'weekly') {
      const weeks = [];
      const current = new Date(start);
      while (current <= end) {
        const weekStart = new Date(current);
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(current);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        const counts = await prisma.attendance.groupBy({
          by: ['status'],
          where: {
            ...where,
            date: { gte: weekStart, lte: weekEnd },
          },
          _count: { status: true },
        });

        const summary = { PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
        counts.forEach((c) => {
          summary[c.status as keyof typeof summary] = c._count.status;
        });

        weeks.push({
          week: `${weekStart.toISOString().split('T')[0]} - ${weekEnd.toISOString().split('T')[0]}`,
          ...summary,
        });

        current.setDate(current.getDate() + 7);
      }

      return NextResponse.json({
        success: true,
        data: { type: 'weekly', data: weeks },
      });
    }

    if (reportType === 'monthly') {
      const months = [];
      const current = new Date(start.getFullYear(), start.getMonth(), 1);
      while (current <= end) {
        const monthStart = new Date(current.getFullYear(), current.getMonth(), 1);
        const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0, 23, 59, 59, 999);

        const counts = await prisma.attendance.groupBy({
          by: ['status'],
          where: {
            ...where,
            date: { gte: monthStart, lte: monthEnd },
          },
          _count: { status: true },
        });

        const summary = { PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
        counts.forEach((c) => {
          summary[c.status as keyof typeof summary] = c._count.status;
        });

        months.push({
          month: `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`,
          label: `${current.getMonth() + 1}/${current.getFullYear()}`,
          ...summary,
        });

        current.setMonth(current.getMonth() + 1);
      }

      return NextResponse.json({
        success: true,
        data: { type: 'monthly', data: months },
      });
    }

    if (reportType === 'classroom') {
      const classrooms = await prisma.classroom.findMany({
        include: {
          students: {
            include: {
              attendances: {
                where: {
                  date: { gte: start, lte: end },
                },
              },
            },
          },
        },
      });

      const classroomData = classrooms.map((classroom) => {
        const total = classroom.students.length;
        const present = classroom.students.filter((s) =>
          s.attendances.some((a) => a.status === 'PRESENT')
        ).length;
        const late = classroom.students.filter((s) =>
          s.attendances.some((a) => a.status === 'LATE')
        ).length;
        const absent = classroom.students.filter((s) =>
          s.attendances.some((a) => a.status === 'ABSENT')
        ).length;
        const excused = classroom.students.filter((s) =>
          s.attendances.some((a) => a.status === 'EXCUSED')
        ).length;

        return {
          id: classroom.id,
          name: classroom.name,
          grade: classroom.grade,
          room: classroom.room,
          total,
          present,
          late,
          absent,
          excused,
        };
      });

      return NextResponse.json({
        success: true,
        data: { type: 'classroom', data: classroomData },
      });
    }

    if (reportType === 'late_students') {
      const lateStudents = await prisma.attendance.findMany({
        where: {
          ...where,
          status: 'LATE',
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
        orderBy: { date: 'desc' },
      });

      const studentCounts = lateStudents.reduce((acc, a) => {
        acc[a.studentId] = (acc[a.studentId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const sortedStudents = Object.entries(studentCounts)
        .map(([studentId, count]) => {
          const attendance = lateStudents.find((a) => a.studentId === studentId);
          return {
            studentId,
            studentCode: attendance?.student.studentCode,
            studentName: `${attendance?.student.firstName} ${attendance?.student.lastName}`,
            classroom: attendance?.student.classroom.name,
            lateCount: count,
          };
        })
        .sort((a, b) => b.lateCount - a.lateCount)
        .slice(0, 50);

      return NextResponse.json({
        success: true,
        data: { type: 'late_students', data: sortedStudents },
      });
    }

    if (reportType === 'absent_students') {
      const absentStudents = await prisma.attendance.findMany({
        where: {
          ...where,
          status: 'ABSENT',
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
        orderBy: { date: 'desc' },
      });

      const studentCounts = absentStudents.reduce((acc, a) => {
        acc[a.studentId] = (acc[a.studentId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const sortedStudents = Object.entries(studentCounts)
        .map(([studentId, count]) => {
          const attendance = absentStudents.find((a) => a.studentId === studentId);
          return {
            studentId,
            studentCode: attendance?.student.studentCode,
            studentName: `${attendance?.student.firstName} ${attendance?.student.lastName}`,
            classroom: attendance?.student.classroom.name,
            absentCount: count,
          };
        })
        .sort((a, b) => b.absentCount - a.absentCount)
        .slice(0, 50);

      return NextResponse.json({
        success: true,
        data: { type: 'absent_students', data: sortedStudents },
      });
    }

    return NextResponse.json(
      { success: false, message: 'Invalid report type' },
      { status: 400 }
    );
  } catch (error) {
    return handleAuthError(error);
  }
}
