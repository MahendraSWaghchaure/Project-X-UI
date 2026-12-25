import { apiClient, unwrap } from '@/lib/apiClient';
import type { ApiResponse, PageResponse } from '@/types/api';

export interface NotificationRecord {
  id: number;
  channel: 'SMS' | 'EMAIL' | 'PUSH';
  templateKey: string;
  status: 'SENT' | 'SKIPPED_NOT_CONFIGURED' | 'FAILED';
  createdAt: string;
}

export type NotificationCategory = 'BUS' | 'ATTENDANCE' | 'PAYMENTS';

export function listMyNotifications(
  page = 0,
  size?: number,
  category?: NotificationCategory,
): Promise<PageResponse<NotificationRecord>> {
  return apiClient
    .get<ApiResponse<PageResponse<NotificationRecord>>>('/notifications/me', { params: { page, size, category } })
    .then(unwrap);
}
