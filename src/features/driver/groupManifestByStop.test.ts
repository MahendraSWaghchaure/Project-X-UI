import { describe, expect, it } from 'vitest';
import { groupManifestByStop } from './groupManifestByStop';
import type { TripManifestEntry } from '@/types/tracking';

function child(id: number, stop: number | null, sequence: number | null, reached = false): TripManifestEntry {
  return {
    childId: id,
    firstName: `Kid${id}`,
    lastName: 'Test',
    absentToday: false,
    routeStopId: stop,
    stopLabel: stop == null ? null : `Stop ${stop}`,
    stopSequence: sequence,
    stopScheduledTime: stop == null ? null : `07:${10 + (sequence ?? 0)}:00`,
    stopReached: reached,
  };
}

describe('groupManifestByStop', () => {
  const manifest = [child(1, 20, 2), child(2, 10, 1, true), child(3, 30, 3), child(4, 20, 2), child(5, null, null)];

  it('orders morning stops by sequence and marks the first unreached stop as next', () => {
    const groups = groupManifestByStop(manifest, 'MORNING_PICKUP');
    expect(groups.map((g) => g.stopId)).toEqual([10, 20, 30, null]);
    expect(groups.map((g) => g.isNext)).toEqual([false, true, false, false]);
    expect(groups[1].children.map((c) => c.childId)).toEqual([1, 4]);
  });

  it('reverses the order for the afternoon drop', () => {
    const groups = groupManifestByStop(manifest, 'AFTERNOON_DROP');
    expect(groups.map((g) => g.stopId)).toEqual([30, 20, 10, null]);
    expect(groups[0].isNext).toBe(true);
  });

  it('keeps children without a stop in a trailing group and has no next stop once all are reached', () => {
    const groups = groupManifestByStop([child(1, 10, 1, true), child(2, null, null)], 'MORNING_PICKUP');
    expect(groups.some((g) => g.isNext)).toBe(false);
    expect(groups.at(-1)?.children.map((c) => c.childId)).toEqual([2]);
  });

  it('returns nothing for an empty manifest', () => {
    expect(groupManifestByStop([], 'MORNING_PICKUP')).toEqual([]);
  });
});
