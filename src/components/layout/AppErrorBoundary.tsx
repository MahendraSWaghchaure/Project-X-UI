import { Component, type ErrorInfo, type ReactNode } from 'react';
import i18n from '@/lib/i18n';
import { reportError } from '@/lib/monitoring';

interface State {
  error: Error | null;
}

/**
 * Last-resort guard so a render crash shows a recovery screen instead of a blank page. A failed
 * lazy chunk (an old tab after a deploy) lands here too, and a reload fixes that.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, { extra: { componentStack: info.componentStack } });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-page p-6 text-center">
        <h1 className="text-xl font-semibold text-ink">{i18n.t('errorBoundary.title')}</h1>
        <p className="max-w-md text-sm text-slate-600">{i18n.t('errorBoundary.body')}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          {i18n.t('errorBoundary.reload')}
        </button>
      </div>
    );
  }
}
