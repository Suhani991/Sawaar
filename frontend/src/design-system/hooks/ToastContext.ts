import { createContext } from 'react';

export type ToastTone = 'neutral' | 'success' | 'warning' | 'error';

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** ms before auto-dismiss; 0 disables auto-dismiss. Defaults to 4000. */
  duration?: number;
}

export interface ToastItem extends Required<Pick<ToastOptions, 'title' | 'tone' | 'duration'>> {
  id: string;
  description?: string;
}

export interface ToastContextValue {
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
}

/**
 * Split from Toast.tsx so that file only exports the Provider component —
 * exporting a non-component value alongside a component from the same file
 * disables React Fast Refresh for it (same reason as AuthContextBase).
 */
export const ToastContext = createContext<ToastContextValue | undefined>(undefined);
