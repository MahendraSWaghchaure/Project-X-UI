import { useTranslation } from 'react-i18next';
import { LocateFixed, LocateOff } from 'lucide-react';
import { isNativeApp } from '@/lib/native';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { useLocationSharingStatus } from './locationSharingStore';

/** The active trip card's "your phone is the bus tracker" strip. */
export function LocationSharingStatus({ tripId }: { tripId: number }) {
  const { t } = useTranslation();
  const status = useLocationSharingStatus();
  if (status.tripId !== tripId) return null;

  const ok = status.state === 'sharing';
  const time = status.lastSentAt?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5 text-sm',
        ok ? 'border-safe-200 bg-safe-50 text-safe-800' : 'border-pending-200 bg-pending-50 text-pending-800',
      )}
    >
      {ok ? <LocateFixed aria-hidden="true" className="h-4 w-4 shrink-0" /> : <LocateOff aria-hidden="true" className="h-4 w-4 shrink-0" />}
      <span className="min-w-0 flex-1">
        {status.state === 'sharing' && (time ? t('driver.locationSharing.sharingSince', { time }) : t('driver.locationSharing.sharing'))}
        {status.state === 'starting' && t('driver.locationSharing.starting')}
        {status.state === 'denied' && t('driver.locationSharing.denied')}
        {status.state === 'unavailable' && t('driver.locationSharing.unavailable')}
        {ok && !isNativeApp && <span className="block text-xs opacity-80">{t('driver.locationSharing.keepOpen')}</span>}
        {ok && status.pending > 3 && <span className="block text-xs opacity-80">{t('driver.locationSharing.waitingForSignal')}</span>}
      </span>
      {status.state === 'denied' && isNativeApp && (
        <Button size="sm" variant="secondary" onClick={status.openSettings}>
          {t('driver.locationSharing.openSettings')}
        </Button>
      )}
    </div>
  );
}
