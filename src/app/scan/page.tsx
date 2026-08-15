'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';
import { BrowserFaceEngine, Detector, EmbeddingExtractor } from '@/lib/face-recognition';

type ScanStatus = 'idle' | 'loading' | 'ready' | 'scanning' | 'success' | 'error' | 'duplicate' | 'unknown';

interface ScanResult {
  success: boolean;
  message: string;
  studentId?: string;
  studentCode?: string;
  firstName?: string;
  lastName?: string;
  classroom?: {
    id: string;
    name: string;
    grade: string;
    room: string;
  };
  checkInTime?: string;
  status?: 'PRESENT' | 'LATE' | 'ABSENT';
}

export default function ScanPage() {
  const [status, setStatus] = useState<ScanStatus>('loading');
  const [error, setError] = useState('');
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [cooldown, setCooldown] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<BrowserFaceEngine | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const router = useRouter();

  async function initEngine() {
    try {
      const engine = new BrowserFaceEngine();
      await engine.initialize();
      engineRef.current = engine;
      setModelsLoaded(true);
      setStatus('ready');
    } catch {
      setError('ไม่สามารถโหลดโมเดล recognition ได้');
      setStatus('error');
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    initEngine();
    return () => {
      stopCamera();
    };
  }, []);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setCameraActive(true);
        setStatus('scanning');
      }
    } catch {
      setError('ไม่สามารถเปิดกล้องได้ กรุณาตรวจสอบสิทธิ์การใช้งานกล้อง');
      setStatus('error');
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

  const scanFace = useCallback(async () => {
    if (cooldown || !engineRef.current || status !== 'scanning') {
      return;
    }

    setCooldown(true);
    setError('');

    try {
      const frameBuffer = await captureFrame();
      if (!frameBuffer) {
        setTimeout(() => setCooldown(false), 2000);
        return;
      }

      const engine = engineRef.current;
      const detector = new Detector(engine, {
        minConfidence: 0.5,
        minFaceSize: 50,
        maxFaces: 1,
      });

      const detection = await detector.detect(frameBuffer);

      if (!detection.detected || detection.error) {
        setError(detection.error || 'ไม่พบใบหน้า กรุณามองกล้อง');
        setTimeout(() => {
          setCooldown(false);
          setError('');
        }, 2000);
        return;
      }

      const embeddingResult = await new EmbeddingExtractor(engine).extract(frameBuffer);

      if (!embeddingResult.success || !embeddingResult.embedding) {
        setError(embeddingResult.error || 'ไม่สามารถสกัดข้อมูลใบหน้าได้');
        setTimeout(() => {
          setCooldown(false);
          setError('');
        }, 2000);
        return;
      }

      const response = await fetch('/api/attendance/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embedding: embeddingResult.embedding,
          confidence: detection.confidence || detection.qualityScore || 0,
        }),
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (data.message && data.message.includes('เช็กชื่อแล้ว')) {
          setScanResult({
            success: false,
            message: data.message,
            studentId: data.data?.studentId,
            studentCode: data.data?.studentCode,
            firstName: data.data?.firstName,
            lastName: data.data?.lastName,
            classroom: data.data?.classroom,
            checkInTime: data.data?.checkInTime,
            status: data.data?.status,
          });
          setStatus('duplicate');
        } else if (data.message && data.message.includes('ไม่สามารถยืนยันตัวตนได้')) {
          setError(data.message);
          setStatus('error');
        } else {
          setError(data.message || 'เช็กชื่อไม่สำเร็จ');
          setStatus('error');
        }
        setTimeout(() => {
          setCooldown(false);
          if (status === 'scanning') {
            setError('');
            setStatus('scanning');
          }
        }, 3000);
        return;
      }

      setScanResult({
        success: true,
        message: data.message,
        studentId: data.data?.studentId,
        studentCode: data.data?.studentCode,
        firstName: data.data?.firstName,
        lastName: data.data?.lastName,
        classroom: data.data?.classroom,
        checkInTime: data.data?.checkInTime,
        status: data.data?.status,
      });
      setStatus('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
      setStatus('error');
      setTimeout(() => {
        setCooldown(false);
        setError('');
        setStatus('scanning');
      }, 3000);
    }
  }, [cooldown, status]);

  useEffect(() => {
    if (status !== 'scanning') return;

    const interval = setInterval(() => {
      scanFace();
    }, 3000);

    return () => clearInterval(interval);
  }, [status, scanFace]);

  function resetScanner() {
    setScanResult(null);
    setError('');
    setStatus('scanning');
    setCooldown(false);
  }

  const getStatusLabel = (status?: string) => {
    switch (status) {
      case 'PRESENT':
        return 'มาเรียน';
      case 'LATE':
        return 'สาย';
      case 'ABSENT':
        return 'ขาด';
      default:
        return '-';
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'PRESENT':
        return 'text-green-600';
      case 'LATE':
        return 'text-yellow-600';
      case 'ABSENT':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.TEACHER]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">สแกนใบหน้าเช็กชื่อ</h1>
              <p className="mt-1 text-sm text-gray-500">
                วางหน้าให้กับกล้องเพื่อเช็กชื่อเข้าแถว
              </p>
            </div>
            <button
              onClick={() => router.back()}
              className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              ย้อนกลับ
            </button>
          </div>

          {error && status === 'error' && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {status === 'success' && scanResult && (
            <div className="mb-4 rounded-md bg-green-50 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <h3 className="text-sm font-medium text-green-800">{scanResult.message}</h3>
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-green-700">
                      <span className="font-medium">รหัส:</span> {scanResult.studentCode}
                    </p>
                    <p className="text-sm text-green-700">
                      <span className="font-medium">ชื่อ:</span> {scanResult.firstName} {scanResult.lastName}
                    </p>
                    <p className="text-sm text-green-700">
                      <span className="font-medium">เวลา:</span>{' '}
                      {scanResult.checkInTime
                        ? new Date(scanResult.checkInTime).toLocaleTimeString('th-TH', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        : '-'}
                    </p>
                    <p className="text-sm text-green-700">
                      <span className="font-medium">สถานะ:</span>{' '}
                      <span className={getStatusColor(scanResult.status)}>
                        {getStatusLabel(scanResult.status)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <button
                  onClick={resetScanner}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
                >
                  สแกนต่อ
                </button>
              </div>
            </div>
          )}

          {status === 'duplicate' && scanResult && (
            <div className="mb-4 rounded-md bg-yellow-50 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <h3 className="text-sm font-medium text-yellow-800">{scanResult.message}</h3>
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-yellow-700">
                      <span className="font-medium">รหัส:</span> {scanResult.studentCode}
                    </p>
                    <p className="text-sm text-yellow-700">
                      <span className="font-medium">ชื่อ:</span> {scanResult.firstName} {scanResult.lastName}
                    </p>
                    <p className="text-sm text-yellow-700">
                      <span className="font-medium">เวลาเช็กชื่อเดิม:</span>{' '}
                      {scanResult.checkInTime
                        ? new Date(scanResult.checkInTime).toLocaleTimeString('th-TH', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        : '-'}
                    </p>
                    <p className="text-sm text-yellow-700">
                      <span className="font-medium">สถานะ:</span>{' '}
                      <span className={getStatusColor(scanResult.status)}>
                        {getStatusLabel(scanResult.status)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <button
                  onClick={resetScanner}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
                >
                  สแกนต่อ
                </button>
              </div>
            </div>
          )}

          <div className="rounded-lg bg-white p-6 shadow">
            <div className="flex flex-col items-center">
              {status === 'loading' && (
                <div className="flex flex-col items-center py-20">
                  <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-600"></div>
                  <p className="mt-4 text-gray-500">กำลังโหลดโมเดล...</p>
                </div>
              )}

              {status === 'ready' && (
                <div className="flex flex-col items-center py-20">
                  <p className="mb-4 text-gray-500">กดปุ่มเพื่อเริ่มสแกน</p>
                  <button
                    onClick={startCamera}
                    disabled={!modelsLoaded}
                    className="rounded-md bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    เริ่มสแกน
                  </button>
                </div>
              )}

              {(status === 'scanning' || status === 'error') && (
                <>
                  <div className="relative w-full max-w-md overflow-hidden rounded-lg bg-gray-100">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full"
                    />
                    {!cameraActive && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                        <p className="text-white">กำลังเปิดกล้อง...</p>
                      </div>
                    )}
                  </div>
                  <canvas ref={canvasRef} className="hidden" />

                  {status === 'scanning' && cameraActive && (
                    <div className="mt-4 flex items-center gap-2 text-gray-600">
                      <div className="h-2 w-2 animate-pulse rounded-full bg-green-500"></div>
                      <span>กำลังสแกน...</span>
                    </div>
                  )}

                  {status === 'error' && (
                    <div className="mt-4">
                      <button
                        onClick={resetScanner}
                        className="rounded-md bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-700"
                      >
                        ลองอีกครั้ง
                      </button>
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
