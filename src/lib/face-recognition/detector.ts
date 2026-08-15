import { FaceDetectionResult, FaceRecognitionEngine } from './types';

export interface DetectorOptions {
  minConfidence?: number;
  minFaceSize?: number;
  maxFaces?: number;
}

export class Detector {
  private engine: FaceRecognitionEngine;
  private options: DetectorOptions;

  constructor(engine: FaceRecognitionEngine, options: DetectorOptions = {}) {
    this.engine = engine;
    this.options = {
      minConfidence: options.minConfidence ?? 0.5,
      minFaceSize: options.minFaceSize ?? 50,
      maxFaces: options.maxFaces ?? 1,
    };
  }

  async detect(image: ArrayBuffer): Promise<FaceDetectionResult> {
    const result = await this.engine.detectFace(image);

    if (!result.detected || result.faceCount === 0) {
      return {
        detected: false,
        faceCount: 0,
        error: 'ไม่พบใบหน้า กรุณามองกล้อง',
      };
    }

    if (result.faceCount > this.options.maxFaces!) {
      return {
        detected: true,
        faceCount: result.faceCount,
        error: 'กรุณาให้มีใบหน้าเพียงคนเดียว',
      };
    }

    if (result.boundingBox) {
      const { width, height } = result.boundingBox;
      if (width < this.options.minFaceSize! || height < this.options.minFaceSize!) {
        return {
          detected: true,
          faceCount: result.faceCount,
          boundingBox: result.boundingBox,
          confidence: result.confidence,
          error: 'กรุณาเข้าใกล้กล้องมากขึ้น',
        };
      }
    }

    if (result.confidence && result.confidence < this.options.minConfidence!) {
      return {
        detected: true,
        faceCount: result.faceCount,
        boundingBox: result.boundingBox,
        confidence: result.confidence,
        error: 'กรุณาปรับแสงและตำแหน่งใบหน้า',
      };
    }

    return result;
  }
}
