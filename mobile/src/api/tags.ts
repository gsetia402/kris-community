import { api } from './client';

export const tagsApi = {
  search: (query: string) => api.get(`/tags?search=${encodeURIComponent(query)}`),
  list: () => api.get('/tags'),
  create: (name: string, icon?: string) => api.post('/tags', { name, icon }),
};
