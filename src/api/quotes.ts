import { apiRequest } from './client';
import type { ApiJobDispute } from './disputes';

/**
 * Lossless BigInt kobo -> Naira string formatter (never converts BigInt to JS Number).
 * Examples: "4100000" -> "₦41,000", "4100050" -> "₦41,000.50", "-500000" -> "-₦5,000"
 */
export function formatKobo(kobo: string | bigint | number | null | undefined): string {
  if (kobo === null || kobo === undefined || kobo === '') return '₦0';
  try {
    const raw =
      typeof kobo === 'bigint'
        ? kobo
        : typeof kobo === 'number'
        ? BigInt(Math.trunc(kobo))
        : BigInt(String(kobo).trim());
    const neg = raw < 0n;
    const abs = neg ? -raw : raw;
    const nairaPart = abs / 100n;
    const koboPart = abs % 100n;
    const grouped = nairaPart.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const frac = koboPart > 0n ? `.${koboPart.toString().padStart(2, '0')}` : '';
    return `${neg ? '−' : ''}₦${grouped}${frac}`;
  } catch {
    return '₦0';
  }
}

export function formatSignedDeltaKobo(kobo: string | bigint | null | undefined): string {
  if (kobo === null || kobo === undefined || kobo === '') return '₦0';
  try {
    const raw = typeof kobo === 'bigint' ? kobo : BigInt(String(kobo).trim());
    if (raw > 0n) return `+${formatKobo(raw)}`;
    return formatKobo(raw);
  } catch {
    return '₦0';
  }
}

/** Parses whole-Naira digit string into lossless BigInt kobo (no floating-point math). */
export function parseNairaInputToKobo(input: string): bigint {
  const digits = String(input ?? '').replace(/\D/g, '');
  if (!digits) return 0n;
  return BigInt(digits) * 100n;
}

/** Exact BigInt commission preview matching backend MoneyCalculationService (floor bps/10000). */
export function computeCommissionPreviewKobo(
  grossKobo: bigint,
  commissionBps = 1000,
): { commissionKobo: bigint; artisanNetKobo: bigint } {
  const safeGross = grossKobo < 0n ? 0n : grossKobo;
  const bps = BigInt(Math.max(0, Math.min(5000, Math.trunc(commissionBps))));
  const commissionKobo = (safeGross * bps) / 10_000n;
  return {
    commissionKobo,
    artisanNetKobo: safeGross - commissionKobo,
  };
}

export function nairaToKoboString(naira: number): string {
  const safe = Math.max(0, Math.round(naira));
  return (BigInt(safe) * 100n).toString();
}

export interface ApiQuoteVersion {
  id: string;
  version: number;
  labourKobo?: string;
  materialsKobo?: string;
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
  isExpired?: boolean;
  reason: string | null;
  createdById?: string | null;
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
  previousTotalKobo?: string | null;
  deltaKobo: string;
  proposedTotalKobo?: string | null;
  description: string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED';
  expiresAt?: string | null;
  respondedById: string | null;
  respondedAt: string | null;
  responseNote: string | null;
  createdAt: string;
}

export interface ApiJobEvent {
  id: string;
  jobId: string;
  eventType?: string;
  fromStatus: string | null;
  toStatus: string;
  actorId: string | null;
  actorRole?: string | null;
  note: string | null;
  createdAt: string;
}

export interface ApiJobCompletion {
  id: string;
  submittedById: string;
  note: string | null;
  supersededAt: string | null;
  supersededReason: string | null;
  createdAt: string;
  media: Array<{
    mediaAssetId: string;
    url: string;
    signedUrl: string;
  }>;
}

export interface ApiJob {
  id: string;
  requestId: string;
  artisanId: string;
  acceptedQuoteId?: string | null;
  quoteVersionId: string;
  status: string;
  originalAgreedTotalKobo?: string;
  agreedLabourKobo?: string | null;
  agreedMaterialsKobo?: string | null;
  approvedChangeOrderTotalKobo?: string;
  agreedTotalKobo: string;
  finalAgreedTotalKobo?: string;
  commissionBps: number;
  commissionKobo: string;
  artisanNetKobo: string;
  scheduledAt: string | null;
  confirmedAt?: string | null;
  confirmDeadlineAt?: string | null;
  completionNote: string | null;
  completionMedia: Array<{
    mediaAssetId: string;
    url: string;
    signedUrl: string;
  }>;
  completions?: ApiJobCompletion[];
  completedAt: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  serviceAddress: {
    addressMasked?: boolean;
    addressLine: string | null;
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
  review?: {
    id: string;
    rating: number;
    tags: string[];
    comment: string | null;
    createdAt: string;
  } | null;
  disputes?: ApiJobDispute[];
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
  ): Promise<{
    changeOrder: ApiChangeOrder;
    job: ApiJob;
    returnedToInProgress?: boolean;
  }> {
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
