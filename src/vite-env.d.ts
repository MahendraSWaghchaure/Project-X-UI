/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_WS_BASE_URL?: string;
  /** Website address used in shared invite links; needed in app builds only - see src/lib/inviteLink.ts. */
  readonly VITE_PUBLIC_SITE_URL?: string;
  /** "true" only in app builds that ship android/app/google-services.json - see src/lib/native.ts. */
  readonly VITE_ENABLE_PUSH?: string;
  /** Sentry DSN; error reporting is off when unset. */
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_PRIVACY_CONTACT_EMAIL?: string;
  /** Release name sent with error reports, e.g. the git sha or app version. */
  readonly VITE_APP_RELEASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
