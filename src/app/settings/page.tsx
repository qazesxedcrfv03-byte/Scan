'use client';

import { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ROLES } from '@/lib/constants';

interface AttendanceSettings {
  presentStart: string;
  presentEnd: string;
  lateStart: string;
  lateEnd: string;
  timezone: string;
}

interface FaceSettings {
  recognitionThreshold: number;
  minFaceSize: number;
  modelVersion: string;
}

interface SystemSettings {
  schoolName: string;
  systemName: string;
  schoolLogo: string;
}

interface SettingsData {
  attendance: AttendanceSettings;
  face: FaceSettings;
  system: SystemSettings;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('attendance');

  async function fetchSettings() {
    try {
      const res = await fetch('/api/settings', {
        credentials: 'include',
      });
      const result = await res.json();

      if (res.ok && result.success) {
        setSettings(result.data);
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSettings();
  }, []);

  async function handleSaveAttendance(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings.attendance),
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to save settings');
      }

      setSuccess('บันทึกการตั้งค่าสำเร็จ');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveFace(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings.face),
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to save settings');
      }

      setSuccess('บันทึกการตั้งค่าสำเร็จ');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSystem(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings.system),
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to save settings');
      }

      setSuccess('บันทึกการตั้งค่าสำเร็จ');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  const tabs = [
    { id: 'attendance', label: 'Attendance Settings', icon: '⏰' },
    { id: 'face', label: 'Face Settings', icon: '📷' },
    { id: 'system', label: 'System Settings', icon: '⚙️' },
  ] as const;

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-indigo-600"></div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!settings) {
    return (
      <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
        <div className="flex min-h-screen items-center justify-center">
          <p className="text-gray-500">ไม่พบข้อมูลการตั้งค่า</p>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
            <p className="mt-1 text-sm text-gray-500">
              จัดการการตั้งค่าระบบ
            </p>
          </div>

          <div className="rounded-lg bg-white shadow">
            <div className="border-b border-gray-200">
              <nav className="flex -mb-px">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 border-b-2 px-6 py-4 text-sm font-medium ${
                      activeTab === tab.id
                        ? 'border-indigo-500 text-indigo-600'
                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                    }`}
                  >
                    <span>{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="p-6">
              {error && (
                <div className="mb-4 rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              {success && (
                <div className="mb-4 rounded-md bg-green-50 p-4">
                  <p className="text-sm text-green-800">{success}</p>
                </div>
              )}

              {activeTab === 'attendance' && (
                <form onSubmit={handleSaveAttendance} className="space-y-6">
                  <div>
                    <h3 className="mb-4 text-lg font-medium text-gray-900">
                      Attendance Settings
                    </h3>
                    <p className="mb-4 text-sm text-gray-500">
                      ตั้งค่าเวลาเข้าแถวและการตัดสถานะ
                    </p>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          เวลาเริ่มเข้าแถว (Present Start)
                        </label>
                        <input
                          type="time"
                          value={settings.attendance.presentStart}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              attendance: { ...settings.attendance, presentStart: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          เวลาสิ้นสุดสถานะมา (Present End)
                        </label>
                        <input
                          type="time"
                          value={settings.attendance.presentEnd}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              attendance: { ...settings.attendance, presentEnd: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          เวลาเริ่มสาย (Late Start)
                        </label>
                        <input
                          type="time"
                          value={settings.attendance.lateStart}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              attendance: { ...settings.attendance, lateStart: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          เวลาสิ้นสุดสาย (Late End)
                        </label>
                        <input
                          type="time"
                          value={settings.attendance.lateEnd}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              attendance: { ...settings.attendance, lateEnd: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Timezone
                        </label>
                        <select
                          value={settings.attendance.timezone}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              attendance: { ...settings.attendance, timezone: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        >
                          <option value="Asia/Bangkok">Asia/Bangkok (UTC+7)</option>
                          <option value="Asia/Shanghai">Asia/Shanghai (UTC+8)</option>
                          <option value="Asia/Tokyo">Asia/Tokyo (UTC+9)</option>
                          <option value="America/New_York">America/New_York (UTC-5)</option>
                          <option value="America/Los_Angeles">America/Los_Angeles (UTC-8)</option>
                          <option value="Europe/London">Europe/London (UTC+0)</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-6 rounded-md bg-blue-50 p-4">
                      <h4 className="text-sm font-medium text-blue-800">
                        ตัวอย่างการทำงาน:
                      </h4>
                      <ul className="mt-2 list-inside list-disc text-sm text-blue-700">
                        <li>
                          <strong>มา (PRESENT):</strong> {settings.attendance.presentStart} - {settings.attendance.presentEnd}
                        </li>
                        <li>
                          <strong>สาย (LATE):</strong> {settings.attendance.lateStart} - {settings.attendance.lateEnd}
                        </li>
                        <li>
                          <strong>ขาด (ABSENT):</strong> หลัง {settings.attendance.lateEnd}
                        </li>
                      </ul>
                    </div>

                    <div className="mt-6">
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {activeTab === 'face' && (
                <form onSubmit={handleSaveFace} className="space-y-6">
                  <div>
                    <h3 className="mb-4 text-lg font-medium text-gray-900">
                      Face Recognition Settings
                    </h3>
                    <p className="mb-4 text-sm text-gray-500">
                      ตั้งค่าตรวจสอบใบหน้า
                    </p>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Recognition Threshold
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.1"
                          max="0.95"
                          value={settings.face.recognitionThreshold}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              face: { ...settings.face, recognitionThreshold: parseFloat(e.target.value) },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          ค่า 0.1 - 0.95 | ค่าใกล้ 1 = เข้มงวด, ค่าใกล้ 0 = หละerals
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Minimum Face Size (px)
                        </label>
                        <input
                          type="number"
                          min="20"
                          max="200"
                          value={settings.face.minFaceSize}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              face: { ...settings.face, minFaceSize: parseInt(e.target.value) },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          ขนาดใบหน้าที่เล็กที่สุดที่ตรวจจับได้ (20-200 px)
                        </p>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Model Version
                        </label>
                        <select
                          value={settings.face.modelVersion}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              face: { ...settings.face, modelVersion: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        >
                          <option value="v1.0">v1.0 (TinyFaceDetector)</option>
                          <option value="v2.0">v2.0 (SSD MobileNet)</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-6">
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {activeTab === 'system' && (
                <form onSubmit={handleSaveSystem} className="space-y-6">
                  <div>
                    <h3 className="mb-4 text-lg font-medium text-gray-900">
                      System Settings
                    </h3>
                    <p className="mb-4 text-sm text-gray-500">
                      ตั้งค่าพื้นฐานของระบบ
                    </p>

                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          School Name
                        </label>
                        <input
                          type="text"
                          value={settings.system.schoolName}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              system: { ...settings.system, schoolName: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          System Name
                        </label>
                        <input
                          type="text"
                          value={settings.system.systemName}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              system: { ...settings.system, systemName: e.target.value },
                            })
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          School Logo URL
                        </label>
                        <input
                          type="text"
                          value={settings.system.schoolLogo}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              system: { ...settings.system, schoolLogo: e.target.value },
                            })
                          }
                          placeholder="https://example.com/logo.png"
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          กรุณาระบุ URL ของโลโก้โรงเรียน
                        </p>
                      </div>
                    </div>

                    <div className="mt-6">
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
