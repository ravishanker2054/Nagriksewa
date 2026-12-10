import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { apiUrl, parseJsonResponse } from '../lib/api';

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'content_editor'
  | 'service_operator'
  | 'customer';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  gender: string;
  address: string;
  dateOfBirth: string;
  occupationType: string;
  occupationDetailsJson: string;
  privacySettingsJson: string;
  hasPassword?: boolean;
  headline?: string;
  bio?: string;
  expertise?: string;
  isMentor?: boolean;
  officeName?: string;
  officeAddress?: string;
  partnerPosition?: string;
  clientsFound?: number;
  commissionFeeNpr?: number;
  workDoneCount?: number;
  isPartnerFeatured?: boolean;
  avatarUrl?: string;
  provinceId: number | null;
  districtId: number | null;
  municipalityId: number | null;
  preferredLanguage: string;
  role: UserRole;
  isActive: boolean;
  pscProfileJson?: string;
  deletionRequestedAt?: string | null;
}

export interface RegisterPayload {
  fullName: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  email: string;
  phone: string;
  occupationType: string;
  occupationDetailsJson: string;
  password: string;
  confirmPassword: string;
}

interface AuthContextValue {
  user: User | { uid: string; email: string; displayName: string } | null;
  profile: UserProfile | null;
  unreadNotifications: number;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (identifier: string, password: string) => Promise<void>;
  registerWithDetails: (payload: RegisterPayload) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | { uid: string; email: string; displayName: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);
  // Session token stays strictly in JS memory (never written to localStorage/sessionStorage)
  const tokenRef = useRef<string | null>(null);
  const isLocalSessionRef = useRef<boolean>(false);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
      let token = tokenRef.current;
      if (!isLocalSessionRef.current && auth.currentUser) {
        token = await auth.currentUser.getIdToken();
        tokenRef.current = token;
      }
      const headers = new Headers(init.headers || {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const target = typeof input === 'string' && input.startsWith('/api/') ? apiUrl(input) : input;
      return fetch(target, { ...init, headers });
    },
    []
  );

  const syncFirebaseProfile = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      if (!isLocalSessionRef.current) {
        tokenRef.current = null;
        setProfile(null);
        setUnreadNotifications(0);
      }
      setLoading(false);
      return;
    }
    try {
      isLocalSessionRef.current = false;
      const token = await firebaseUser.getIdToken();
      tokenRef.current = token;
      const res = await fetch(apiUrl('/api/me'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = res.ok
        ? await parseJsonResponse<{ profile: UserProfile; unreadNotifications?: number }>(res)
        : null;
      if (data?.profile) {
        setProfile(data.profile);
        setUnreadNotifications(data.unreadNotifications ?? 0);
      }
    } catch (err) {
      console.error('Failed to synchronize profile:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        isLocalSessionRef.current = false;
        setUser(fbUser);
        syncFirebaseProfile(fbUser);
      } else if (!isLocalSessionRef.current) {
        setUser(null);
        syncFirebaseProfile(null);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [syncFirebaseProfile]);

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    isLocalSessionRef.current = false;
    setUser(cred.user);
    await syncFirebaseProfile(cred.user);
  };

  const signInWithEmail = async (identifier: string, password: string) => {
    const res = await fetch(apiUrl('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const data = await parseJsonResponse<{
      token?: string;
      profile?: UserProfile;
      unreadNotifications?: number;
      error?: string;
    }>(res);
    if (!data) {
      throw new Error('Authentication server is unavailable in static preview mode.');
    }
    if (!res.ok || !data.token || !data.profile) {
      throw new Error(data.error || 'Unable to sign in.');
    }
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    isLocalSessionRef.current = true;
    tokenRef.current = data.token;
    setProfile(data.profile);
    setUnreadNotifications(data.unreadNotifications ?? 0);
    setUser({
      uid: data.profile.uid,
      email: data.profile.email,
      displayName: data.profile.fullName,
    });
  };

  const registerWithDetails = async (payload: RegisterPayload) => {
    const res = await fetch(apiUrl('/api/auth/register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonResponse<{
      token?: string;
      profile?: UserProfile;
      unreadNotifications?: number;
      error?: string;
    }>(res);
    if (!data) {
      throw new Error('Registration server is unavailable in static preview mode.');
    }
    if (!res.ok || !data.token || !data.profile) {
      throw new Error(data.error || 'Registration failed.');
    }
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    isLocalSessionRef.current = true;
    tokenRef.current = data.token;
    setProfile(data.profile);
    setUnreadNotifications(data.unreadNotifications ?? 0);
    setUser({
      uid: data.profile.uid,
      email: data.profile.email,
      displayName: data.profile.fullName,
    });
  };

  const signOut = async () => {
    isLocalSessionRef.current = false;
    tokenRef.current = null;
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    setUser(null);
    setProfile(null);
    setUnreadNotifications(0);
  };

  const refreshProfile = async () => {
    if (!isLocalSessionRef.current && auth.currentUser) {
      await syncFirebaseProfile(auth.currentUser);
      return;
    }
    if (isLocalSessionRef.current && tokenRef.current) {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setUnreadNotifications(data.unreadNotifications ?? 0);
        setUser({
          uid: data.profile.uid,
          email: data.profile.email,
          displayName: data.profile.fullName,
        });
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        unreadNotifications,
        loading,
        signInWithGoogle,
        signInWithEmail,
        registerWithDetails,
        signOut,
        refreshProfile,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
