// src/context/AuthContext.tsx
// Provides authentication state to the entire application.
// Replaces the demo DEMO_USER with a real authenticated user from the backend.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthService, AuthUser } from '../services/authService';
import { TOKEN_STORAGE_KEY, onAuthExpired } from '../services/api';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  register: (name: string, phone: string, password: string, email?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUserLocally: (updates: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On app launch: check for stored token and restore session
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        if (storedToken) {
          setToken(storedToken);
          const me = await AuthService.getMe();
          setUser(me);
        }
      } catch (err) {
        // Token expired or invalid — clear it
        await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    restoreSession();

    // Listen for 401 session expirations across any API call
    const unsubscribe = onAuthExpired(() => {
      setToken(null);
      setUser(null);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (phone: string, password: string) => {
    const result = await AuthService.login(phone, password);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const register = useCallback(async (name: string, phone: string, password: string, email?: string) => {
    const result = await AuthService.register(name, phone, password, email);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const logout = useCallback(async () => {
    await AuthService.logout();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await AuthService.getMe();
      setUser(me);
    } catch (_) {
      // If refresh fails, do nothing — user stays logged in with cached data
    }
  }, []);

  const updateUserLocally = useCallback((updates: Partial<AuthUser>) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
        updateUserLocally,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

