import { FaceEmbeddingResult, FaceRecognitionEngine } from './types';

export interface EmbeddingOptions {
  dimensions?: number;
}

export class EmbeddingExtractor {
  private engine: FaceRecognitionEngine;
  private options: EmbeddingOptions;

  constructor(engine: FaceRecognitionEngine, options: EmbeddingOptions = {}) {
    this.engine = engine;
    this.options = {
      dimensions: options.dimensions ?? 128,
    };
  }

  async extract(image: ArrayBuffer): Promise<FaceEmbeddingResult> {
    const result = await this.engine.extractEmbedding(image);

    if (!result.success) {
      return {
        success: false,
        dimensions: this.options.dimensions!,
        error: result.error || 'ไม่สามารถสกัด embedding ได้',
      };
    }

    if (!result.embedding || result.embedding.length !== this.options.dimensions) {
      return {
        success: false,
        dimensions: this.options.dimensions!,
        error: 'Invalid embedding dimensions',
      };
    }

    return {
      success: true,
      embedding: result.embedding,
      dimensions: result.embedding.length,
    };
  }
}
