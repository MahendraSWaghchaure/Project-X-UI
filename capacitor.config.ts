import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sunju.app',
  appName: 'Sunju',
  webDir: 'dist',
  android: {
    // The app only talks to the HTTPS API; never load plain-HTTP content into the WebView.
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      // Hidden from JS (src/lib/nativeShell.ts) once React has painted; this is only the fallback.
      launchShowDuration: 3000,
      launchAutoHide: true,
      backgroundColor: '#0b1b33',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0b1b33',
      overlaysWebView: false,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
