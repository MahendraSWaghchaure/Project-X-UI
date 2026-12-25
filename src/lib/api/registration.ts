import { apiClient, unwrap } from '@/lib/apiClient';
import type { ApiResponse, PageResponse } from '@/types/api';
import type { TokenResponse } from '@/types/auth';
import type {
  CompleteRegistration,
  MatchedStudent,
  ParentHelpMessage,
  ParentHelpRequest,
  RegistrationSession,
  SchoolDirectoryEntry,
} from '@/types/registration';

/** All of these are public except the school office's two at the end. */
const BASE = '/public/parent-registrations';

export function searchSchools(q: string): Promise<SchoolDirectoryEntry[]> {
  return apiClient.get<ApiResponse<SchoolDirectoryEntry[]>>('/public/schools', { params: { q } }).then(unwrap);
}

export function requestRegistrationCode(schoolId: number, phone: string): Promise<RegistrationSession> {
  return apiClient.post<ApiResponse<RegistrationSession>>(BASE, { schoolId, phone }).then(unwrap);
}

export function verifyRegistrationCode(token: string, code: string): Promise<MatchedStudent[]> {
  return apiClient
    .post<ApiResponse<{ students: MatchedStudent[] }>>(`${BASE}/verify`, { token, code })
    .then((response) => unwrap(response).students);
}

export function completeRegistration(request: CompleteRegistration): Promise<TokenResponse> {
  return apiClient.post<ApiResponse<TokenResponse>>(`${BASE}/complete`, request).then(unwrap);
}

export function askSchoolForHelp(message: ParentHelpMessage): Promise<void> {
  return apiClient.post<ApiResponse<unknown>>(`${BASE}/help`, message).then(() => undefined);
}

export function listParentHelpRequests(schoolId: number, page: number, size: number): Promise<PageResponse<ParentHelpRequest>> {
  return apiClient
    .get<ApiResponse<PageResponse<ParentHelpRequest>>>(`/schools/${schoolId}/parent-help-requests`, { params: { page, size } })
    .then(unwrap);
}

export function markParentHelpHandled(schoolId: number, requestId: number): Promise<ParentHelpRequest> {
  return apiClient
    .post<ApiResponse<ParentHelpRequest>>(`/schools/${schoolId}/parent-help-requests/${requestId}/handled`, {})
    .then(unwrap);
}
