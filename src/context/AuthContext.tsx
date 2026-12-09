// src/context/AuthContext.tsx
// Provides authentication state to the entire application using Firebase Gmail Auth + Backend JWT.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthService, AuthUser } from '../services/authService';
import { TOKEN_STORAGE_KEY, onAuthExpired } from '../services/api';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<{ email: string }>;
  completeVerificationLogin: () => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUserLocally: (updates: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On app launch: check for stored JWT token and restore session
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

  const login = useCallback(async (email: string, password: string) => {
    const result = await AuthService.login(email, password);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    // Creates Firebase user and sends verification email; does NOT authenticate until verified
    return await AuthService.register(name, email, password);
  }, []);

  const completeVerificationLogin = useCallback(async (): Promise<boolean> => {
    const result = await AuthService.checkVerificationAndLogin();
    if (!result) return false;
    setToken(result.token);
    setUser(result.user);
    return true;
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    await AuthService.resendVerificationEmail();
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await AuthService.sendPasswordReset(email);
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
        completeVerificationLogin,
        resendVerificationEmail,
        sendPasswordReset,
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
