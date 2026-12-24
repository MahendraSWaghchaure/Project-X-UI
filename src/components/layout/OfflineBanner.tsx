import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

/** A slim "You're offline" strip; when the connection comes back, stale screens refetch on their own. */
export function OfflineBanner() {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const queryClient = useQueryClient();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
    } else if (wasOffline.current) {
      wasOffline.current = false;
      void queryClient.invalidateQueries();
    }
  }, [online, queryClient]);

  if (online) return null;
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-alert-600 px-3 py-1.5 text-xs font-semibold text-white"
    >
      <WifiOff aria-hidden="true" className="h-3.5 w-3.5" />
      {t('shell.offline')}
    </div>
  );
}
