export type TransportRequestStatus = 'PENDING_PLATFORM' | 'PENDING_SCHOOL' | 'APPROVED' | 'REJECTED';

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
  routeId: number;
  routeName: string;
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
