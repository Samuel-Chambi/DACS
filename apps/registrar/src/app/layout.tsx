/**
 * Root Layout for Registrar Dashboard
 */

import './globals.css';
import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { AppShell } from '../components/app-shell';

export const metadata: Metadata = {
  title: 'Registrar Dashboard - DACS',
  description: 'Decentralized Academic Credentialing System',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AppShell>
          <main className="flex-1 flex flex-col">{children}</main>
        </AppShell>
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
