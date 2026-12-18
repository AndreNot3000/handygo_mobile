import { apiRequest } from './client';

export interface ApiReview {
  id: string;
  jobId: string;
  rating: number;
  tags: string[];
  comment: string | null;
  authorName: string;
  authorPhotoUrl: string | null;
  jobTitle: string;
  categoryName: string;
  areaName: string;
  verifiedJob: boolean;
  createdAt: string;
}

export interface ApiArtisanReviewsResponse {
  reviews: ApiReview[];
  summary: {
    ratingAvg: number;
    ratingCount: number;
    completedJobs: number;
    breakdown: Record<number, number>;
  };
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const reviewsApi = {
  async submit(
    jobId: string,
    data: { rating: number; tags?: string[]; comment?: string },
  ): Promise<{
    review: ApiReview;
    artisanStats: {
      ratingAvg: number;
      ratingCount: number;
      completedJobs: number;
    };
  }> {
    return apiRequest(`/jobs/${encodeURIComponent(jobId)}/review`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(data),
    });
  },

  async listForArtisan(
    artisanId: string,
    params?: { page?: number; limit?: number },
  ): Promise<ApiArtisanReviewsResponse> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest(
      `/artisans/${encodeURIComponent(artisanId)}/reviews${q ? `?${q}` : ''}`,
    );
  },
};
