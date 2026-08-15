import { FaceMatchResult, FaceRecognitionEngine } from './types';

export interface MatcherOptions {
  threshold?: number;
}

export class Matcher {
  private engine: FaceRecognitionEngine;
  private options: MatcherOptions;

  constructor(engine: FaceRecognitionEngine, options: MatcherOptions = {}) {
    this.engine = engine;
    this.options = {
      threshold: options.threshold ?? 0.6,
    };
  }

  async compare(embedding1: number[], embedding2: number[]): Promise<number> {
    return this.engine.compareEmbeddings(embedding1, embedding2);
  }

  async findBestMatch(
    queryEmbedding: number[],
    candidates: Array<{ id: string; studentCode?: string; embedding: number[] }>
  ): Promise<FaceMatchResult> {
    if (candidates.length === 0) {
      return {
        match: false,
        confidence: 1,
        error: 'ไม่พบข้อมูลใบหน้าที่ลงทะเบียน',
      };
    }

    let bestMatch: { id: string; studentCode?: string; distance: number } | null = null;
    let bestDistance = Infinity;

    for (const candidate of candidates) {
      const distance = await this.compare(queryEmbedding, candidate.embedding);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestMatch = {
          id: candidate.id,
          studentCode: candidate.studentCode,
          distance,
        };
      }
    }

    if (!bestMatch) {
      return {
        match: false,
        confidence: 1,
        error: 'ไม่พบข้อมูลใบหน้าที่ลงทะเบียน',
      };
    }

    const confidence = Math.max(0, Math.min(1, 1 - bestMatch.distance));

    return {
      match: bestMatch.distance < this.options.threshold!,
      confidence,
      studentId: bestMatch.id,
      studentCode: bestMatch.studentCode,
    };
  }
}
