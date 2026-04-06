'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, CirclePlus, Upload, BadgeCheck, Settings } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/issue', label: 'Issue Credential', icon: CirclePlus },
  { href: '/batch', label: 'Batch Issuance', icon: Upload },
  { href: '/credentials', label: 'Credentials', icon: BadgeCheck },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-slate-200 flex flex-col shrink-0">
        {/* Logo Row */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-indigo-700 flex items-center justify-center">
            <span className="text-white font-bold text-sm">D</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-gray-900">DACS</span>
            <span className="text-xs text-gray-400">Registrar Portal</span>
          </div>
        </div>

        {/* Institution Badge */}
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-indigo-50">
          <span className="text-xs font-semibold text-indigo-800">Universidad Mayor</span>
          <p className="text-[10px] text-indigo-400">did:polygon:0x1a2b…3c4d</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-0.5">
          {navItems.map((item) => {
            const isActive = item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                    : 'text-gray-500 hover:bg-slate-50 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Row */}
        <div className="mx-3 mb-3 p-2 flex items-center gap-3 border-t border-slate-100">
          <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
            <span className="text-xs font-medium text-gray-500">RC</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-gray-900">Rosa Castro</span>
            <span className="text-[10px] text-gray-400">Registrar</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {children}
      </div>
    </div>
  );
}
