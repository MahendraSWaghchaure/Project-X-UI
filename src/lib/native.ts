import { Capacitor } from '@capacitor/core';

/**
 * True inside the Android/iOS app (Capacitor WebView), false in a normal browser. The app and the
 * website share one codebase; this is the switch for app-only layout (bottom tabs, no marketing
 * home page) and app-only features (push, background GPS).
 */
export const isNativeApp = Capacitor.isNativePlatform();

export const nativePlatform = Capacitor.getPlatform() as 'android' | 'ios' | 'web';

/**
 * Push needs a Firebase project (google-services.json in android/app) - without it the native
 * FirebaseMessaging init crashes the app on register(). So it stays off until a build opts in.
 */
export const pushEnabled = isNativeApp && import.meta.env.VITE_ENABLE_PUSH === 'true';
