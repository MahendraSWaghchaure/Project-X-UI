export type TransportRequestStatus =
  | 'NEEDS_ROUTE'
  | 'PENDING_PLATFORM'
  | 'PENDING_SCHOOL'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

/** Still waiting for somebody to act. */
export function isOpenTransportRequest(status: TransportRequestStatus): boolean {
  return status === 'NEEDS_ROUTE' || status === 'PENDING_PLATFORM' || status === 'PENDING_SCHOOL';
}

export type TransportBlocker =
  | 'ROUTE_INACTIVE'
  | 'NO_VEHICLE'
  | 'VEHICLE_NOT_ACTIVE'
  | 'VEHICLE_NOT_INSPECTED'
  | 'VEHICLE_FAILED_INSPECTION'
  | 'VEHICLE_INSPECTION_EXPIRED'
  | 'NO_DRIVER'
  | 'DRIVER_NOT_WORKING'
  | 'DRIVER_NOT_VERIFIED'
  | 'DRIVER_LICENSE_EXPIRED';

export interface TransportRequest {
  id: number;
  status: TransportRequestStatus;
  schoolId: number;
  schoolName: string;
  studentId: number;
  studentName: string;
  classroomName: string | null;
  guardianName: string;
  guardianEmail: string;
  /** Null while a parent’s request waits for the school to choose a route. */
  routeId: number | null;
  routeName: string | null;
  stopName: string | null;
  vehicleId: number | null;
  vehicleRegistrationNumber: string | null;
  inspectionValidUntil: string | null;
  driverId: number | null;
  driverName: string | null;
  driverLicenseExpiry: string | null;
  /** What stops this request being approved right now; empty when nothing does. */
  blockers: TransportBlocker[];
  rejectionReason: string | null;
  createdAt: string;
  platformDecidedAt: string | null;
  schoolDecidedAt: string | null;
  source: 'SCHOOL' | 'PARENT';
  parentNote: string | null;
  /** Only sent to the school, for a request made by a parent. */
  homeAddress: string | null;
  homeLatitude: number | null;
  homeLongitude: number | null;
}

/** What a parent sees of their own request. */
export interface MyTransportRequest {
  id: number;
  status: TransportRequestStatus;
  studentName: string;
  schoolName: string;
  rejectionReason: string | null;
  createdAt: string;
}

export interface TransportApproval {
  request: TransportRequest;
  childId: number;
  /** Null when the parent already has a working account. */
  inviteToken: string | null;
}

export interface VehicleInspection {
  id: number;
  vehicleId: number;
  passed: boolean;
  documentsVerified: boolean;
  inspectedOn: string;
  validUntil: string | null;
  notes: string | null;
}
