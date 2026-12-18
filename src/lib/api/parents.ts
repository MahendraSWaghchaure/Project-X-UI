import { apiClient, unwrap } from '@/lib/apiClient';
import type { ApiResponse } from '@/types/api';
import type { Parent } from '@/types/people';

export interface InviteParentResponse {
  parentProfileId: number;
  email: string;
  inviteToken: string;
}

export function inviteParent(schoolId: number, email: string, phone?: string): Promise<InviteParentResponse> {
  return apiClient
    .post<ApiResponse<InviteParentResponse>>(`/schools/${schoolId}/parents/invitations`, { email, phone })
    .then(unwrap);
}

export function listParentsForSchool(schoolId: number): Promise<Parent[]> {
  return apiClient.get<ApiResponse<Parent[]>>(`/schools/${schoolId}/parents`).then(unwrap);
}

export function deactivateParent(schoolId: number, parentId: number): Promise<void> {
  return apiClient.delete<ApiResponse<void>>(`/schools/${schoolId}/parents/${parentId}`).then(unwrap);
}

export function getMyParentProfile(): Promise<Parent> {
  return apiClient.get<ApiResponse<Parent>>('/parents/me').then(unwrap);
}

export interface CompleteParentProfileRequest {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

export function completeMyParentProfile(request: CompleteParentProfileRequest): Promise<Parent> {
  return apiClient.patch<ApiResponse<Parent>>('/parents/me', request).then(unwrap);
}

/** Matches backend's `ParentController#uploadMyPhoto` - multipart field name must be `file`. */
export function uploadMyPhoto(file: File): Promise<Parent> {
  const formData = new FormData();
  formData.append('file', file);
  return apiClient.post<ApiResponse<Parent>>('/parents/me/photo', formData).then(unwrap);
}

export function removeMyPhoto(): Promise<Parent> {
  return apiClient.delete<ApiResponse<Parent>>('/parents/me/photo').then(unwrap);
}

/**
 * Raw photo bytes as a Blob, fetched through the authenticated axios client (never a bare
 * `<img src>` URL, since the endpoint requires the same Bearer token as every other request) -
 * the caller turns this into an object URL and revokes it when done.
 */
export function getMyPhotoBlob(): Promise<Blob> {
  return apiClient.get<Blob>('/parents/me/photo', { responseType: 'blob' }).then((res) => res.data);
}
