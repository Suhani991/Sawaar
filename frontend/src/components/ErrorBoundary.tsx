import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@components/ui/Button';
import { EmptyState, Logo } from '@design-system/components';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Top-level render-error safety net — without this, any uncaught error anywhere in the tree blanks the whole app instead of showing a designed fallback. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-ivory px-4">
          <Logo variant="icon" size={72} title="SAWAAR" />
          <EmptyState
            icon={AlertTriangle}
            title="Something went wrong"
            description="An unexpected error occurred. Reloading the page usually fixes it."
            action={
              <Button onClick={() => window.location.reload()}>Reload</Button>
            }
          />
        </div>
      );
    }
    return this.props.children;
  }
}
