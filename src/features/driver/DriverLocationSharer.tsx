import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { listMyTripsAsDriver } from '@/lib/api/trips';
import { todayLocal } from '@/lib/dates';
import { useLocationSharingStatus } from './locationSharingStore';
import { useTripLocationSharing } from './useTripLocationSharing';

/**
 * Mounted once in the app shell for drivers (not on the trips page), so location sharing keeps
 * running while the driver moves between Trips, Payroll, etc. Shares for today's trip that is in
 * progress, and stops by itself when the trip is completed or cancelled.
 */
export function DriverLocationSharer() {
  const { t } = useTranslation();
  const { data: trips } = useQuery({
    queryKey: ['driver-trips', todayLocal()],
    queryFn: () => listMyTripsAsDriver(todayLocal()),
    refetchInterval: 60_000,
  });
  const activeTrip = trips?.find((trip) => trip.status === 'IN_PROGRESS' || trip.status === 'DELAYED');
  const sharing = useTripLocationSharing(activeTrip?.id ?? 0, !!activeTrip, {
    title: t('driver.locationSharing.notificationTitle'),
    message: t('driver.locationSharing.notificationBody'),
  });

  useEffect(() => {
    useLocationSharingStatus.setState({
      tripId: activeTrip?.id ?? null,
      state: sharing.state,
      lastSentAt: sharing.lastSentAt,
      pending: sharing.pending,
      openSettings: sharing.openSettings,
    });
    // openSettings is recreated every render but behaves identically.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTrip?.id, sharing.state, sharing.lastSentAt, sharing.pending]);

  return null;
}
