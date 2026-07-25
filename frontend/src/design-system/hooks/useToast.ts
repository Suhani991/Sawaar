import { useContext } from 'react';
import { ToastContext, type ToastContextValue } from './ToastContext';

/** Requires a `ToastProvider` (see `@design-system/components/Toast`) above it in the tree. */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
