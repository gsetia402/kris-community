import { api } from './client';

export interface CreateCommunityInput {
  name: string;
  description?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  purposes?: string[];
  city?: string;
  latitude?: number;
  longitude?: number;
  isPublic?: boolean;
  joinType?: 'OPEN' | 'APPROVAL_REQUIRED' | 'INVITE_ONLY';
  membershipType?: 'FREE' | 'PAID';
  membershipFee?: number;
  guidelines?: string;
  tags?: string[];
}

export const communitiesApi = {
  list: (params?: Record<string, string>) => api.get('/communities', { params }),
  checkName: (name: string, city?: string) =>
    api.get('/communities/check-name', { params: { name, city } }),
  get: (id: string) => api.get(`/communities/${id}`),
  create: (data: CreateCommunityInput) => api.post('/communities', data),
  update: (id: string, data: Partial<CreateCommunityInput>) => api.patch(`/communities/${id}`, data),
  delete: (id: string) => api.delete(`/communities/${id}`),
  join: (id: string) => api.post(`/communities/${id}/join`),
  leave: (id: string) => api.delete(`/communities/${id}/membership`),
  members: (id: string, params?: Record<string, string>) => api.get(`/communities/${id}/members`, { params }),
  removeMember: (id: string, userId: string) => api.delete(`/communities/${id}/members/${userId}`),
  media: (id: string) => api.get(`/communities/${id}/media`),
  addMedia: (id: string, url: string, caption?: string) => api.post(`/communities/${id}/media`, { url, caption }),
  deleteMedia: (id: string, mediaId: string) => api.delete(`/communities/${id}/media/${mediaId}`),
};
