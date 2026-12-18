import { Platform } from 'react-native';
import { apiRequest } from './client';

export interface ApiNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  entityType: 'JOB' | 'REQUEST' | 'QUOTE' | 'MESSAGE' | 'DISPUTE' | null;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface ApiNotificationPreferences {
  userId: string;
  marketingEnabled: boolean;
  productUpdatesEnabled: boolean;
  reviewRemindersEnabled: boolean;
  pushEnabled: boolean;
}

export const notificationsApi = {
  async list(params?: {
    unreadOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    notifications: ApiNotification[];
    unreadCount: number;
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const qs = new URLSearchParams();
    if (params?.unreadOnly) qs.set('unreadOnly', 'true');
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest(`/notifications${q ? `?${q}` : ''}`, { auth: true });
  },

  async markRead(notificationId: string): Promise<ApiNotification> {
    const res = await apiRequest<{ notification: ApiNotification }>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: 'PATCH', auth: true },
    );
    return res.notification;
  },

  async markAllRead(): Promise<{ markedCount: number }> {
    return apiRequest('/notifications/read-all', {
      method: 'POST',
      auth: true,
    });
  },

  async getPreferences(): Promise<{
    preferences: ApiNotificationPreferences;
    criticalAlertsAlwaysEnabled: boolean;
  }> {
    return apiRequest('/notifications/preferences', { auth: true });
  },

  async updatePreferences(
    patch: Partial<
      Pick<
        ApiNotificationPreferences,
        | 'marketingEnabled'
        | 'productUpdatesEnabled'
        | 'reviewRemindersEnabled'
        | 'pushEnabled'
      >
    >,
  ): Promise<{
    preferences: ApiNotificationPreferences;
    criticalAlertsAlwaysEnabled: boolean;
  }> {
    return apiRequest('/notifications/preferences', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(patch),
    });
  },

  async registerDeviceToken(token: string): Promise<void> {
    if (Platform.OS === 'web') return;
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    await apiRequest('/notifications/device-tokens', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ token, platform }),
    }).catch(() => {});
  },

  async deactivateAllDeviceTokens(): Promise<void> {
    await apiRequest('/notifications/device-tokens/deactivate-all', {
      method: 'POST',
      auth: true,
    }).catch(() => {});
  },
};
