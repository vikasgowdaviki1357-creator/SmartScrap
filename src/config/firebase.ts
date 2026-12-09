// src/config/firebase.ts
// Firebase Client SDK initialization for Expo / React Native.
// Reads configuration from EXPO_PUBLIC_FIREBASE_* environment variables (never hardcoded).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = (): boolean => {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
};

let appInstance: FirebaseApp | null = null;
let authInstance: FirebaseAuth.Auth | null = null;

export const getFirebaseApp = (): FirebaseApp => {
  console.log('GET FIREBASE APP CALLED:', {
  configured: isFirebaseConfigured(),
  apiKey: !!firebaseConfig.apiKey,
  projectId: !!firebaseConfig.projectId,
});
  if (appInstance) return appInstance;
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase is not configured. Please set EXPO_PUBLIC_FIREBASE_* variables in your .env file.'
    );
  }
  appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return appInstance;
};

export const getFirebaseAuth = (): FirebaseAuth.Auth => {
  if (authInstance) return authInstance;
  const app = getFirebaseApp();

  // Use React Native AsyncStorage persistence when available in the Firebase bundle
  const getRNPersistence = (FirebaseAuth as any).getReactNativePersistence;
  if (typeof getRNPersistence === 'function') {
    try {
      authInstance = FirebaseAuth.initializeAuth(app, {
        persistence: getRNPersistence(AsyncStorage),
      });
      return authInstance;
    } catch (_) {
      // Fallback to getAuth if initializeAuth was already called (e.g. Fast Refresh)
    }
  }

  authInstance = FirebaseAuth.getAuth(app);
  return authInstance;
};
console.log('FIREBASE CONFIG CHECK:', {
  apiKey: !!firebaseConfig.apiKey,
  authDomain: !!firebaseConfig.authDomain,
  projectId: !!firebaseConfig.projectId,
  storageBucket: !!firebaseConfig.storageBucket,
  messagingSenderId: !!firebaseConfig.messagingSenderId,
  appId: !!firebaseConfig.appId,
});