import { apiRequest } from './client';

export interface ApiConversation {
  jobId: string;
  jobTitle: string;
  jobStatus: string;
  agreedTotalKobo: string;
  category: { name: string; slug: string; icon: string | null };
  area: { name: string; city: string };
  counterpart: {
    id: string;
    name: string;
    photoUrl: string | null;
    role: string;
  };
  unreadCount: number;
  canSend: boolean;
  lastActivityAt: string;
  lastMessage: {
    id: string;
    type: 'TEXT' | 'SYSTEM';
    body: string;
    senderId: string | null;
    createdAt: string;
  } | null;
}

export interface ApiMessage {
  id: string;
  jobId: string;
  type: 'TEXT' | 'SYSTEM';
  body: string;
  clientMessageId?: string | null;
  senderId: string | null;
  isMine: boolean;
  sender: {
    id: string;
    fullName: string;
    photoUrl: string | null;
    role: string;
  } | null;
  metadata: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface ApiChatJobContext {
  id: string;
  title: string;
  status: string;
  agreedTotalKobo: string;
  areaName: string;
  categoryName: string;
  counterpart: {
    id: string;
    name: string;
    photoUrl: string | null;
    role: string;
  };
  canSend: boolean;
}

export const messagesApi = {
  async listConversations(): Promise<{
    conversations: ApiConversation[];
    totalUnread: number;
  }> {
    return apiRequest('/conversations', { auth: true });
  },

  async listForJob(
    jobId: string,
    params?: {
      page?: number;
      limit?: number;
      after?: string;
      cursor?: string;
      before?: string;
    },
  ): Promise<{
    job: ApiChatJobContext;
    messages: ApiMessage[];
    meta: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasMore?: boolean;
      nextCursor?: string | null;
    };
  }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.after) qs.set('after', params.after);
    if (params?.cursor) qs.set('cursor', params.cursor);
    if (params?.before) qs.set('before', params.before);
    const q = qs.toString();
    return apiRequest(
      `/jobs/${encodeURIComponent(jobId)}/messages${q ? `?${q}` : ''}`,
      { auth: true },
    );
  },

  async send(
    jobId: string,
    body: string,
    clientMessageId?: string,
  ): Promise<ApiMessage> {
    const res = await apiRequest<{ message: ApiMessage }>(
      `/jobs/${encodeURIComponent(jobId)}/messages`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify({
          body,
          ...(clientMessageId ? { clientMessageId } : {}),
        }),
      },
    );
    return res.message;
  },
};
