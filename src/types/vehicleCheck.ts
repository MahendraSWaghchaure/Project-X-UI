/** Mirrors the backend's VehicleCheckItem enum - the order is the order shown to the driver. */
export const VEHICLE_CHECK_ITEMS = [
  'BRAKES',
  'TYRES',
  'LIGHTS_AND_INDICATORS',
  'DOORS_AND_EMERGENCY_EXIT',
  'SEAT_BELTS',
  'FIRST_AID_KIT',
  'FIRE_EXTINGUISHER',
  'CLEAN_AND_SAFE_INTERIOR',
] as const;

export type VehicleCheckItem = (typeof VEHICLE_CHECK_ITEMS)[number];

export interface VehicleCheck {
  id: number;
  schoolId: number;
  vehicleId: number;
  tripId: number | null;
  checkDate: string;
  allPassed: boolean;
  failedItems: VehicleCheckItem[];
  notes: string | null;
  checkedAt: string;
}

export interface SubmitVehicleCheckRequest {
  items: { item: VehicleCheckItem; passed: boolean }[];
  notes?: string;
}
