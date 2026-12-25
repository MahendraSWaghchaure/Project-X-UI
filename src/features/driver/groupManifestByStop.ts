import type { Trip, TripManifestEntry } from '@/types/tracking';

export interface StopGroup {
  /** Null for the trailing group of children without a stop. */
  stopId: number | null;
  label: string | null;
  scheduledTime: string | null;
  reached: boolean;
  /** The first stop in travel order the bus hasn't reached yet. */
  isNext: boolean;
  children: TripManifestEntry[];
}

/**
 * Groups the driver's list by stop in travel order: a route's stop sequence is the morning pickup order, and the
 * afternoon drop serves the same stops in reverse (the same rule the server's arrival estimate uses).
 * Children without a stop come last so nobody drops off the list.
 */
export function groupManifestByStop(manifest: TripManifestEntry[], direction: Trip['direction']): StopGroup[] {
  const byStop = new Map<number, StopGroup & { sequence: number }>();
  const noStop: TripManifestEntry[] = [];
  for (const entry of manifest) {
    if (entry.routeStopId == null) {
      noStop.push(entry);
      continue;
    }
    const group = byStop.get(entry.routeStopId) ?? {
      stopId: entry.routeStopId,
      label: entry.stopLabel,
      scheduledTime: entry.stopScheduledTime,
      reached: entry.stopReached,
      isNext: false,
      sequence: entry.stopSequence ?? 0,
      children: [],
    };
    group.children.push(entry);
    byStop.set(entry.routeStopId, group);
  }
  const sign = direction === 'AFTERNOON_DROP' ? -1 : 1;
  const ordered = [...byStop.values()].sort((a, b) => sign * (a.sequence - b.sequence));
  const next = ordered.find((g) => !g.reached);
  if (next) next.isNext = true;
  const groups: StopGroup[] = ordered.map((g) => ({
    stopId: g.stopId,
    label: g.label,
    scheduledTime: g.scheduledTime,
    reached: g.reached,
    isNext: g.isNext,
    children: g.children,
  }));
  if (noStop.length > 0) {
    groups.push({ stopId: null, label: null, scheduledTime: null, reached: false, isNext: false, children: noStop });
  }
  return groups;
}
