import { api } from './client';

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  sortOrder: number;
}

export const categoriesApi = {
  list: () => api.get<{ categories: Category[] }>('/categories'),
};
