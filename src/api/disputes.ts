import { apiRequest } from './client';

export interface ApiDisputeMedia {
  mediaAssetId: string;
  url: string;
  signedUrl: string;
}

export interface ApiJobDispute {
  id: string;
  jobId: string;
  openedById: string;
  reason: string;
  description: string;
  evidenceMedia: ApiDisputeMedia[];
  status: 'OPEN' | 'AWAITING_RESPONSE' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED' | 'CLOSED';
  responseDeadlineAt?: string | null;
  responseText: string | null;
  respondedById: string | null;
  respondedAt: string | null;
  responseMedia: ApiDisputeMedia[];
  outcome: string | null;
  resolutionNotes?: string | null;
  resolvedById: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  job?: {
    id: string;
    status: string;
    agreedTotalKobo: string;
    acceptedQuoteId: string | null;
    quoteVersionId: string;
    title: string;
    category: { name: string; slug: string };
    area: { name: string; city: string };
    customer: { id: string; fullName: string; photoUrl: string | null };
    artisan: { id: string; userId: string; displayName: string; photoUrl: string | null };
    messageCount: number;
    eventCount: number;
  };
}

export interface ApiSafetyReport {
  id: string;
  reporterId: string;
  targetType: 'USER' | 'MESSAGE' | 'REVIEW' | 'JOB';
  targetId: string;
  reason: string;
  description: string;
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export const disputesApi = {
  async open(
    jobId: string,
    payload: {
      reason: string;
      description: string;
      evidenceMediaIds?: string[];
    },
  ): Promise<ApiJobDispute> {
    const res = await apiRequest<{ dispute: ApiJobDispute }>(
      `/jobs/${encodeURIComponent(jobId)}/disputes`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      },
    );
    return res.dispute;
  },

  async listMine(): Promise<ApiJobDispute[]> {
    const res = await apiRequest<{ disputes: ApiJobDispute[] }>('/disputes/mine', {
      auth: true,
    });
    return res.disputes;
  },

  async getById(disputeId: string): Promise<ApiJobDispute> {
    const res = await apiRequest<{ dispute: ApiJobDispute }>(
      `/disputes/${encodeURIComponent(disputeId)}`,
      { auth: true },
    );
    return res.dispute;
  },

  async respond(
    disputeId: string,
    payload: {
      responseText: string;
      responseMediaIds?: string[];
    },
  ): Promise<ApiJobDispute> {
    const res = await apiRequest<{ dispute: ApiJobDispute }>(
      `/disputes/${encodeURIComponent(disputeId)}/respond`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      },
    );
    return res.dispute;
  },

  async submitSafetyReport(payload: {
    targetType: 'USER' | 'MESSAGE' | 'REVIEW' | 'JOB';
    targetId: string;
    reason: string;
    description: string;
  }): Promise<ApiSafetyReport> {
    const res = await apiRequest<{ report: ApiSafetyReport }>('/reports', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    });
    return res.report;
  },

  async listMySafetyReports(): Promise<ApiSafetyReport[]> {
    const res = await apiRequest<{ reports: ApiSafetyReport[] }>('/reports/mine', {
      auth: true,
    });
    return res.reports;
  },
};
