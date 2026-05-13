import type { Metadata } from 'next';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import '@/i18n/config';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sulub ERP',
  description: 'Industrial Operations Management',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </AuthProvider>
      </body>
    </html>
  );
}
