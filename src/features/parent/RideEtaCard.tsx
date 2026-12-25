import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bus, MapPin } from 'lucide-react';
import { getMyChildEta } from '@/lib/api/tracking';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import type { RideEta } from '@/types/tracking';

/** Poll faster while the bus is moving towards the stop; slower otherwise. */
const ACTIVE_POLL_MS = 20_000;
const IDLE_POLL_MS = 60_000;

function pollInterval(eta: RideEta | undefined): number {
  return eta?.status === 'EN_ROUTE' || eta?.status === 'NO_LOCATION' ? ACTIVE_POLL_MS : IDLE_POLL_MS;
}

interface RideEtaCardProps {
  childId: number;
  childName: string;
  /** Hides the "Track live" link when the card is already on the Track bus screen. */
  showTrackLink?: boolean;
}

/**
 * "Bus reaches [child]'s stop in N minutes". Renders nothing for a child without a route - the children list
 * already says "No route" - so a parent only sees cards that can actually tell them something.
 */
export function RideEtaCard({ childId, childName, showTrackLink = true }: RideEtaCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN';
  const { data: eta, isPending, isError, refetch } = useQuery({
    queryKey: ['child-eta', childId],
    queryFn: () => getMyChildEta(childId),
    refetchInterval: (query) => pollInterval(query.state.data),
  });

  if (isPending) {
    return <Skeleton className="h-36 rounded-xl" aria-label={t('rideEta.title', { name: childName })} />;
  }
  if (isError) {
    return (
      <section className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        <span>{t('rideEta.loadFailed')}</span>
        <Button size="sm" variant="secondary" onClick={() => refetch()}>
          {t('rideEta.retry')}
        </Button>
      </section>
    );
  }
  if (eta.status === 'NO_ROUTE') {
    return null;
  }

  const stop = eta.stopLabel ?? '';
  const scheduled = eta.scheduledTime?.slice(0, 5);
  const directionLabel =
    eta.direction === 'AFTERNOON_DROP' ? t('rideEta.drop') : eta.direction === 'MORNING_PICKUP' ? t('rideEta.pickup') : null;

  return (
    <section
      aria-labelledby={`ride-eta-${childId}`}
      className="flex flex-col gap-3 rounded-xl bg-blue-700 px-5 py-4 text-white shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={`ride-eta-${childId}`} className="flex items-center gap-2 text-sm font-semibold">
          <Bus className="h-4 w-4" aria-hidden="true" />
          {t('rideEta.title', { name: childName })}
        </h2>
        {directionLabel && <span className="text-xs text-white/80">{directionLabel}</span>}
      </div>

      {eta.status === 'EN_ROUTE' && eta.minutes != null && (
        <div role="status" aria-live="polite" className="flex flex-col gap-0.5">
          <p className="text-3xl font-bold">{t('rideEta.minutes', { count: eta.minutes })}</p>
          <p className="text-sm text-white/85">
            {t('rideEta.toStop', { stop })} ·{' '}
            {eta.stopsAway ? t('rideEta.stopsAway', { count: eta.stopsAway }) : t('rideEta.nextStop')}
          </p>
          <p className="text-xs text-white/70">
            {eta.locationRecordedAt &&
              t('rideEta.updated', {
                time: new Date(eta.locationRecordedAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
              })}{' '}
            · {t('rideEta.estimateNote')}
          </p>
        </div>
      )}
      {eta.status === 'ARRIVED' && (
        <p role="status" className="text-lg font-semibold">
          {t('rideEta.arrived', { stop })}
        </p>
      )}
      {eta.status === 'NO_LOCATION' && <p className="text-sm">{t('rideEta.waitingForLocation')}</p>}
      {eta.status === 'NO_ACTIVE_TRIP' && (
        <div className="flex flex-col gap-0.5 text-sm">
          <p>{t('rideEta.noTrip')}</p>
          {scheduled && <p className="text-white/80">{t('rideEta.usualTime', { stop, time: scheduled })}</p>}
        </div>
      )}

      {showTrackLink && eta.status !== 'NO_ACTIVE_TRIP' && (
        <Link
          to="/parent/track"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {t('rideEta.trackLive')}
        </Link>
      )}
    </section>
  );
}
