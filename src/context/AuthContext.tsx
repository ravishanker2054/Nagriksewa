import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getAuthCurrentUser,
  getFirebaseServices,
  type FirebaseUserLike as User,
} from '../lib/firebase';
import { apiUrl, parseJsonResponse } from '../lib/api';
import { syncCurrentUserToFirestore } from '../lib/firestoreUsers';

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
  dobBs?: string;
  accountDetailsCompleted?: boolean;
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
  authProvider?: string;
  loginCount?: number;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  activitySummary?: {
    serviceRequests: number;
    shopOrders: number;
    bookings: number;
  };
}

export interface RegisterPayload {
  fullName: string;
  gender: string;
  dateOfBirth?: string;
  dobBs?: string;
  provinceId?: number | null;
  accountDetailsCompleted?: boolean;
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
  unreadMessages: number;
  loading: boolean;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signInWithEmail: (identifier: string, password: string) => Promise<UserProfile>;
  registerWithDetails: (payload: RegisterPayload) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshUnreadMessages: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | { uid: string; email: string; displayName: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [loading, setLoading] = useState(true);
  // Session token stays strictly in JS memory (never written to localStorage/sessionStorage)
  const tokenRef = useRef<string | null>(null);
  const isLocalSessionRef = useRef<boolean>(false);
  const syncedSessionUidRef = useRef<string | null>(null);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
      let token = tokenRef.current;
      const currentUser = getAuthCurrentUser();
      if (!isLocalSessionRef.current && currentUser) {
        token = await currentUser.getIdToken();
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

  const syncFirebaseProfile = useCallback(
    async (firebaseUser: User | null, isExplicitSignIn = false): Promise<UserProfile | null> => {
      if (!firebaseUser) {
        if (!isLocalSessionRef.current) {
          tokenRef.current = null;
          syncedSessionUidRef.current = null;
          setProfile(null);
          setUnreadNotifications(0);
          setUnreadMessages(0);
        }
        setLoading(false);
        return null;
      }
      let resolvedProfile: UserProfile | null = null;
      try {
        isLocalSessionRef.current = false;
        const shouldRecordLogin =
          isExplicitSignIn || syncedSessionUidRef.current !== firebaseUser.uid;
        syncedSessionUidRef.current = firebaseUser.uid;

        const token = await firebaseUser.getIdToken();
        tokenRef.current = token;

        const res = await fetch(
          apiUrl(shouldRecordLogin ? '/api/me/login-sync' : '/api/me'),
          {
            method: shouldRecordLogin ? 'POST' : 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              ...(shouldRecordLogin ? { 'Content-Type': 'application/json' } : {}),
            },
            ...(shouldRecordLogin ? { body: JSON.stringify({ authProvider: 'google' }) } : {}),
          }
        );

        const data = res.ok
          ? await parseJsonResponse<{ profile: UserProfile; unreadNotifications?: number }>(res)
          : null;

        if (data?.profile) {
          resolvedProfile = data.profile;
          setProfile(data.profile);
          setUnreadNotifications(data.unreadNotifications ?? 0);
        }

        // Always mirror lifetime user record in Cloud Firestore (works even in GitHub Pages static mode)
        try {
          const fsRecord = await syncCurrentUserToFirestore(
            {
              uid: resolvedProfile?.uid || firebaseUser.uid,
              email: resolvedProfile?.email || firebaseUser.email || '',
              fullName: resolvedProfile?.fullName || firebaseUser.displayName || '',
              phone: resolvedProfile?.phone || '',
              gender: resolvedProfile?.gender || '',
              address: resolvedProfile?.address || '',
              dateOfBirth: resolvedProfile?.dateOfBirth || '',
              dobBs: resolvedProfile?.dobBs || '',
              provinceId: resolvedProfile?.provinceId ?? 0,
              accountDetailsCompleted: resolvedProfile?.accountDetailsCompleted,
              occupationType: resolvedProfile?.occupationType || '',
              preferredLanguage: resolvedProfile?.preferredLanguage || 'en',
              role: resolvedProfile?.role,
              authProvider: resolvedProfile?.authProvider || 'google',
              photoUrl: resolvedProfile?.avatarUrl || firebaseUser.photoURL || '',
              loginCount: resolvedProfile?.loginCount ?? 1,
            },
            shouldRecordLogin && !resolvedProfile
          );

          if (!resolvedProfile && fsRecord) {
            const fallbackProfile: UserProfile = {
              id: 0,
              uid: fsRecord.uid,
              email: fsRecord.email,
              fullName: fsRecord.fullName,
              phone: fsRecord.phone,
              gender: fsRecord.gender,
              address: fsRecord.address,
              dateOfBirth: fsRecord.dateOfBirth,
              dobBs: fsRecord.dobBs || '',
              accountDetailsCompleted: Boolean(fsRecord.accountDetailsCompleted),
              occupationType: fsRecord.occupationType,
              occupationDetailsJson: '{}',
              privacySettingsJson: '{}',
              avatarUrl: fsRecord.photoUrl,
              provinceId: fsRecord.provinceId > 0 ? fsRecord.provinceId : null,
              districtId: null,
              municipalityId: null,
              preferredLanguage: fsRecord.preferredLanguage,
              role: fsRecord.role,
              isActive: fsRecord.isActive,
              authProvider: fsRecord.authProvider,
              loginCount: fsRecord.loginCount,
              createdAt: fsRecord.createdAt,
              lastLoginAt: fsRecord.updatedAt,
            };
            resolvedProfile = fallbackProfile;
            setProfile(fallbackProfile);
          }
        } catch (fsErr) {
          console.warn('Firestore user record sync skipped:', fsErr);
        }
      } catch (err) {
        console.error('Failed to synchronize profile:', err);
      } finally {
        setLoading(false);
      }
      return resolvedProfile;
    },
    []
  );

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;
    getFirebaseServices()
      .then(({ auth, authMod }) => {
        if (!active) return;
        unsubscribe = authMod.onAuthStateChanged(auth, (fbUser) => {
          if (fbUser) {
            isLocalSessionRef.current = false;
            setUser(fbUser);
            syncFirebaseProfile(fbUser, false);
          } else if (!isLocalSessionRef.current) {
            setUser(null);
            syncFirebaseProfile(null, false);
          } else {
            setLoading(false);
          }
        });
      })
      .catch((err) => {
        console.error('Failed to initialize Firebase auth:', err);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [syncFirebaseProfile]);

  const signInWithGoogle = async (): Promise<UserProfile | null> => {
    const { auth, googleAuthProvider, authMod } = await getFirebaseServices();
    const cred = await authMod.signInWithPopup(auth, googleAuthProvider);
    isLocalSessionRef.current = false;
    setUser(cred.user);
    return await syncFirebaseProfile(cred.user, true);
  };

  const signInWithEmail = async (identifier: string, password: string): Promise<UserProfile> => {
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
    const currentUser = getAuthCurrentUser();
    if (currentUser) {
      const { auth, authMod } = await getFirebaseServices();
      await authMod.signOut(auth);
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
    return data.profile;
  };

  const registerWithDetails = async (payload: RegisterPayload): Promise<UserProfile> => {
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
    const currentUser = getAuthCurrentUser();
    if (currentUser) {
      const { auth, authMod } = await getFirebaseServices();
      await authMod.signOut(auth);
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
    return data.profile;
  };

  const signOut = async () => {
    isLocalSessionRef.current = false;
    tokenRef.current = null;
    const currentUser = getAuthCurrentUser();
    if (currentUser) {
      const { auth, authMod } = await getFirebaseServices();
      await authMod.signOut(auth);
    }
    setUser(null);
    setProfile(null);
    setUnreadNotifications(0);
    setUnreadMessages(0);
  };

  const refreshUnreadMessages = useCallback(async () => {
    try {
      let token = tokenRef.current;
      const currentUser = getAuthCurrentUser();
      if (!isLocalSessionRef.current && currentUser) {
        token = await currentUser.getIdToken();
        tokenRef.current = token;
      }
      if (!token) {
        setUnreadMessages(0);
        return;
      }
      const res = await authFetch('/api/messages/inbox');
      if (res.ok) {
        const data = await res.json();
        setUnreadMessages(Number(data.unreadCount || 0));
      }
    } catch {
      // ignore background inbox check errors
    }
  }, [authFetch]);

  useEffect(() => {
    if (profile?.uid) {
      refreshUnreadMessages();
    }
  }, [profile?.uid, refreshUnreadMessages]);

  const refreshProfile = async () => {
    const currentUser = getAuthCurrentUser();
    if (!isLocalSessionRef.current && currentUser) {
      await syncFirebaseProfile(currentUser);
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
        unreadMessages,
        loading,
        signInWithGoogle,
        signInWithEmail,
        registerWithDetails,
        signOut,
        refreshProfile,
        refreshUnreadMessages,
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
