import { apiRequest } from './client';

export interface ApiCategoryQuestion {
  id: string;
  fieldKey: string;
  label: string;
  description: string | null;
  inputType: 'TEXT' | 'NUMBER' | 'SELECT' | 'MULTI_SELECT' | 'BOOLEAN';
  required: boolean;
  options: string[] | null;
  validation: Record<string, unknown> | null;
  displayOrder: number;
  version: number;
}

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon: string | null;
  displayOrder?: number;
  questions?: ApiCategoryQuestion[];
  activeArtisanCount?: number;
}

export interface ApiServiceArea {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  city: string;
  lat: number | null;
  lng: number | null;
  parentId?: string | null;
  displayOrder?: number;
}

export interface ApiProfile {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  photoUrl: string | null;
  role: 'CUSTOMER' | 'ARTISAN' | 'ADMIN';
  status: string;
  phoneVerifiedAt: string | null;
  emailVerifiedAt: string | null;
  createdAt: string;
  preferredArea: ApiServiceArea | null;
  artisan: {
    id: string;
    displayName: string;
    bio: string | null;
    photoUrl: string | null;
    yearsExperience: number | null;
    skills: string[];
    portfolioUrls: string[];
    workingDays: string[];
    workingHours: string | null;
    timezone?: string;
    status: string;
    available: boolean;
    rejectionReason: string | null;
    submittedAt: string | null;
    reviewedAt: string | null;
    ratingAvg: number;
    ratingCount: number;
    completedJobs: number;
    categories: ApiCategory[];
    areas: ApiServiceArea[];
  } | null;
}

export const taxonomyApi = {
  async getCategories(): Promise<ApiCategory[]> {
    const res = await apiRequest<{ categories: ApiCategory[] }>('/categories');
    return res.categories;
  },

  async getServiceAreas(city = 'Ibadan'): Promise<ApiServiceArea[]> {
    const q = city ? `?city=${encodeURIComponent(city)}` : '';
    const res = await apiRequest<{ areas: ApiServiceArea[] }>(`/service-areas${q}`);
    return res.areas;
  },
};

export const profilesApi = {
  async getMe(): Promise<ApiProfile> {
    const res = await apiRequest<{ profile: ApiProfile }>('/profiles/me', {
      auth: true,
    });
    return res.profile;
  },

  async updateMe(data: {
    fullName?: string;
    photoUrl?: string | null;
    photoMediaId?: string | null;
    preferredAreaId?: string | null;
  }): Promise<ApiProfile> {
    const res = await apiRequest<{ profile: ApiProfile }>('/profiles/me', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(data),
    });
    return res.profile;
  },

  async upsertArtisanProfile(data: {
    displayName: string;
    bio?: string;
    photoUrl?: string;
    yearsExperience?: number;
    skills?: string[];
    portfolioUrls?: string[];
    workingDays?: string[];
    workingHours?: string;
    categoryIds: string[];
    areaIds: string[];
    submitForReview?: boolean;
  }): Promise<ApiProfile> {
    const res = await apiRequest<{ profile: ApiProfile; reReviewTriggered?: boolean }>(
      '/artisans/profile',
      {
        method: 'PUT',
        auth: true,
        body: JSON.stringify(data),
      },
    );
    return res.profile;
  },

  async updateAvailability(data: {
    available: boolean;
    workingDays?: string[];
    workingHours?: string;
  }): Promise<{
    id: string;
    status: string;
    available: boolean;
    workingDays: string[];
    workingHours: string | null;
  }> {
    const res = await apiRequest<{ artisan: any }>('/artisans/availability', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(data),
    });
    return res.artisan;
  },
};
