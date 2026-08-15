import { FaceDetectionResult, FaceEmbeddingResult, FaceRecognitionEngine } from './types';

export class BrowserFaceEngine implements FaceRecognitionEngine {
  name = 'browser-face-api';
  version = '1.0.0';
  private ready = false;

  async initialize(): Promise<void> {
    const faceapi = await import('face-api.js');
    const MODEL_URL = '/models';

    await faceapi.nets.tinyFaceDetector.load(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.load(MODEL_URL);
    await faceapi.nets.faceRecognitionNet.load(MODEL_URL);

    this.ready = true;
  }

  isReady(): boolean {
    return this.ready;
  }

  async detectFace(image: ArrayBuffer): Promise<FaceDetectionResult> {
    if (!this.ready) {
      throw new Error('Face engine not initialized');
    }

    const faceapi = await import('face-api.js');
    const blob = new Blob([image], { type: 'image/jpeg' });
    const imageEl = await faceapi.bufferToImage(blob);

    const detection = await faceapi
      .detectSingleFace(imageEl, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      return {
        detected: false,
        faceCount: 0,
      };
    }

    const box = detection.detection.box;

    return {
      detected: true,
      faceCount: 1,
      boundingBox: {
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
      },
      confidence: detection.detection.score,
      qualityScore: this.calculateQualityScore(detection),
    };
  }

  async extractEmbedding(image: ArrayBuffer): Promise<FaceEmbeddingResult> {
    if (!this.ready) {
      throw new Error('Face engine not initialized');
    }

    try {
      const faceapi = await import('face-api.js');
      const blob = new Blob([image], { type: 'image/jpeg' });
      const imageEl = await faceapi.bufferToImage(blob);

      const detection = await faceapi
        .detectSingleFace(imageEl, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        return {
          success: false,
          dimensions: 128,
          error: 'No face detected',
        };
      }

      const descriptor = detection.descriptor;
      const embedding = Array.from(descriptor);

      return {
        success: true,
        embedding,
        dimensions: embedding.length,
      };
    } catch (error) {
      return {
        success: false,
        dimensions: 128,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async compareEmbeddings(embedding1: number[], embedding2: number[]): Promise<number> {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embedding dimensions do not match');
    }

    let sum = 0;
    for (let i = 0; i < embedding1.length; i++) {
      sum += Math.pow(embedding1[i] - embedding2[i], 2);
    }

    return Math.sqrt(sum);
  }

  private calculateQualityScore(detection: unknown): number {
    const det = detection as { detection?: { score?: number }; landmarks?: unknown; descriptor?: unknown };
    const baseScore = det.detection?.score || 0;
    const landmarkScore = det.landmarks ? 0.8 : 0.5;
    const descriptorScore = det.descriptor ? 0.9 : 0.5;

    return baseScore * landmarkScore * descriptorScore;
  }
}

export class FaceRecognitionService {
  private engine: FaceRecognitionEngine;
  private initialized = false;

  constructor() {
    this.engine = new BrowserFaceEngine();
  }

  async initialize(): Promise<void> {
    await this.engine.initialize();
    this.initialized = true;
  }

  async detectFace(image: ArrayBuffer): Promise<FaceDetectionResult> {
    if (!this.initialized) {
      throw new Error('Face recognition service not initialized');
    }
    return this.engine.detectFace(image);
  }

  async extractEmbedding(image: ArrayBuffer): Promise<FaceEmbeddingResult> {
    if (!this.initialized) {
      throw new Error('Face recognition service not initialized');
    }
    return this.engine.extractEmbedding(image);
  }

  async compareEmbeddings(embedding1: number[], embedding2: number[]): Promise<number> {
    if (!this.initialized) {
      throw new Error('Face recognition service not initialized');
    }
    return this.engine.compareEmbeddings(embedding1, embedding2);
  }

  getEngineName(): string {
    return this.engine.name;
  }

  isReady(): boolean {
    return this.engine.isReady();
  }
}
