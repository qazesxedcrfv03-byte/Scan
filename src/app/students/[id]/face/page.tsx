'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { BrowserFaceEngine } from '@/lib/face-recognition';
import { Detector, EmbeddingExtractor } from '@/lib/face-recognition';

interface FaceRegistrationPageProps {
  params: Promise<{ id: string }>;
}

type Step = 'idle' | 'loading' | 'ready' | 'processing' | 'success' | 'error';

export default function FaceRegistrationPage({ params }: FaceRegistrationPageProps) {
  const [student, setStudent] = useState<{ firstName: string; lastName: string; studentCode: string } | null>(null);
  const [step, setStep] = useState<Step>('loading');
  const [error, setError] = useState('');
  const [studentId, setStudentId] = useState<string>('');
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  async function fetchStudent() {
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        credentials: 'include',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch student');
      }

      setStudent({
        firstName: data.data.firstName,
        lastName: data.data.lastName,
        studentCode: data.data.studentCode,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setStep('ready');
    }
  }

  async function initEngine() {
    try {
      const engine = new BrowserFaceEngine();
      await engine.initialize();
      setModelsLoaded(true);
    } catch {
      setError('ไม่สามารถโหลดโมเดล recognition ได้');
      setStep('error');
    }
  }

  useEffect(() => {
    params.then((resolved) => setStudentId(resolved.id));
  }, [params]);

  useEffect(() => {
    if (!studentId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStudent();
    initEngine();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch {
      setError('ไม่สามารถเปิดกล้องได้ กรุณาตรวจสอบสิทธิ์การใช้งานกล้อง');
      setStep('error');
    }
  }

  function stopCamera() {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  }

  function captureFrame(): Promise<ArrayBuffer | null> {
    if (!videoRef.current || !canvasRef.current) return Promise.resolve(null);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return Promise.resolve(null);

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    context.drawImage(video, 0, 0);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          blob.arrayBuffer().then((buffer) => resolve(buffer)).catch(() => resolve(null));
        },
        'image/jpeg',
        0.9
      );
    });
  }

  async function handleCapture() {
    setStep('processing');
    setError('');

    try {
      const frameBuffer = await captureFrame();
      if (!frameBuffer) {
        throw new Error('ไม่สามารถแจกแจงภาพได้');
      }

      const engine = new BrowserFaceEngine();
      await engine.initialize();

      const detector = new Detector(engine, {
        minConfidence: 0.5,
        minFaceSize: 50,
        maxFaces: 1,
      });

      const detection = await detector.detect(frameBuffer);

      if (!detection.detected || detection.error) {
        throw new Error(detection.error || 'ไม่พบใบหน้า กรุณามองกล้อง');
      }

      const embeddingResult = await new EmbeddingExtractor(engine).extract(frameBuffer);

      if (!embeddingResult.success || !embeddingResult.embedding) {
        throw new Error(embeddingResult.error || 'ไม่สามารถสกัดข้อมูลใบหน้าได้');
      }

      const response = await fetch(`/api/students/${studentId}/face`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embedding: embeddingResult.embedding,
          qualityScore: detection.confidence || detection.qualityScore || 0,
        }),
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'ลงทะเบียนไม่สำเร็จ');
      }

      stopCamera();
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
      setStep('error');
    }
  }

  function retry() {
    stopCamera();
    setError('');
    setStep('ready');
  }

  const retryAfterSuccess = useCallback(() => {
    stopCamera();
    setError('');
    setStep('ready');
    startCamera();
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  if (step === 'loading') {
    return (
      <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER]}>
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-600"></div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">ลงทะเบียนใบหน้า</h1>
              <p className="mt-1 text-sm text-gray-500">
                {student ? `${student.firstName} ${student.lastName} (${student.studentCode})` : ''}
              </p>
            </div>
            <button
              onClick={() => router.back()}
              className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              ย้อนกลับ
            </button>
          </div>

          {error && step === 'error' && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
              <button
                onClick={retry}
                className="mt-2 rounded-md bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
              >
                ลองอีกครั้ง
              </button>
            </div>
          )}

          {step === 'success' && (
            <div className="mb-4 rounded-md bg-green-50 p-4">
              <p className="text-sm text-green-800">ลงทะเบียนใบหน้าสำเร็จ</p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={retryAfterSuccess}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
                >
                  ลงทะเบียนอีกครั้ง
                </button>
                <button
                  onClick={() => router.push('/students')}
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  กลับสู่รายการนักเรียน
                </button>
              </div>
            </div>
          )}

          <div className="rounded-lg bg-white p-6 shadow">
            <div className="flex flex-col items-center">
              {step !== 'success' && (
                <>
                  <div className="relative w-full max-w-md overflow-hidden rounded-lg bg-gray-100">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full"
                    />
                    {!cameraActive && step !== 'processing' && (
                      <div className="flex flex-col items-center justify-center py-20">
                        <p className="mb-4 text-gray-500">กดปุ่มเพื่อเปิดกล้อง</p>
                        <button
                          onClick={startCamera}
                          disabled={!modelsLoaded}
                          className="rounded-md bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {modelsLoaded ? 'เปิดกล้อง' : 'กำลังโหลดโมเดล...'}
                        </button>
                      </div>
                    )}
                  </div>
                  <canvas ref={canvasRef} className="hidden" />

                  {cameraActive && step !== 'processing' && (
                    <div className="mt-4 flex gap-3">
                      <button
                        onClick={handleCapture}
                        className="rounded-md bg-green-600 px-6 py-3 text-white hover:bg-green-700"
                      >
                        ถ่ายภาพ
                      </button>
                      <button
                        onClick={() => {
                          stopCamera();
                          setStep('ready');
                        }}
                        className="rounded-md border border-gray-300 px-6 py-3 text-gray-700 hover:bg-gray-50"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  )}

                  {step === 'processing' && (
                    <div className="mt-4 flex items-center gap-2 text-gray-600">
                      <div className="h-5 w-5 animate-spin rounded-full border-b-2 border-indigo-600"></div>
                      <span>กำลังประมวลผล...</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
