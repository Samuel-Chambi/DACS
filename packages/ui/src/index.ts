/**
 * DACS UI Components
 * 
 * Shared shadcn/ui-style components for the monorepo
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for combining classes
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Re-export components
export * from './components/Button.js';
export * from './components/Card.js';
export * from './components/Input.js';
export * from './components/Label.js';
export * from './components/Select.js';
export * from './components/Badge.js';
export * from './components/Table.js';
export * from './components/Dialog.js';
export * from './components/Toast.js';