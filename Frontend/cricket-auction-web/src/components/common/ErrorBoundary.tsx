import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="min-h-screen bg-[#080c14] flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center space-y-6">
            {/* Icon */}
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/30 flex items-center justify-center animate-pulse">
                <AlertTriangle className="w-10 h-10 text-red-400" />
              </div>
            </div>

            {/* Title */}
            <div>
              <h1 className="text-2xl font-black text-white font-display tracking-tight">
                Something went wrong
              </h1>
              <p className="text-sm text-slate-400 mt-2">
                An unexpected error occurred. Your data is safe.
              </p>
            </div>

            {/* Error details (collapsible, open by default) */}
            {this.state.error && (
              <details open className="text-left bg-slate-950 border border-slate-800 rounded-2xl p-4 cursor-pointer">
                <summary className="text-xs font-mono text-slate-400 hover:text-slate-200 transition select-none">
                  Technical details
                </summary>
                <pre className="mt-3 text-[10px] text-red-400 font-mono overflow-auto max-h-32 whitespace-pre-wrap break-all">
                  {this.state.error.message}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleReload}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
              <button
                onClick={this.handleGoHome}
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 transition cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Lightweight section-level error boundary for partial page failures.
 */
export const SectionErrorBoundary: React.FC<{ children: ReactNode; label?: string }> = ({ children, label }) => (
  <ErrorBoundary
    fallback={
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/30 text-center">
        <AlertTriangle className="w-6 h-6 text-red-400 mx-auto mb-2" />
        <p className="text-xs text-slate-400">
          {label ? `Failed to load: ${label}` : 'This section failed to load.'}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-3 text-xs text-amber-400 hover:underline cursor-pointer"
        >
          Refresh page
        </button>
      </div>
    }
  >
    {children}
  </ErrorBoundary>
);
