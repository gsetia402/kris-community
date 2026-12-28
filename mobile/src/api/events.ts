import { api } from './client';
import { TournamentConfigInput } from './tournaments';

export interface CreateEventInput {
  title: string;
  description?: string;
  coverImageUrl?: string;
  type?: 'FREE' | 'PAID';
  price?: number;
  currency?: string;
  location?: string;
  destination?: string;
  latitude?: number;
  longitude?: number;
  destinationLatitude?: number;
  destinationLongitude?: number;
  startTime?: string;
  endTime?: string;
  maxAttendees?: number;
  status?: 'PUBLISHED' | 'DRAFT' | 'CANCELLED';
  tags?: string[];
  tournament?: TournamentConfigInput;
}

export const eventsApi = {
  list: (params?: Record<string, string>) => api.get('/events', { params }),
  get: (id: string) => api.get(`/events/${id}`),
  communityEvents: (communityId: string, params?: Record<string, string>) =>
    api.get(`/events/communities/${communityId}/events`, { params }),
  create: (communityId: string, data: CreateEventInput) =>
    api.post(`/events/communities/${communityId}/events`, data),
  update: (id: string, data: Partial<CreateEventInput>) =>
    api.patch(`/events/${id}`, data),
  delete: (id: string) => api.delete(`/events/${id}`),
  register: (id: string) => api.post(`/events/${id}/register`),
  cancel: (id: string, reason?: string) =>
    api.delete(`/events/${id}/register`, { data: reason ? { reason } : undefined }),
  setCoHost: (eventId: string, userId: string, isCoHost: boolean) =>
    api.patch(`/events/${eventId}/registrations/${userId}/co-host`, { isCoHost }),
  removeRegistration: (eventId: string, userId: string) =>
    api.delete(`/events/${eventId}/registrations/${userId}`),
};
