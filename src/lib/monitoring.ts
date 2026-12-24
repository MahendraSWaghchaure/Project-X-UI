import { isNativeApp, nativePlatform } from '@/lib/native';

/**
 * Optional crash reporting. Nothing is loaded or sent unless VITE_SENTRY_DSN is set at build time,
 * and even then the SDK is fetched as a separate chunk after first paint.
 *
 * Privacy: this app handles children's data, so default PII is off, no session replay, and query
 * strings are stripped from reported URLs (reset/invite tokens travel in them).
 */
const dsn = import.meta.env.VITE_SENTRY_DSN;
type SentryModule = typeof import('@sentry/react');
let sentry: Promise<SentryModule> | null = null;

function stripQuery(url: string | undefined): string | undefined {
  return url?.split('?')[0];
}

export function initMonitoring(): void {
  if (!dsn) return;
  sentry = import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn,
      release: import.meta.env.VITE_APP_RELEASE || undefined,
      environment: import.meta.env.MODE,
      sendDefaultPii: false,
      tracesSampleRate: 0,
      initialScope: { tags: { platform: isNativeApp ? nativePlatform : 'web' } },
      beforeSend(event) {
        if (event.request) {
          event.request.url = stripQuery(event.request.url);
          delete event.request.query_string;
          delete event.request.cookies;
        }
        return event;
      },
      beforeBreadcrumb(crumb) {
        if (crumb.data && typeof crumb.data.url === 'string') crumb.data.url = stripQuery(crumb.data.url);
        if (crumb.data && typeof crumb.data.to === 'string') crumb.data.to = stripQuery(crumb.data.to);
        if (crumb.data && typeof crumb.data.from === 'string') crumb.data.from = stripQuery(crumb.data.from);
        return crumb;
      },
    });
    return Sentry;
  });
}

/** Reports an error if monitoring is on; a no-op otherwise. `requestId` links it to backend logs. */
export function reportError(error: unknown, context?: { requestId?: string; extra?: Record<string, unknown> }): void {
  if (!sentry) return;
  void sentry.then((Sentry) =>
    Sentry.withScope((scope) => {
      if (context?.requestId) scope.setTag('request_id', context.requestId);
      if (context?.extra) scope.setExtras(context.extra);
      Sentry.captureException(error);
    }),
  );
}
