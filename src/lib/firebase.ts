import firebaseConfig from '../../firebase-applet-config.json';

const FIREBASE_CDN_BASE = 'https://www.gstatic.com/firebasejs/11.10.0';

export interface FirebaseUserLike {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  isAnonymous: boolean;
  tenantId: string | null;
  displayName: string | null;
  photoURL: string | null;
  providerData: Array<{
    providerId?: string | null;
    email?: string | null;
  }>;
  getIdToken: () => Promise<string>;
}

export interface FirebaseAuthLike {
  currentUser: FirebaseUserLike | null;
}

export interface DocumentSnapshotLike {
  id: string;
  exists: () => boolean;
  data: () => Record<string, unknown>;
}

export interface QuerySnapshotLike {
  docs: Array<{
    id: string;
    data: () => Record<string, unknown>;
  }>;
}

export interface FirebaseAuthModuleLike {
  getAuth: (app: unknown) => FirebaseAuthLike;
  GoogleAuthProvider: new () => {
    setCustomParameters: (params: Record<string, string>) => void;
  };
  onAuthStateChanged: (
    auth: FirebaseAuthLike,
    callback: (user: FirebaseUserLike | null) => void
  ) => () => void;
  signInWithPopup: (
    auth: FirebaseAuthLike,
    provider: unknown
  ) => Promise<{ user: FirebaseUserLike }>;
  signOut: (auth: FirebaseAuthLike) => Promise<void>;
}

export interface FirebaseFirestoreModuleLike {
  getFirestore: (app: unknown, databaseId?: string) => unknown;
  collection: (db: unknown, path: string) => unknown;
  doc: (db: unknown, path: string, ...segments: string[]) => unknown;
  getDoc: (ref: unknown) => Promise<DocumentSnapshotLike>;
  getDocFromServer: (ref: unknown) => Promise<DocumentSnapshotLike>;
  getDocs: (q: unknown) => Promise<QuerySnapshotLike>;
  limit: (n: number) => unknown;
  query: (target: unknown, ...constraints: unknown[]) => unknown;
  serverTimestamp: () => unknown;
  setDoc: (ref: unknown, data: Record<string, unknown>) => Promise<void>;
  updateDoc: (ref: unknown, data: Record<string, unknown>) => Promise<void>;
  Timestamp: {
    prototype: unknown;
    new (...args: unknown[]): { toDate: () => Date };
  };
}

export interface FirebaseServices {
  app: unknown;
  auth: FirebaseAuthLike;
  db: unknown;
  googleAuthProvider: unknown;
  authMod: FirebaseAuthModuleLike;
  firestoreMod: FirebaseFirestoreModuleLike;
}

let servicesPromise: Promise<FirebaseServices> | null = null;
let cachedAuth: FirebaseAuthLike | null = null;

export function getAuthCurrentUser(): FirebaseUserLike | null {
  return cachedAuth?.currentUser ?? null;
}

export async function getFirebaseServices(): Promise<FirebaseServices> {
  if (!servicesPromise) {
    servicesPromise = (async () => {
      const [appMod, authMod, firestoreMod] = await Promise.all([
        import(/* @vite-ignore */ `${FIREBASE_CDN_BASE}/firebase-app.js`) as Promise<{
          initializeApp: (config: Record<string, unknown>) => unknown;
          getApps: () => unknown[];
          getApp: () => unknown;
        }>,
        import(/* @vite-ignore */ `${FIREBASE_CDN_BASE}/firebase-auth.js`) as Promise<FirebaseAuthModuleLike>,
        import(/* @vite-ignore */ `${FIREBASE_CDN_BASE}/firebase-firestore.js`) as Promise<FirebaseFirestoreModuleLike>,
      ]);

      const app = appMod.getApps().length
        ? appMod.getApp()
        : appMod.initializeApp(firebaseConfig as Record<string, unknown>);
      const db = firestoreMod.getFirestore(app, firebaseConfig.firestoreDatabaseId);
      const auth = authMod.getAuth(app);
      cachedAuth = auth;
      const googleAuthProvider = new authMod.GoogleAuthProvider();
      googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

      return {
        app,
        auth,
        db,
        googleAuthProvider,
        authMod,
        firestoreMod,
      };
    })();
  }
  return servicesPromise;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = cachedAuth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    const { db, firestoreMod } = await getFirebaseServices();
    await firestoreMod.getDocFromServer(firestoreMod.doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}
