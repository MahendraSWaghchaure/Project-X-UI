import { useEffect, useRef, useState } from 'react';
import { registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';
import { uploadTripLocations, type TripLocationPoint } from '@/lib/api/trips';
import { isNativeApp } from '@/lib/native';

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

/** Upload cadence: often enough for a smooth live map, rare enough to be kind to battery and data. */
const FLUSH_MS = 10_000;
/** Server accepts at most 50 points per call; while offline keep only the newest ones. */
const MAX_BUFFER = 50;

export type SharingState = 'off' | 'starting' | 'sharing' | 'denied' | 'unavailable';

export interface TripLocationSharing {
  state: SharingState;
  lastSentAt: Date | null;
  /** Fixes waiting to upload (e.g. no signal right now). */
  pending: number;
  openSettings: () => void;
}

/**
 * Turns the driver's phone into the bus's GPS tracker while a trip is underway. In the Android app
 * it runs as a foreground service with a persistent notification, so tracking continues with the
 * screen off or another app open; in a browser it only works while this page stays open.
 * Positions are buffered and sent in batches to POST /trips/{id}/locations.
 */
export function useTripLocationSharing(tripId: number, active: boolean, labels: { title: string; message: string }): TripLocationSharing {
  const [state, setState] = useState<SharingState>('off');
  const [lastSentAt, setLastSentAt] = useState<Date | null>(null);
  const [pending, setPending] = useState(0);
  const buffer = useRef<TripLocationPoint[]>([]);
  const sending = useRef(false);

  useEffect(() => {
    if (!active) {
      setState('off');
      return;
    }
    let stopped = false;
    let stopWatching: (() => void) | null = null;
    setState('starting');

    const push = (point: TripLocationPoint) => {
      buffer.current.push(point);
      if (buffer.current.length > MAX_BUFFER) buffer.current.splice(0, buffer.current.length - MAX_BUFFER);
      setPending(buffer.current.length);
      setState('sharing');
    };

    const flush = async () => {
      if (sending.current || buffer.current.length === 0) return;
      sending.current = true;
      const batch = buffer.current.slice();
      try {
        await uploadTripLocations(tripId, batch);
        buffer.current.splice(0, batch.length);
        setPending(buffer.current.length);
        setLastSentAt(new Date());
      } catch {
        // Keep the points and retry on the next tick (no signal, server restarting, ...).
      } finally {
        sending.current = false;
      }
    };

    if (isNativeApp) {
      void BackgroundGeolocation.addWatcher(
        {
          backgroundTitle: labels.title,
          backgroundMessage: labels.message,
          requestPermissions: true,
          stale: false,
          distanceFilter: 15,
        },
        (location, error) => {
          if (error) {
            setState(error.code === 'NOT_AUTHORIZED' ? 'denied' : 'unavailable');
            return;
          }
          if (!location) return;
          push({
            latitude: location.latitude,
            longitude: location.longitude,
            accuracyMeters: location.accuracy,
            speedKmh: location.speed != null ? location.speed * 3.6 : null,
            headingDegrees: location.bearing,
            recordedAt: new Date(location.time ?? Date.now()).toISOString(),
          });
        },
      )
        .then((id) => {
          if (stopped) void BackgroundGeolocation.removeWatcher({ id });
          else stopWatching = () => void BackgroundGeolocation.removeWatcher({ id });
        })
        .catch(() => setState('unavailable'));
    } else if ('geolocation' in navigator) {
      const id = navigator.geolocation.watchPosition(
        (pos) =>
          push({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
            speedKmh: pos.coords.speed != null ? pos.coords.speed * 3.6 : null,
            headingDegrees: pos.coords.heading,
            recordedAt: new Date(pos.timestamp).toISOString(),
          }),
        (err) => setState(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
        { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
      );
      stopWatching = () => navigator.geolocation.clearWatch(id);
    } else {
      setState('unavailable');
    }

    const timer = window.setInterval(() => void flush(), FLUSH_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      stopWatching?.();
      void flush();
    };
    // labels are display text only; restarting the watcher when the language changes is not wanted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, active]);

  return {
    state,
    lastSentAt,
    pending,
    openSettings: () => {
      if (isNativeApp) void BackgroundGeolocation.openSettings();
    },
  };
}
