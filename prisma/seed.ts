import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.auditLog.deleteMany();
    await tx.faceProfile.deleteMany();
    await tx.attendance.deleteMany();
    await tx.student.deleteMany();
    await tx.classroom.deleteMany();
    await tx.user.deleteMany();
    await tx.attendanceSetting.deleteMany();
    await tx.faceSetting.deleteMany();
    await tx.systemSetting.deleteMany();

    const admin = await tx.user.create({
      data: {
        username: 'admin',
        passwordHash: await bcrypt.hash('admin123', 10),
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN',
      },
    });

    const teacher = await tx.user.create({
      data: {
        username: 'teacher',
        passwordHash: await bcrypt.hash('teacher123', 10),
        firstName: 'John',
        lastName: 'Teacher',
        role: 'TEACHER',
      },
    });

    const classroom = await tx.classroom.create({
      data: {
        name: 'ม.1/1',
        grade: 'มัธยมศึกษาปีที่ 1',
        room: '1',
      },
    });

    const students = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        tx.student.create({
          data: {
            studentCode: `STU${String(1000 + i)}`,
            firstName: ['สมชาย', 'สมหญิง', 'วิชัย', 'นางสาว', 'ประยุทธ'][i],
            lastName: ['ใจดี', 'ศรีสุข', 'เก่งมาก', 'รักเรียน', 'ดีจัง'][i],
            classroomId: classroom.id,
            number: i + 1,
            status: 'ACTIVE',
          },
        })
      )
    );

    for (const student of students) {
      await tx.faceProfile.create({
        data: {
          studentId: student.id,
          faceEmbedding: JSON.stringify(
            Array.from({ length: 128 }, () => Math.random())
          ),
          modelVersion: 'v1.0',
        },
      });
    }

    await tx.attendanceSetting.create({
      data: {
        presentStart: '06:00',
        presentEnd: '07:50',
        lateStart: '07:51',
        lateEnd: '08:10',
        timezone: 'Asia/Bangkok',
      },
    });

    await tx.faceSetting.create({
      data: {
        recognitionThreshold: 0.6,
        minFaceSize: 50,
        modelVersion: 'v1.0',
      },
    });

    await tx.systemSetting.create({
      data: {
        schoolName: 'โรงเรียนตัวอย่าง',
        systemName: 'ระบบสแกนใบหน้าเช็กชื่อเข้าแถว',
        schoolLogo: '',
      },
    });

    await tx.auditLog.createMany({
      data: [
        {
          userId: admin.id,
          action: 'CREATE',
          entity: 'User',
          entityId: admin.id,
          details: JSON.stringify({ username: admin.username }),
        },
        {
          userId: teacher.id,
          action: 'CREATE',
          entity: 'User',
          entityId: teacher.id,
          details: JSON.stringify({ username: teacher.username }),
        },
      ],
    });
  });

  console.log('Seed completed successfully');
  console.log('Admin: admin / admin123');
  console.log('Teacher: teacher / teacher123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
