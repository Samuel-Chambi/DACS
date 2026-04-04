/**
 * DACS UI Components
 * 
 * Shared shadcn/ui-style components for the monorepo
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export * from './components/Button';
export * from './components/Card';
export * from './components/Input';
export * from './components/Label';
export * from './components/Select';
export * from './components/Badge';
export * from './components/Table';
export * from './components/Dialog';
export * from './components/Toast';