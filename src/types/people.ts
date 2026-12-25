import type { GeoPoint } from './school';

export type DriverEmploymentStatus = 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED' | 'TERMINATED';
export type DriverVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'LICENSE_EXPIRED';

export interface Driver {
  id: number;
  schoolId: number | null;
  firstName: string;
  lastName: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry: string | null;
  insurancePolicyId: number | null;
  baseSalaryMonthly: string | null;
  vehicleId: number | null;
  employmentStatus: DriverEmploymentStatus;
  verificationStatus: DriverVerificationStatus;
  verifiedAt: string | null;
  address?: string | null;
  statusReason?: string | null;
  statusChangedAt?: string | null;
  vehicleRegistrationNumber?: string | null;
  /** Signed up on their own with a private vehicle; only the platform can verify them. */
  selfRegistered: boolean;
  /** The platform itself has checked this driver's documents. */
  platformVerified: boolean;
}

/** What a parent is allowed to see about the driver assigned to their child's vehicle. */
export interface ChildDriver {
  driverId: number;
  firstName: string;
  lastName: string;
  phone: string;
  verificationStatus: DriverVerificationStatus;
  verifiedAt: string | null;
}

export interface Parent {
  id: number;
  invitedBySchoolId: number;
  email: string | null;
  accountStatus: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  address: string | null;
  homeLocation: GeoPoint | null;
  hasPhoto: boolean;
  photoUpdatedAt: string | null;
}

export type ChildStatus = 'ACTIVE' | 'INACTIVE';

export interface Child {
  id: number;
  schoolId: number;
  /** The one guardian route auto-allocation and fee-invoice billing key off - a child can have any number of additional guardians beyond this one (see inviteGuardian), which this response doesn't enumerate. */
  primaryParentId: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  classSection: string | null;
  routeId: number | null;
  routeStopId: number | null;
  insurancePolicyId: number | null;
  bloodType: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  allergies: string | null;
  status: ChildStatus;
  hasPhoto: boolean;
  photoUpdatedAt: string | null;
}
