import { create } from 'zustand';
import type { SharingState } from './useTripLocationSharing';

export interface SharingStatus {
  tripId: number | null;
  state: SharingState;
  lastSentAt: Date | null;
  pending: number;
  openSettings: () => void;
}

/** Read by the trips page to show "sharing location" / "permission needed" on the active trip card. */
export const useLocationSharingStatus = create<SharingStatus>(() => ({
  tripId: null,
  state: 'off',
  lastSentAt: null,
  pending: 0,
  openSettings: () => undefined,
}));

