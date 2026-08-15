import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth, handleAuthError } from '@/lib/authorize';
import { ROLES } from '@/lib/constants';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(request);
    const { id } = await params;

    const student = await prisma.student.findUnique({
      where: { id },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'ไม่พบนักเรียน' },
        { status: 404 }
      );
    }

    if (user.role === ROLES.STUDENT && student.id !== user.userId) {
      return NextResponse.json(
        { success: false, message: 'ไม่มีสิทธิ์แก้ไขข้อมูลนี้' },
        { status: 403 }
      );
    }

    const contentType = request.headers.get('content-type') || '';

    let embedding: number[] | null = null;
    let qualityScore: number | undefined;

    if (contentType.includes('application/json')) {
      const body = await request.json();
      embedding = body.embedding;
      qualityScore = body.qualityScore;
    } else {
      const formData = await request.formData();
      const embeddingJson = formData.get('embedding') as string | null;
      if (embeddingJson) {
        embedding = JSON.parse(embeddingJson);
      }
      const qualityScoreStr = formData.get('qualityScore') as string | null;
      if (qualityScoreStr) {
        qualityScore = parseFloat(qualityScoreStr);
      }
    }

    if (!embedding || !Array.isArray(embedding) || embedding.length !== 128) {
      return NextResponse.json(
        { success: false, message: 'ข้อมูลใบหน้าไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง' },
        { status: 400 }
      );
    }

    const existingProfile = await prisma.faceProfile.findFirst({
      where: { studentId: student.id },
    });

    if (existingProfile) {
      await prisma.faceProfile.update({
        where: { id: existingProfile.id },
        data: {
          faceEmbedding: JSON.stringify(embedding),
          modelVersion: 'v1.0',
          qualityScore: qualityScore ?? existingProfile.qualityScore,
        },
      });
    } else {
      await prisma.faceProfile.create({
        data: {
          studentId: student.id,
          faceEmbedding: JSON.stringify(embedding),
          modelVersion: 'v1.0',
          qualityScore,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'ลงทะเบียนใบหน้าสำเร็จ',
      data: {
        studentId: student.id,
        qualityScore,
        embeddingDimensions: embedding.length,
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
