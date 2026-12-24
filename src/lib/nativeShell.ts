import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { isNativeApp, nativePlatform } from '@/lib/native';

/** The nav navy (--color-nav-bg in index.css) - matches the drawer and the splash background. */
const STATUS_BAR_COLOR = '#0B1B33';

/**
 * One-time native setup, run before React mounts. Every call is guarded so a plugin that is
 * missing or fails (e.g. an older installed app shell) degrades to web behaviour instead of
 * leaving the user on a frozen splash screen.
 */
export async function initNativeShell(): Promise<void> {
  if (!isNativeApp) return;
  document.documentElement.classList.add('native-app', `native-${nativePlatform}`);

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    if (nativePlatform === 'android') {
      await StatusBar.setBackgroundColor({ color: STATUS_BAR_COLOR });
      await StatusBar.setOverlaysWebView({ overlay: false });
    }
  } catch {
    // Status bar styling is cosmetic.
  }

  // Android hardware/gesture back: close whatever is open first (drawer, modal, dropdown - they
  // all already close on Escape), otherwise go back a page, and only leave the app from a root page.
  App.addListener('backButton', ({ canGoBack }) => {
    const overlay = document.querySelector('[aria-modal="true"], [role="listbox"]');
    if (overlay) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return;
    }
    if (canGoBack && window.history.length > 1) {
      window.history.back();
    } else {
      void App.exitApp();
    }
  }).catch(() => undefined);
}

/** Called once React has painted, so the splash hands over to real content rather than a blank WebView. */
export function hideSplash(): void {
  if (!isNativeApp) return;
  SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => undefined);
}
