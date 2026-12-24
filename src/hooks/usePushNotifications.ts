import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PushNotifications } from '@capacitor/push-notifications';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/lib/authStore';
import { pushEnabled } from '@/lib/native';
import { DASHBOARD_PATH_BY_ROLE } from '@/components/layout/navConfig';

/**
 * Registers this phone for push (bus arriving, SOS, safe arrival) once a user is signed in, and
 * sends the FCM token to the backend (POST /notifications/me/device-token -> FirebasePushSender).
 * Tapping a notification opens the parent's notification list, or the user's dashboard.
 * No-op on the web and in app builds without Firebase configured (see pushEnabled).
 */
export function usePushNotifications(): void {
  const role = useAuthStore((s) => s.role);
  const navigate = useNavigate();

  useEffect(() => {
    if (!pushEnabled || !role) return;
    let cancelled = false;
    const handles: Promise<{ remove: () => Promise<void> }>[] = [];

    handles.push(
      PushNotifications.addListener('registration', ({ value }) => {
        if (!cancelled) void apiClient.post('/notifications/me/device-token', { token: value }).catch(() => undefined);
      }),
    );
    handles.push(
      PushNotifications.addListener('pushNotificationActionPerformed', () => {
        navigate(role === 'PARENT' ? '/parent/notifications' : DASHBOARD_PATH_BY_ROLE[role]);
      }),
    );

    void (async () => {
      try {
        let permission = await PushNotifications.checkPermissions();
        if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
          permission = await PushNotifications.requestPermissions();
        }
        if (!cancelled && permission.receive === 'granted') {
          await PushNotifications.register();
        }
      } catch {
        // Push is a convenience; the in-app notification list still works without it.
      }
    })();

    return () => {
      cancelled = true;
      handles.forEach((h) => void h.then((x) => x.remove()).catch(() => undefined));
    };
  }, [role, navigate]);
}
