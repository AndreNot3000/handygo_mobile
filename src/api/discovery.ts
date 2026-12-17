import { apiRequest } from './client';
import { ApiCategory, ApiServiceArea } from './profiles';
import { storage } from './storage';

export interface ApiDiscoveredArtisan {
  id: string;
  displayName: string;
  bio: string | null;
  photoUrl: string | null;
  yearsExperience: number | null;
  skills: string[];
  portfolioUrls: string[];
  workingDays: string[];
  workingHours: string | null;
  timezone: string;
  available: boolean;
  approved: boolean;
  contactVerified: boolean;
  ratingAvg: number;
  ratingCount: number;
  completedJobs: number;
  categories: Pick<ApiCategory, 'id' | 'name' | 'slug' | 'icon'>[];
  areas: Pick<ApiServiceArea, 'id' | 'name' | 'slug' | 'city'>[];
  matchReason: {
    matchedCategory: { id: string; name: string; slug: string } | null;
    matchedSkills: string[];
    servedArea: { id: string; name: string; slug: string } | null;
    distanceKm: number | null;
    summary: string;
  };
}

export interface ApiPublicArtisan {
  id: string;
  displayName: string;
  bio: string | null;
  photoUrl: string | null;
  yearsExperience: number | null;
  skills: string[];
  portfolioUrls: string[];
  workingDays: string[];
  workingHours: string | null;
  timezone: string;
  available: boolean;
  approved: boolean;
  contactVerified: boolean;
  ratingAvg: number;
  ratingCount: number;
  completedJobs: number;
  categories: Pick<ApiCategory, 'id' | 'name' | 'slug' | 'icon'>[];
  areas: Pick<ApiServiceArea, 'id' | 'name' | 'slug' | 'city'>[];
  recentReviews: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    authorName: string;
  }[];
}

export interface ApiJobRequestMedia {
  id: string;
  mediaAssetId: string | null;
  url: string;
  signedUrl: string;
  kind: string;
}

export interface ApiQuestionSnapshot {
  id: string;
  fieldKey: string;
  label: string;
  inputType: string;
  version: number;
}

export interface ApiCustomerRequest {
  id: string;
  title: string;
  description: string;
  categoryAnswers: Record<string, unknown> | null;
  categoryQuestionSnapshot?: ApiQuestionSnapshot[] | null;
  dispatchMode?: 'MARKETPLACE' | 'DIRECT';
  urgency: 'URGENT' | 'SOON' | 'FLEXIBLE';
  preferredAt: string | null;
  status: string;
  addressMasked: boolean;
  addressLine?: string;
  lat?: number | null;
  lng?: number | null;
  targetArtisanId: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  category: Pick<ApiCategory, 'id' | 'name' | 'slug' | 'icon'>;
  area: Pick<ApiServiceArea, 'id' | 'name' | 'slug' | 'city'>;
  media: ApiJobRequestMedia[];
  quoteCount: number;
  jobId: string | null;
}

export interface ApiArtisanMatchingRequest {
  id: string;
  title: string;
  description: string;
  categoryAnswers: Record<string, unknown> | null;
  categoryQuestionSnapshot?: ApiQuestionSnapshot[] | null;
  dispatchMode?: 'MARKETPLACE' | 'DIRECT';
  urgency: 'URGENT' | 'SOON' | 'FLEXIBLE';
  preferredAt: string | null;
  status: string;
  addressMasked: boolean;
  addressLine?: string;
  isDirectRequest: boolean;
  expiresAt: string | null;
  createdAt: string;
  category: Pick<ApiCategory, 'id' | 'name' | 'slug' | 'icon'>;
  area: Pick<ApiServiceArea, 'id' | 'name' | 'slug' | 'city'>;
  customer: {
    firstName: string;
    photoUrl: string | null;
    contactVerified: boolean;
  };
  media: ApiJobRequestMedia[];
  quoteCount: number;
  myQuoteId: string | null;
  myQuoteStatus: string | null;
  skipped: boolean;
}

export const discoveryApi = {
  async searchArtisans(params?: {
    q?: string;
    categoryId?: string;
    categorySlug?: string;
    areaId?: string;
    areaSlug?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    availableOnly?: boolean;
    minRating?: number;
    sort?: 'recommended' | 'distance' | 'rating' | 'experience' | 'jobs';
    page?: number;
    limit?: number;
  }): Promise<{
    artisans: ApiDiscoveredArtisan[];
    meta: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      sort: string;
      query: string | null;
      resolvedCategorySlugs: string[];
    };
  }> {
    const qs = new URLSearchParams();
    if (params?.q?.trim()) qs.set('q', params.q.trim());
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.categorySlug) qs.set('categorySlug', params.categorySlug);
    if (params?.areaId) qs.set('areaId', params.areaId);
    if (params?.areaSlug) qs.set('areaSlug', params.areaSlug);
    if (params?.lat !== undefined && params?.lng !== undefined) {
      qs.set('lat', String(params.lat));
      qs.set('lng', String(params.lng));
    }
    if (params?.radiusKm !== undefined) qs.set('radiusKm', String(params.radiusKm));
    if (params?.availableOnly) qs.set('availableOnly', 'true');
    if (params?.minRating !== undefined) qs.set('minRating', String(params.minRating));
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));

    const queryStr = qs.toString();
    return apiRequest(`/discovery/artisans${queryStr ? `?${queryStr}` : ''}`);
  },

  async getPublicArtisan(id: string): Promise<ApiPublicArtisan> {
    const res = await apiRequest<{ artisan: ApiPublicArtisan }>(
      `/artisans/${encodeURIComponent(id)}`,
    );
    return res.artisan;
  },
};

export const requestsApi = {
  async create(data: {
    categoryId: string;
    areaId: string;
    title: string;
    description: string;
    urgency?: 'URGENT' | 'SOON' | 'FLEXIBLE';
    preferredAt?: string;
    addressLine: string;
    lat?: number;
    lng?: number;
    dispatchMode?: 'MARKETPLACE' | 'DIRECT';
    targetArtisanId?: string;
    idempotencyKey?: string;
    categoryAnswers?: Record<string, unknown>;
    mediaAssetIds?: string[];
  }): Promise<ApiCustomerRequest> {
    const res = await apiRequest<{ request: ApiCustomerRequest }>('/requests', {
      method: 'POST',
      auth: true,
      headers: data.idempotencyKey
        ? { 'Idempotency-Key': data.idempotencyKey }
        : undefined,
      body: JSON.stringify(data),
    });
    return res.request;
  },

  async listMine(params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ requests: ApiCustomerRequest[]; meta: { total: number } }> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest(`/requests/mine${q ? `?${q}` : ''}`, { auth: true });
  },

  async listMatching(params?: {
    tab?: 'new' | 'quoted' | 'skipped' | 'all';
    sort?: 'newest' | 'urgent' | 'expiring';
    categoryId?: string;
    areaId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ requests: ApiArtisanMatchingRequest[]; meta: { total: number } }> {
    const qs = new URLSearchParams();
    if (params?.tab) qs.set('tab', params.tab);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.areaId) qs.set('areaId', params.areaId);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest(`/requests/matching${q ? `?${q}` : ''}`, { auth: true });
  },

  async getById(id: string): Promise<ApiCustomerRequest | ApiArtisanMatchingRequest> {
    const res = await apiRequest<{ request: any }>(
      `/requests/${encodeURIComponent(id)}`,
      { auth: true },
    );
    return res.request;
  },

  async cancel(id: string, reason?: string): Promise<ApiCustomerRequest> {
    const res = await apiRequest<{ request: ApiCustomerRequest }>(
      `/requests/${encodeURIComponent(id)}/cancel`,
      {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify(reason ? { reason } : {}),
      },
    );
    return res.request;
  },

  async skip(id: string, reason?: string): Promise<void> {
    await apiRequest(`/requests/${encodeURIComponent(id)}/skip`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(reason ? { reason } : {}),
    });
  },

  async restoreSkipped(id: string): Promise<void> {
    await apiRequest(`/requests/${encodeURIComponent(id)}/skip`, {
      method: 'DELETE',
      auth: true,
    });
  },
};

const savedKey = (userId: string) => `handygo_saved_artisans_${userId || 'anon'}`;

export const savedArtisansStore = {
  async getIds(userId: string): Promise<string[]> {
    const raw = await storage.getItem(savedKey(userId));
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  async toggle(userId: string, artisanId: string): Promise<boolean> {
    const ids = await this.getIds(userId);
    const exists = ids.includes(artisanId);
    const next = exists ? ids.filter(id => id !== artisanId) : [...ids, artisanId];
    await storage.setItem(savedKey(userId), JSON.stringify(next));
    return !exists;
  },
};
