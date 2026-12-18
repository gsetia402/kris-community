import { api } from './client';

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  city?: string;
  interests?: string[];
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProfileUpdateInput {
  name?: string;
  handle?: string;
  bio?: string;
  avatarUrl?: string;
  phone?: string;
  ageGroup?: string;
  gender?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  interests?: string[];
}

export const authApi = {
  register: (data: RegisterInput) => api.post('/auth/register', data),
  login: (data: LoginInput) => api.post('/auth/login', data),
  getMe: () => api.get('/users/me'),
  updateMe: (data: ProfileUpdateInput) => api.patch('/users/me', data),
  myCommunities: () => api.get('/users/me/communities'),
};
