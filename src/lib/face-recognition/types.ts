export interface FaceDetectionResult {
  detected: boolean;
  faceCount: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  confidence?: number;
  qualityScore?: number;
  error?: string;
}

export interface FaceEmbeddingResult {
  success: boolean;
  embedding?: number[];
  dimensions: number;
  error?: string;
}

export interface FaceMatchResult {
  match: boolean;
  confidence: number;
  studentId?: string;
  studentCode?: string;
  error?: string;
}

export interface FaceRecognitionEngine {
  name: string;
  version: string;

  detectFace(image: ArrayBuffer): Promise<FaceDetectionResult>;
  extractEmbedding(image: ArrayBuffer): Promise<FaceEmbeddingResult>;
  compareEmbeddings(embedding1: number[], embedding2: number[]): Promise<number>;
  initialize(): Promise<void>;
  isReady(): boolean;
}

export interface FaceRegistrationInput {
  studentId: string;
  images: Buffer[];
}

export interface FaceRegistrationResult {
  success: boolean;
  studentId: string;
  embedding?: number[];
  qualityScore?: number;
  error?: string;
}
