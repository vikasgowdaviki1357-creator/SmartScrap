// src/services/authService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { getFirebaseAuth } from '../config/firebase';
import api, { TOKEN_STORAGE_KEY } from './api';
import { UserProfile } from '../types';

export interface AuthUser {
  _id: string;
  firebaseUid?: string;
  name: string;
  email: string;
  emailVerified: boolean;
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

export class EmailNotVerifiedError extends Error {
  email: string;
  constructor(email: string, message = 'Please verify your Gmail address before logging in.') {
    super(message);
    this.name = 'EmailNotVerifiedError';
    this.email = email;
  }
}

const mapFirebaseError = (err: any): string => {
  const code = err?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this Gmail address already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid Gmail / email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid Gmail address or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
};

const exchangeFirebaseTokenForJwt = async (
  firebaseUser: FirebaseUser,
  name?: string
): Promise<AuthResponse> => {
  const idToken = await firebaseUser.getIdToken(true);
  const { data } = await api.post('/auth/firebase-login', {
    idToken,
    name: name || firebaseUser.displayName || undefined,
  });
  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, data.token);
  return { token: data.token, user: data.user };
};

export const AuthService = {
  /**
   * Registers a user in Firebase Auth, sets displayName, and sends a verification email.
   * Does NOT issue a backend JWT until the email is verified.
   */
  async register(name: string, email: string, password: string): Promise<{ email: string }> {
    const auth = getFirebaseAuth();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      if (name.trim()) {
        await updateProfile(credential.user, { displayName: name.trim() });
      }
      await sendEmailVerification(credential.user);
      return { email: credential.user.email || normalizedEmail };
    } catch (err: any) {
      throw new Error(mapFirebaseError(err));
    }
  },

  /**
   * Signs in with Firebase Auth. Blocks unverified users with EmailNotVerifiedError.
   * For verified users, exchanges the Firebase ID token for a backend JWT.
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    const auth = getFirebaseAuth();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      await reload(credential.user);

      if (!credential.user.emailVerified) {
        throw new EmailNotVerifiedError(credential.user.email || normalizedEmail);
      }

      return await exchangeFirebaseTokenForJwt(credential.user);
    } catch (err: any) {
      if (err instanceof EmailNotVerifiedError) {
        throw err;
      }
      if (err?.code) {
        throw new Error(mapFirebaseError(err));
      }
      throw err;
    }
  },

  /**
   * Reloads current Firebase user and, if verified, completes backend JWT login.
   */
  async checkVerificationAndLogin(): Promise<AuthResponse | null> {
    const auth = getFirebaseAuth();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No active registration session found. Please login again.');
    }
    await reload(currentUser);
    if (!currentUser.emailVerified) {
      return null;
    }
    return await exchangeFirebaseTokenForJwt(currentUser);
  },

  /**
   * Resends the Firebase email verification link to the current pending user.
   */
  async resendVerificationEmail(): Promise<void> {
    const auth = getFirebaseAuth();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No pending user session found. Please login with your Gmail and password first.');
    }
    try {
      await reload(currentUser);
      if (currentUser.emailVerified) {
        return;
      }
      await sendEmailVerification(currentUser);
    } catch (err: any) {
      throw new Error(mapFirebaseError(err));
    }
  },

  /**
   * Sends a Firebase password reset email.
   */
  async sendPasswordReset(email: string): Promise<void> {
    const auth = getFirebaseAuth();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
    } catch (err: any) {
      throw new Error(mapFirebaseError(err));
    }
  },

  getPendingFirebaseEmail(): string | null {
    try {
      return getFirebaseAuth().currentUser?.email || null;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    try {
      const auth = getFirebaseAuth();
      await signOut(auth);
    } catch (_) {
      /* ignore if Firebase is not configured or already signed out */
    }
    try {
      await api.post('/auth/logout');
    } catch (_) {
      /* ignore network error on logout */
    }
  },

  async getMe(): Promise<AuthUser> {
    const { data } = await api.get('/auth/me');
    return data.user;
  },

  async getStoredToken(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  },
};
