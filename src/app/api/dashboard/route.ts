import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth, handleAuthError } from '@/lib/authorize';

export async function GET(request: NextRequest) {
  try {
    void requireAuth(request);
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];
    const classroomId = searchParams.get('classroomId') || '';
    const grade = searchParams.get('grade') || '';
    const status = searchParams.get('status') || '';

    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const whereClause: Record<string, unknown> = {
      date: {
        gte: startOfDay,
        lte: endOfDay,
      },
    };

    if (classroomId) {
      whereClause.student = {
        classroomId,
      };
    }

    if (grade) {
      whereClause.student = {
        ...(whereClause.student as Record<string, unknown>),
        classroom: {
          grade: { contains: grade, mode: 'insensitive' as const },
        },
      };
    }

    if (status) {
      whereClause.status = status;
    }

    const [
      totalStudents,
      attendanceSummary,
      todayAttendance,
      last7Days,
      monthlyData,
      classroomComparison,
      lateStudents,
    ] = await Promise.all([
      prisma.student.count(),
      
      prisma.attendance.groupBy({
        by: ['status'],
        where: {
          date: {
            gte: startOfDay,
            lte: endOfDay,
          },
          ...(classroomId || grade ? { student: { ...(classroomId ? { classroomId } : {}), ...(grade ? { classroom: { grade: { contains: grade } } } : {}) } } : {}),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
        _count: { status: true },
      }),
      
      prisma.attendance.findMany({
        where: whereClause,
        include: {
          student: {
            include: {
              classroom: {
                select: { id: true, name: true, grade: true, room: true },
              },
            },
          },
        },
        orderBy: { checkInTime: 'desc' },
        take: 100,
      }),
      
      (async () => {
        const days = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          d.setHours(0, 0, 0, 0);
          const nextDay = new Date(d);
          nextDay.setDate(nextDay.getDate() + 1);
          
          const dayStart = new Date(d);
          dayStart.setHours(0, 0, 0, 0);
          const dayEnd = new Date(nextDay);
          dayEnd.setHours(0, 0, 0, 0);
          
          const counts = await prisma.attendance.groupBy({
            by: ['status'],
            where: {
              date: { gte: dayStart, lt: dayEnd },
            },
            _count: { status: true },
          });
          
          const summary = { PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
          counts.forEach(c => { summary[c.status as keyof typeof summary] = c._count.status; });
          
          days.push({
            date: d.toISOString().split('T')[0],
            ...summary,
          });
        }
        return days;
      })(),
      
      (async () => {
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const year = d.getFullYear();
          const month = d.getMonth();
          const monthStart = new Date(year, month, 1);
          const monthEnd = new Date(year, month + 1, 0, 23, 59, 59, 999);
          
          const counts = await prisma.attendance.groupBy({
            by: ['status'],
            where: {
              date: { gte: monthStart, lte: monthEnd },
            },
            _count: { status: true },
          });
          
          const summary = { PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
          counts.forEach(c => { summary[c.status as keyof typeof summary] = c._count.status; });
          
          months.push({
            month: `${year}-${String(month + 1).padStart(2, '0')}`,
            label: `${month + 1}/${year}`,
            ...summary,
          });
        }
        return months;
      })(),
      
      prisma.classroom.findMany({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...(grade ? { where: { grade: { contains: grade } } as any } : {}),
        include: {
          students: {
            include: {
              attendances: {
                where: {
                  date: { gte: startOfDay, lte: endOfDay },
                },
              },
            },
          },
        },
      }),
      
      (async () => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const lateWhere: Record<string, unknown> = {
          status: 'LATE',
          date: { gte: thirtyDaysAgo },
        };

        if (classroomId || grade) {
          lateWhere.student = {
            ...(classroomId ? { classroomId } : {}),
            ...(grade ? { classroom: { grade: { contains: grade } } } : {}),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } as any;
        }

        return prisma.attendance.findMany({
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          where: lateWhere as any,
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
          take: 20,
        });
      })(),
    ]);

    const summary = { PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
    attendanceSummary.forEach(item => {
      const count = typeof item._count === 'object' && item._count ? (item._count as { status?: number }).status : 0;
      summary[item.status as keyof typeof summary] = count || 0;
    });

    const classroomStats = (classroomComparison as Array<{ id: string; name: string; grade: string; room: string; students: Array<{ attendances: Array<{ status: string }> }> }>).map(classroom => {
      const total = classroom.students.length;
      const present = classroom.students.filter(s => s.attendances.some(a => a.status === 'PRESENT')).length;
      const late = classroom.students.filter(s => s.attendances.some(a => a.status === 'LATE')).length;
      const absent = classroom.students.filter(s => s.attendances.some(a => a.status === 'ABSENT')).length;
      
      return {
        id: classroom.id,
        name: classroom.name,
        grade: classroom.grade,
        room: classroom.room,
        total,
        present,
        late,
        absent,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          total: totalStudents,
          present: summary.PRESENT,
          late: summary.LATE,
          absent: summary.ABSENT,
          excused: summary.EXCUSED,
        },
        todayAttendance,
        last7Days,
        monthlyData,
        classroomComparison: classroomStats,
        lateStudents: lateStudents.map(a => ({
          id: a.id,
          studentId: a.studentId,
          studentCode: a.student.studentCode,
          studentName: `${a.student.firstName} ${a.student.lastName}`,
          classroom: a.student.classroom.name,
          date: a.date,
          checkInTime: a.checkInTime,
          confidence: a.confidence,
        })),
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
