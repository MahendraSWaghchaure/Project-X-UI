import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/lib/authStore';
import { toast } from '@/lib/toastStore';
import { ACTIVITY_EVENTS, IDLE_TIMEOUT_MS } from '@/lib/idleTimeout';

/**
 * App-wide idle-session timeout: 20 minutes with no mouse/keyboard/touch/scroll activity anywhere in the app
 * logs the user out automatically (clears auth state, redirects to /login, toasts why). Mounted once at the
 * app root (see App.tsx) rather than inside AppShell, so it keeps counting even while a logged-in user is
 * browsing a public route (e.g. via the logo) - the whole point is that session survives that, so the idle
 * clock has to survive it too, not reset by navigation alone. Any real activity resets the timer; navigating
 * the SPA by itself does not (no route-change dependency here on purpose).
 */
export function useIdleLogout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!accessToken) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    function logout() {
      clearSession();
      toast.info(t('ui.idle.timedOut'));
      navigate('/login', { replace: true });
    }

    function reset() {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(logout, IDLE_TIMEOUT_MS);
    }

    reset();
    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, reset, { passive: true }));
    return () => {
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, reset));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t/navigate/clearSession are stable enough here; re-running this effect on every render would reset the timer on its own.
  }, [accessToken]);
}
