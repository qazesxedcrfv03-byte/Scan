import type { Metadata } from 'next';
import { AuthProvider } from '@/components/auth/AuthProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'ระบบสแกนใบหน้าเช็กชื่อเข้าแถว',
  description: 'ระบบตรวจจับและยืนยันตัวตนนักเรียนด้วยใบหน้า',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
