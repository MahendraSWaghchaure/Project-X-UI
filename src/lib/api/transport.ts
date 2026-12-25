import { apiClient, unwrap } from '@/lib/apiClient';
import type { ApiResponse, PageResponse } from '@/types/api';
import type { Driver, DriverVerificationStatus } from '@/types/people';
import type { MyTransportRequest, TransportApproval, TransportRequest, TransportRequestStatus, VehicleInspection } from '@/types/transport';

interface ListParams {
  status?: TransportRequestStatus;
  studentId?: number;
  page?: number;
  size?: number;
}

export interface CreateTransportRequest {
  studentId: number;
  routeId: number;
  routeStopId: number;
  guardianEmail?: string;
}

export function createTransportRequest(schoolId: number, request: CreateTransportRequest): Promise<TransportRequest> {
  return apiClient.post<ApiResponse<TransportRequest>>(`/schools/${schoolId}/transport-requests`, request).then(unwrap);
}

export function listSchoolTransportRequests(schoolId: number, params: ListParams): Promise<PageResponse<TransportRequest>> {
  return apiClient
    .get<ApiResponse<PageResponse<TransportRequest>>>(`/schools/${schoolId}/transport-requests`, { params })
    .then(unwrap);
}

export function chooseTransportRoute(schoolId: number, requestId: number, routeId: number, routeStopId: number): Promise<TransportRequest> {
  return apiClient
    .post<ApiResponse<TransportRequest>>(`/schools/${schoolId}/transport-requests/${requestId}/route`, { routeId, routeStopId })
    .then(unwrap);
}

export function listMyTransportRequests(): Promise<MyTransportRequest[]> {
  return apiClient.get<ApiResponse<MyTransportRequest[]>>('/parents/me/transport-requests').then(unwrap);
}

export function cancelMyTransportRequest(requestId: number): Promise<MyTransportRequest> {
  return apiClient.post<ApiResponse<MyTransportRequest>>(`/parents/me/transport-requests/${requestId}/cancel`, {}).then(unwrap);
}

export function approveTransportRequestAsSchool(schoolId: number, requestId: number): Promise<TransportApproval> {
  return apiClient
    .post<ApiResponse<TransportApproval>>(`/schools/${schoolId}/transport-requests/${requestId}/approve`, {})
    .then(unwrap);
}

export function rejectTransportRequestAsSchool(schoolId: number, requestId: number, reason: string): Promise<TransportRequest> {
  return apiClient
    .post<ApiResponse<TransportRequest>>(`/schools/${schoolId}/transport-requests/${requestId}/reject`, { reason })
    .then(unwrap);
}

export function listPlatformTransportRequests(params: Omit<ListParams, 'studentId'>): Promise<PageResponse<TransportRequest>> {
  return apiClient.get<ApiResponse<PageResponse<TransportRequest>>>('/platform-admin/transport-requests', { params }).then(unwrap);
}

export function approveTransportRequestAsPlatform(requestId: number): Promise<TransportRequest> {
  return apiClient.post<ApiResponse<TransportRequest>>(`/platform-admin/transport-requests/${requestId}/approve`, {}).then(unwrap);
}

export function rejectTransportRequestAsPlatform(requestId: number, reason: string): Promise<TransportRequest> {
  return apiClient
    .post<ApiResponse<TransportRequest>>(`/platform-admin/transport-requests/${requestId}/reject`, { reason })
    .then(unwrap);
}

export interface RecordInspectionRequest {
  passed: boolean;
  documentsVerified: boolean;
  inspectedOn: string;
  validUntil?: string;
  notes?: string;
}

export function recordVehicleInspection(vehicleId: number, request: RecordInspectionRequest): Promise<VehicleInspection> {
  return apiClient.post<ApiResponse<VehicleInspection>>(`/platform-admin/vehicles/${vehicleId}/inspections`, request).then(unwrap);
}

/** The platform's own document check; works for any driver, including private ones no school has hired. */
export function verifyDriverAsPlatform(driverId: number, status: DriverVerificationStatus): Promise<Driver> {
  return apiClient.patch<ApiResponse<Driver>>(`/platform-admin/drivers/${driverId}/verification`, { status }).then(unwrap);
}
