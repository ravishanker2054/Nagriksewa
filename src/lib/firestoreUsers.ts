import { getFirebaseServices, handleFirestoreError, OperationType } from './firebase';

const VALID_ROLES = new Set([
  'super_admin',
  'admin',
  'content_editor',
  'service_operator',
  'customer',
]);

export interface FirestoreUserRecord {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  gender: string;
  address: string;
  dateOfBirth: string;
  dobBs: string;
  provinceId: number;
  accountDetailsCompleted: boolean;
  occupationType: string;
  preferredLanguage: 'en' | 'ne';
  role: 'super_admin' | 'admin' | 'content_editor' | 'service_operator' | 'customer';
  authProvider: string;
  photoUrl: string;
  isActive: boolean;
  lifetimeRetained: true;
  loginCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export function toFirestoreDocId(rawUid: string): string {
  const cleaned = String(rawUid || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return cleaned || 'user_record';
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value.trim() : '';
  const resolved = s || fallback;
  return resolved.slice(0, maxLen);
}

function clampProvinceId(value: unknown): number {
  const n = Math.trunc(Number(value || 0));
  if (!Number.isFinite(n) || n < 0 || n > 99) return 0;
  return n;
}

function sanitizeRole(
  value: unknown,
  email: string
): FirestoreUserRecord['role'] {
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail === 'ravishanker2054@gmail.com') return 'super_admin';
  if (typeof value === 'string' && VALID_ROLES.has(value)) {
    return value as FirestoreUserRecord['role'];
  }
  return 'customer';
}

function formatFirestoreTimestamp(ts: unknown): string | null {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return null;
}

export async function syncCurrentUserToFirestore(
  input: {
    uid: string;
    email: string;
    fullName?: string;
    phone?: string;
    gender?: string;
    address?: string;
    dateOfBirth?: string;
    dobBs?: string;
    provinceId?: number | null;
    accountDetailsCompleted?: boolean;
    occupationType?: string;
    preferredLanguage?: string;
    role?: string;
    authProvider?: string;
    photoUrl?: string;
    loginCount?: number;
  },
  incrementLogin = false
): Promise<FirestoreUserRecord | null> {
  const { auth, db, firestoreMod } = await getFirebaseServices();
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return null;
  }

  const uid = toFirestoreDocId(currentUser.uid);
  const path = `user_records/${uid}`;
  const docRef = firestoreMod.doc(db, 'user_records', uid);
  const tokenEmail = (currentUser.email || input.email || '').trim().toLowerCase();
  if (!tokenEmail || tokenEmail.length < 3) return null;

  let snap;
  try {
    snap = await firestoreMod.getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const safeFullName = clampString(
    input.fullName || currentUser.displayName || tokenEmail.split('@')[0],
    120,
    'NagrikSewa User'
  );
  const safeLanguage: 'en' | 'ne' = input.preferredLanguage === 'ne' ? 'ne' : 'en';

  if (!snap.exists()) {
    const initialRole: FirestoreUserRecord['role'] =
      tokenEmail === 'ravishanker2054@gmail.com' ? 'super_admin' : 'customer';

    const payload = {
      uid,
      email: clampString(tokenEmail, 160),
      fullName: safeFullName,
      phone: clampString(input.phone, 40),
      gender: clampString(input.gender, 30),
      address: clampString(input.address, 240),
      dateOfBirth: clampString(input.dateOfBirth, 30),
      dobBs: clampString(input.dobBs, 30),
      provinceId: clampProvinceId(input.provinceId),
      accountDetailsCompleted: Boolean(input.accountDetailsCompleted),
      occupationType: clampString(input.occupationType, 60),
      preferredLanguage: safeLanguage,
      role: initialRole,
      authProvider: clampString(input.authProvider || 'google', 40, 'google'),
      photoUrl: clampString(input.photoUrl || currentUser.photoURL, 500),
      isActive: true,
      lifetimeRetained: true,
      loginCount: Math.max(1, Math.trunc(Number(input.loginCount || 1) || 1)),
      createdAt: firestoreMod.serverTimestamp(),
      updatedAt: firestoreMod.serverTimestamp(),
    };

    try {
      await firestoreMod.setDoc(docRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      ...payload,
      lifetimeRetained: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  const existing = snap.data() as Record<string, unknown>;
  const existingCount = Math.max(1, Math.trunc(Number(existing.loginCount || 1) || 1));
  const nextCount = incrementLogin
    ? existingCount + 1
    : Math.max(existingCount, Math.trunc(Number(input.loginCount || existingCount) || existingCount));

  const nextAccountCompleted =
    typeof input.accountDetailsCompleted === 'boolean'
      ? input.accountDetailsCompleted
      : Boolean(existing.accountDetailsCompleted);

  const updates = {
    email: clampString(tokenEmail, 160),
    fullName: clampString(input.fullName || existing.fullName || safeFullName, 120, 'NagrikSewa User'),
    phone: clampString(input.phone ?? existing.phone, 40),
    gender: clampString(input.gender ?? existing.gender, 30),
    address: clampString(input.address ?? existing.address, 240),
    dateOfBirth: clampString(input.dateOfBirth ?? existing.dateOfBirth, 30),
    dobBs: clampString(input.dobBs ?? existing.dobBs, 30),
    provinceId: clampProvinceId(input.provinceId ?? existing.provinceId),
    accountDetailsCompleted: nextAccountCompleted,
    occupationType: clampString(input.occupationType ?? existing.occupationType, 60),
    preferredLanguage: safeLanguage,
    authProvider: clampString(input.authProvider || existing.authProvider || 'google', 40, 'google'),
    photoUrl: clampString(input.photoUrl || currentUser.photoURL || existing.photoUrl, 500),
    loginCount: nextCount,
    updatedAt: firestoreMod.serverTimestamp(),
  };

  try {
    await firestoreMod.updateDoc(docRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    uid,
    email: updates.email,
    fullName: updates.fullName,
    phone: updates.phone,
    gender: updates.gender,
    address: updates.address,
    dateOfBirth: updates.dateOfBirth,
    dobBs: updates.dobBs,
    provinceId: updates.provinceId,
    accountDetailsCompleted: updates.accountDetailsCompleted,
    occupationType: updates.occupationType,
    preferredLanguage: updates.preferredLanguage,
    role: sanitizeRole(existing.role, updates.email),
    authProvider: updates.authProvider,
    photoUrl: updates.photoUrl,
    isActive: existing.isActive !== false,
    lifetimeRetained: true,
    loginCount: updates.loginCount,
    createdAt: formatFirestoreTimestamp(existing.createdAt),
    updatedAt: new Date().toISOString(),
  };
}

export async function fetchAllFirestoreUserRecords(): Promise<FirestoreUserRecord[]> {
  const { auth, db, firestoreMod } = await getFirebaseServices();
  if (!auth.currentUser) return [];
  const path = 'user_records';
  try {
    const q = firestoreMod.query(firestoreMod.collection(db, path), firestoreMod.limit(500));
    const snap = await firestoreMod.getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const email = clampString(data.email, 160);
      return {
        uid: clampString(data.uid || d.id, 128),
        email,
        fullName: clampString(data.fullName, 120, 'NagrikSewa User'),
        phone: clampString(data.phone, 40),
        gender: clampString(data.gender, 30),
        address: clampString(data.address, 240),
        dateOfBirth: clampString(data.dateOfBirth, 30),
        dobBs: clampString(data.dobBs, 30),
        provinceId: clampProvinceId(data.provinceId),
        accountDetailsCompleted: Boolean(data.accountDetailsCompleted),
        occupationType: clampString(data.occupationType, 60),
        preferredLanguage: data.preferredLanguage === 'ne' ? 'ne' : 'en',
        role: sanitizeRole(data.role, email),
        authProvider: clampString(data.authProvider, 40, 'google'),
        photoUrl: clampString(data.photoUrl, 500),
        isActive: data.isActive !== false,
        lifetimeRetained: true,
        loginCount: Math.max(1, Math.trunc(Number(data.loginCount || 1) || 1)),
        createdAt: formatFirestoreTimestamp(data.createdAt),
        updatedAt: formatFirestoreTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function backupProfilesToFirestore(
  records: Array<{
    uid: string;
    email: string;
    fullName?: string;
    phone?: string;
    gender?: string;
    address?: string;
    dateOfBirth?: string;
    dobBs?: string;
    provinceId?: number | null;
    accountDetailsCompleted?: boolean;
    occupationType?: string;
    preferredLanguage?: string;
    role?: string;
    authProvider?: string;
    avatarUrl?: string;
    isActive?: boolean;
    loginCount?: number;
  }>
): Promise<{ pushed: number }> {
  const { auth, db, firestoreMod } = await getFirebaseServices();
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return { pushed: 0 };
  }

  let pushed = 0;
  for (const rec of records.slice(0, 500)) {
    const docId = toFirestoreDocId(rec.uid);
    const email = clampString(rec.email || `${docId}@nagriksewa.local`, 160);
    const path = `user_records/${docId}`;
    const docRef = firestoreMod.doc(db, 'user_records', docId);
    const role = sanitizeRole(rec.role, email);
    const fullName = clampString(
      rec.fullName || email.split('@')[0],
      120,
      'NagrikSewa User'
    );
    const preferredLanguage: 'en' | 'ne' = rec.preferredLanguage === 'ne' ? 'ne' : 'en';
    const loginCount = Math.max(1, Math.trunc(Number(rec.loginCount || 1) || 1));

    let existingSnap;
    try {
      existingSnap = await firestoreMod.getDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!existingSnap.exists()) {
      try {
        await firestoreMod.setDoc(docRef, {
          uid: docId,
          email,
          fullName,
          phone: clampString(rec.phone, 40),
          gender: clampString(rec.gender, 30),
          address: clampString(rec.address, 240),
          dateOfBirth: clampString(rec.dateOfBirth, 30),
          dobBs: clampString(rec.dobBs, 30),
          provinceId: clampProvinceId(rec.provinceId),
          accountDetailsCompleted: Boolean(rec.accountDetailsCompleted),
          occupationType: clampString(rec.occupationType, 60),
          preferredLanguage,
          role,
          authProvider: clampString(rec.authProvider || 'google', 40, 'google'),
          photoUrl: clampString(rec.avatarUrl, 500),
          isActive: rec.isActive !== false,
          lifetimeRetained: true,
          loginCount,
          createdAt: firestoreMod.serverTimestamp(),
          updatedAt: firestoreMod.serverTimestamp(),
        });
        pushed += 1;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      const existingData = existingSnap.data() as Record<string, unknown>;
      const existingCount = Math.max(1, Math.trunc(Number(existingData.loginCount || 1) || 1));
      try {
        await firestoreMod.updateDoc(docRef, {
          email,
          fullName,
          phone: clampString(rec.phone ?? existingData.phone, 40),
          gender: clampString(rec.gender ?? existingData.gender, 30),
          address: clampString(rec.address ?? existingData.address, 240),
          dateOfBirth: clampString(rec.dateOfBirth ?? existingData.dateOfBirth, 30),
          dobBs: clampString(rec.dobBs ?? existingData.dobBs, 30),
          provinceId: clampProvinceId(rec.provinceId ?? existingData.provinceId),
          accountDetailsCompleted:
            typeof rec.accountDetailsCompleted === 'boolean'
              ? rec.accountDetailsCompleted
              : Boolean(existingData.accountDetailsCompleted),
          occupationType: clampString(rec.occupationType ?? existingData.occupationType, 60),
          preferredLanguage,
          role,
          authProvider: clampString(rec.authProvider || existingData.authProvider || 'google', 40, 'google'),
          photoUrl: clampString(rec.avatarUrl || existingData.photoUrl, 500),
          isActive: rec.isActive !== false,
          loginCount: Math.max(existingCount, loginCount),
          updatedAt: firestoreMod.serverTimestamp(),
        });
        pushed += 1;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  return { pushed };
}
