/**
 * Toast Component (Placeholder)
 * 
 * Note: Full toast implementation would use @radix-ui/react-toast
 * This is a simplified version for now
 */

import * as React from 'react';
import { cn } from '../index.js';

interface ToastProps {
  title?: string;
  description?: string;
  variant?: 'default' | 'success' | 'error' | 'warning';
}

const Toast: React.FC<ToastProps> = ({ title, description, variant = 'default' }) => {
  const bgColor = {
    default: 'bg-slate-900',
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
  }[variant];
  
  return (
    <div className={cn('fixed bottom-4 right-4 p-4 rounded-md text-white shadow-lg z-50', bgColor)}>
      {title && <p className="font-semibold">{title}</p>}
      {description && <p className="text-sm opacity-90">{description}</p>}
    </div>
  );
};

// Toast hook placeholder
export function useToast() {
  return {
    toast: (props: ToastProps) => console.log('Toast:', props),
    toasts: [],
  };
}

export { Toast };