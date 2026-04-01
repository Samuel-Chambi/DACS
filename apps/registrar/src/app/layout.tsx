/**
 * Root Layout for Registrar Dashboard
 */

import './globals.css';
import type { Metadata } from 'next';
import { Toaster } from 'sonner';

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
        <div className="min-h-screen bg-slate-50">
          {/* Simple Header */}
          <header className="bg-white border-b border-slate-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-slate-900">DACS Registrar</h1>
              <nav className="flex gap-4">
                <a href="/issue" className="text-slate-600 hover:text-slate-900">Issue</a>
                <a href="/batch" className="text-slate-600 hover:text-slate-900">Batch</a>
                <a href="/credentials" className="text-slate-600 hover:text-slate-900">Credentials</a>
              </nav>
            </div>
          </header>
          
          {/* Main Content */}
          <main className="p-6">{children}</main>
        </div>
        
        {/* Toast Provider */}
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}