import { api } from './client';

export const wishlistApi = {
  list: () => api.get('/wishlist'),
  addCommunity: (id: string) => api.post(`/wishlist/communities/${id}`),
  removeCommunity: (id: string) => api.delete(`/wishlist/communities/${id}`),
  addEvent: (id: string) => api.post(`/wishlist/events/${id}`),
  removeEvent: (id: string) => api.delete(`/wishlist/events/${id}`),
};
