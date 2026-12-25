import { apiClient, unwrap } from '@/lib/apiClient';
import type { ApiResponse, PageResponse } from '@/types/api';
import type { SubmitVehicleCheckRequest, VehicleCheck } from '@/types/vehicleCheck';

/** Today's check for the trip's vehicle, or null when nobody has done it yet. */
export function getTripVehicleCheck(tripId: number): Promise<VehicleCheck | null> {
  return apiClient.get<ApiResponse<VehicleCheck | null>>(`/trips/${tripId}/vehicle-check`).then(unwrap);
}

export function submitVehicleCheck(tripId: number, request: SubmitVehicleCheckRequest): Promise<VehicleCheck> {
  return apiClient.put<ApiResponse<VehicleCheck>>(`/trips/${tripId}/vehicle-check`, request).then(unwrap);
}

/** One school day's checks (today when date is omitted); a school has far fewer vehicles than the page cap. */
export function listSchoolVehicleChecks(schoolId: number, date?: string): Promise<VehicleCheck[]> {
  return apiClient
    .get<ApiResponse<PageResponse<VehicleCheck>>>(`/schools/${schoolId}/vehicle-checks`, { params: { date, size: 100 } })
    .then(unwrap)
    .then((page) => page.content);
}
