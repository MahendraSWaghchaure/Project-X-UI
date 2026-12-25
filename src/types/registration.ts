export interface SchoolDirectoryEntry {
  id: number;
  name: string;
  city: string | null;
}

/** The answer is the same whether or not the number matched, so it must not be shown as "we found your child". */
export interface RegistrationSession {
  token: string;
  expiresAt: string;
}

export interface MatchedStudent {
  id: number;
  firstName: string;
  lastName: string;
  className: string | null;
  /** False when the child already rides or already has an open request. */
  available: boolean;
}

export interface CompleteRegistration {
  token: string;
  studentIds: number[];
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  address: string;
  latitude?: number;
  longitude?: number;
  note?: string;
  guardianConsent: boolean;
}

export interface ParentHelpMessage {
  schoolId: number;
  parentName: string;
  phone: string;
  childName: string;
  className?: string;
}

export interface ParentHelpRequest {
  id: number;
  parentName: string;
  phone: string;
  childName: string;
  className: string | null;
  createdAt: string;
}
