import { useEffect, useState } from 'react';
import { Network } from '@capacitor/network';
import { isNativeApp } from '@/lib/native';

/**
 * Whether the device currently has a connection. In the app this asks the OS (the Network plugin
 * is more reliable than navigator.onLine inside an Android WebView); on the web it uses the
 * browser's online/offline events.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  useEffect(() => {
    if (isNativeApp) {
      let active = true;
      void Network.getStatus().then((s) => active && setOnline(s.connected)).catch(() => undefined);
      const handle = Network.addListener('networkStatusChange', (s) => setOnline(s.connected));
      return () => {
        active = false;
        void handle.then((h) => h.remove()).catch(() => undefined);
      };
    }
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  return online;
}
