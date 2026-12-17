import { apiRequest } from './client';

export function formatKobo(kobo: string | number | null | undefined): string {
  if (kobo === null || kobo === undefined || kobo === '') return '₦0';
  try {
    const raw = typeof kobo === 'number' ? Math.trunc(kobo) : Number(BigInt(kobo));
    const naira = Math.round(raw / 100);
    return `₦${naira.toLocaleString('en-NG')}`;
  } catch {
    return '₦0';
  }
}

export function nairaToKoboString(naira: number): string {
  const safe = Math.max(0, Math.round(naira));
  return String(safe * 100);
}

export interface ApiQuoteVersion {
  id: string;
  version: number;
  totalKobo: string;
  scope: string;
  breakdown: {
    labourKobo: string;
    materialsKobo: string;
    materialsIncluded: boolean;
  } | null;
  inclusions: string | null;
  exclusions: string | null;
  needsInspection: boolean;
  inspectionFeeKobo: string | null;
  estimatedDays: number | null;
  startAt: string | null;
  validUntil: string;
  reason: string | null;
  createdAt: string;
}

export interface ApiQuote {
  id: string;
  requestId: string;
  artisanId: string;
  status:
    | 'DRAFT'
    | 'SUBMITTED'
    | 'UPDATED'
    | 'ACCEPTED'
    | 'DECLINED'
    | 'EXPIRED'
    | 'WITHDRAWN'
    | 'SUPERSEDED';
  currentVersion: number;
  createdAt: string;
  commissionBps: number;
  estimatedCommissionKobo: string;
  estimatedArtisanNetKobo: string;
  latestVersion: ApiQuoteVersion | null;
  versions: ApiQuoteVersion[];
  artisan: {
    id: string;
    displayName: string;
    photoUrl: string | null;
    yearsExperience: number | null;
    ratingAvg: number;
    ratingCount: number;
    completedJobs: number;
    available: boolean;
    approved: boolean;
    contactVerified: boolean;
  };
  request?: {
    id: string;
    title: string;
    status: string;
    urgency: string;
    expiresAt: string | null;
    category: { id: string; name: string; slug: string; icon: string | null };
    area: { id: string; name: string; slug: string; city: string };
  };
}

export interface ApiChangeOrder {
  id: string;
  jobId: string;
  proposedById: string;
  deltaKobo: string;
  description: string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  respondedById: string | null;
  respondedAt: string | null;
  responseNote: string | null;
  createdAt: string;
}

export interface ApiJobEvent {
  id: string;
  jobId: string;
  fromStatus: string | null;
  toStatus: string;
  actorId: string | null;
  note: string | null;
  createdAt: string;
}

export interface ApiJob {
  id: string;
  requestId: string;
  artisanId: string;
  quoteVersionId: string;
  status: string;
  agreedTotalKobo: string;
  commissionBps: number;
  commissionKobo: string;
  artisanNetKobo: string;
  scheduledAt: string | null;
  completionNote: string | null;
  completionMedia: Array<{
    mediaAssetId: string;
    url: string;
    signedUrl: string;
  }>;
  completedAt: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  serviceAddress: {
    addressLine: string;
    lat: number | null;
    lng: number | null;
    area: { id: string; name: string; slug: string; city: string };
  };
  request: {
    id: string;
    title: string;
    description: string;
    urgency: string;
    category: { id: string; name: string; slug: string; icon: string | null };
    media: Array<{
      id: string;
      mediaAssetId: string | null;
      url: string;
      signedUrl: string;
      kind: string;
    }>;
  };
  customer: {
    id: string;
    fullName: string;
    photoUrl: string | null;
    contactVerified: boolean;
  };
  artisan: {
    id: string;
    displayName: string;
    photoUrl: string | null;
    yearsExperience: number | null;
    ratingAvg: number;
    ratingCount: number;
    completedJobs: number;
    contactVerified: boolean;
  };
  events: ApiJobEvent[];
  changeOrders: ApiChangeOrder[];
}

export const quotesApi = {
  async create(
    requestId: string,
    data: {
      totalKobo: string;
      labourKobo?: string;
      materialsKobo?: string;
      materialsIncluded?: boolean;
      scope: string;
      inclusions?: string;
      exclusions?: string;
      needsInspection?: boolean;
      inspectionFeeKobo?: string;
      estimatedDays?: number;
      startAt?: string;
      validHours?: number;
    },
  ): Promise<ApiQuote> {
    const res = await apiRequest<{ quote: ApiQuote }>(
      `/requests/${encodeURIComponent(requestId)}/quotes`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(data),
      },
    );
    return res.quote;
  },

  async revise(
    quoteId: string,
    data: {
      totalKobo: string;
      labourKobo?: string;
      materialsKobo?: string;
      materialsIncluded?: boolean;
      scope: string;
      inclusions?: string;
      exclusions?: string;
      needsInspection?: boolean;
      inspectionFeeKobo?: string;
      estimatedDays?: number;
      startAt?: string;
      validHours?: number;
      reason?: string;
    },
  ): Promise<ApiQuote> {
    const res = await apiRequest<{ quote: ApiQuote }>(
      `/quotes/${encodeURIComponent(quoteId)}`,
      {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify(data),
      },
    );
    return res.quote;
  },

  async withdraw(quoteId: string, reason?: string): Promise<ApiQuote> {
    const res = await apiRequest<{ quote: ApiQuote }>(
      `/quotes/${encodeURIComponent(quoteId)}/withdraw`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(reason ? { reason } : {}),
      },
    );
    return res.quote;
  },

  async listForRequest(requestId: string): Promise<{
    quotes: ApiQuote[];
    meta: { requestId: string; requestStatus: string; total: number; commissionBps: number };
  }> {
    return apiRequest(`/requests/${encodeURIComponent(requestId)}/quotes`, {
      auth: true,
    });
  },

  async listMine(): Promise<ApiQuote[]> {
    const res = await apiRequest<{ quotes: ApiQuote[] }>('/quotes/mine', {
      auth: true,
    });
    return res.quotes;
  },
};

export const jobsApi = {
  async acceptQuote(
    quoteId: string,
    expectedVersion?: number,
  ): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/quotes/${encodeURIComponent(quoteId)}/accept`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(
          expectedVersion !== undefined ? { expectedVersion } : {},
        ),
      },
    );
    return res.job;
  },

  async listMine(params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ jobs: ApiJob[]; meta: { total: number } }> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest(`/jobs/mine${q ? `?${q}` : ''}`, { auth: true });
  },

  async getById(jobId: string): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/jobs/${encodeURIComponent(jobId)}`,
      { auth: true },
    );
    return res.job;
  },

  async confirm(
    jobId: string,
    data?: { scheduledAt?: string; note?: string },
  ): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/jobs/${encodeURIComponent(jobId)}/confirm`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(data ?? {}),
      },
    );
    return res.job;
  },

  async decline(jobId: string, reason: string): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/jobs/${encodeURIComponent(jobId)}/decline`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ reason }),
      },
    );
    return res.job;
  },

  async start(jobId: string, note?: string): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/jobs/${encodeURIComponent(jobId)}/start`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(note ? { note } : {}),
      },
    );
    return res.job;
  },

  async submitCompletion(
    jobId: string,
    data?: { note?: string; completionMediaIds?: string[] },
  ): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/jobs/${encodeURIComponent(jobId)}/complete`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(data ?? {}),
      },
    );
    return res.job;
  },

  async confirmCompletion(jobId: string, note?: string): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/jobs/${encodeURIComponent(jobId)}/confirm-completion`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(note ? { note } : {}),
      },
    );
    return res.job;
  },

  async cancel(jobId: string, reason: string): Promise<ApiJob> {
    const res = await apiRequest<{ job: ApiJob }>(
      `/jobs/${encodeURIComponent(jobId)}/cancel`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ reason }),
      },
    );
    return res.job;
  },

  async createChangeOrder(
    jobId: string,
    data: { deltaKobo: string; description: string; reason?: string },
  ): Promise<ApiChangeOrder> {
    const res = await apiRequest<{ changeOrder: ApiChangeOrder }>(
      `/jobs/${encodeURIComponent(jobId)}/change-orders`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(data),
      },
    );
    return res.changeOrder;
  },

  async respondChangeOrder(
    changeOrderId: string,
    decision: 'APPROVE' | 'REJECT',
    note?: string,
  ): Promise<{ changeOrder: ApiChangeOrder; job: ApiJob }> {
    return apiRequest(
      `/change-orders/${encodeURIComponent(changeOrderId)}/respond`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ decision, ...(note ? { note } : {}) }),
      },
    );
  },
};
