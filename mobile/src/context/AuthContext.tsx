import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { setAuthToken, API_BASE_URL } from '../api/client';
import { authApi } from '../api/auth';

WebBrowser.maybeCompleteAuthSession();

interface User {
  id: string;
  email: string;
  name: string;
  handle?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  ageGroup?: string | null;
  gender?: string | null;
  city?: string | null;
  interests?: any[];
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  needsProfileCompletion: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setToken: (token: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadToken();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    async function handleIncomingUrl(url: string | null) {
      if (!url) return;
      const parsed = Linking.parse(url);
      const oauthToken = typeof parsed.queryParams?.token === 'string' ? parsed.queryParams.token : null;
      if (oauthToken) {
        WebBrowser.dismissBrowser();
        await setToken(oauthToken);
      }
    }

    Linking.getInitialURL().then(handleIncomingUrl).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => {
      handleIncomingUrl(url);
    });
    return () => sub.remove();
  }, []);

  async function loadToken() {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const oauthToken = params.get('token');
        if (oauthToken) {
          params.delete('token');
          params.delete('google_error');
          const cleanSearch = params.toString();
          const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
          window.history.replaceState({}, '', cleanUrl);
          await setToken(oauthToken);
          return;
        }
      }

      const stored = await AsyncStorage.getItem('kris_token');
      if (stored) {
        await setToken(stored);
      } else {
        setIsLoading(false);
      }
    } catch {
      setIsLoading(false);
    }
  }

  async function setToken(t: string) {
    await setAuthToken(t);
    setTokenState(t);
    try {
      const { data } = await authApi.getMe();
      setUser(data.user);
      if (data.token) {
        await setAuthToken(data.token);
        setTokenState(data.token);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(email: string, password: string) {
    const { data } = await authApi.login({ email, password });
    await setToken(data.token);
  }

  async function register(data: any) {
    const { data: res } = await authApi.register(data);
    await setToken(res.token);
  }

  async function signInWithGoogle(): Promise<boolean> {
    const base = API_BASE_URL.replace(/\/$/, '');

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const redirectUrl = `${window.location.origin}${window.location.pathname}`;
      const startUrl = `${base}/auth/google/start?redirect=${encodeURIComponent(redirectUrl)}`;
      window.location.href = startUrl;
      return false;
    }

    const redirectUrl = Linking.createURL('auth-callback');
    const startUrl = `${base}/auth/google/start?redirect=${encodeURIComponent(redirectUrl)}`;
    const result = await WebBrowser.openAuthSessionAsync(startUrl, redirectUrl);

    if (result.type !== 'success' || !result.url) {
      return false;
    }

    const parsed = Linking.parse(result.url);
    const oauthError = typeof parsed.queryParams?.google_error === 'string' ? parsed.queryParams.google_error : null;
    if (oauthError) {
      throw new Error(oauthError);
    }

    const oauthToken = typeof parsed.queryParams?.token === 'string' ? parsed.queryParams.token : null;
    if (!oauthToken) {
      throw new Error('Google sign-in did not return a token');
    }

    await setToken(oauthToken);
    return true;
  }

  async function logout() {
    await setAuthToken(null);
    setTokenState(null);
    setUser(null);
  }

  async function refresh() {
    try {
      const { data } = await authApi.getMe();
      setUser(data.user);
      if (data.token) {
        await setAuthToken(data.token);
        setTokenState(data.token);
      }
    } catch {
      setUser(null);
    }
  }

  const needsProfileCompletion = Boolean(
    user &&
      (!user.name?.trim() ||
        !user.phone?.trim() ||
        !user.ageGroup?.trim() ||
        !user.gender?.trim())
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        needsProfileCompletion,
        login,
        register,
        signInWithGoogle,
        logout,
        refresh,
        setToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
