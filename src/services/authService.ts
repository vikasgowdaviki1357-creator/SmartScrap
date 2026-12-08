// src/services/authService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { TOKEN_STORAGE_KEY } from './api';
import { UserProfile } from '../types';

export interface AuthUser {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  role: 'customer' | 'collector' | 'admin';
  savedAddresses: UserProfile['savedAddresses'];
  defaultUpiId: string;
  totalRecycledKg: number;
  totalEarningsRupees: number;
  impactTreesSaved: number;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const AuthService = {
  async register(name: string, phone: string, password: string, email?: string): Promise<AuthResponse> {
    const { data } = await api.post('/auth/register', { name, phone, password, email });
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    return { token: data.token, user: data.user };
  },

  async login(phone: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post('/auth/login', { phone, password });
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    return { token: data.token, user: data.user };
  },

  async logout(): Promise<void> {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    try { await api.post('/auth/logout'); } catch (_) { /* ignore network error on logout */ }
  },

  async getMe(): Promise<AuthUser> {
    const { data } = await api.get('/auth/me');
    return data.user;
  },

  async getStoredToken(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  },
};

