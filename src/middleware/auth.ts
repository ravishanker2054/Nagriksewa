import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq, sql } from 'drizzle-orm';
import { adminAuth, type DecodedIdToken } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { profiles, siteSettings } from '../db/schema.ts';

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'content_editor'
  | 'service_operator'
  | 'customer';

export type PermissionKey =
  | 'editSiteSettings'
  | 'manageServices'
  | 'manageOffices'
  | 'manageContent'
  | 'manageRequests'
  | 'manageUsers'
  | 'manageCommunity'
  | 'manageDatabase';

export interface RolePermissionSet {
  editSiteSettings: boolean;
  manageServices: boolean;
  manageOffices: boolean;
  manageContent: boolean;
  manageRequests: boolean;
  manageUsers: boolean;
  manageCommunity: boolean;
  manageDatabase: boolean;
}

export type PermissionsMap = Record<'admin' | 'content_editor' | 'service_operator', RolePermissionSet>;

export const DEFAULT_PERMISSIONS_MAP: PermissionsMap = {
  admin: {
    editSiteSettings: true,
    manageServices: true,
    manageOffices: true,
    manageContent: true,
    manageRequests: true,
    manageUsers: true,
    manageCommunity: true,
    manageDatabase: true,
  },
  content_editor: {
    editSiteSettings: true,
    manageServices: true,
    manageOffices: true,
    manageContent: true,
    manageRequests: true,
    manageUsers: false,
    manageCommunity: true,
    manageDatabase: false,
  },
  service_operator: {
    editSiteSettings: false,
    manageServices: true,
    manageOffices: true,
    manageContent: true,
    manageRequests: true,
    manageUsers: false,
    manageCommunity: true,
    manageDatabase: false,
  },
};

export interface AuthProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  gender: string;
  address: string;
  dateOfBirth: string;
  dobBs: string;
  accountDetailsCompleted: boolean;
  occupationType: string;
  occupationDetailsJson: string;
  privacySettingsJson: string;
  hasPassword: boolean;
  headline: string;
  bio: string;
  expertise: string;
  isMentor: boolean;
  officeName: string;
  officeAddress: string;
  partnerPosition: string;
  clientsFound: number;
  commissionFeeNpr: number;
  workDoneCount: number;
  isPartnerFeatured: boolean;
  avatarUrl: string;
  provinceId: number | null;
  districtId: number | null;
  municipalityId: number | null;
  preferredLanguage: string;
  role: UserRole;
  isActive: boolean;
  deletionRequestedAt?: Date | string | null;
  authProvider?: string;
  loginCount?: number;
  lastLoginAt?: Date | string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  profile?: AuthProfile;
}

const INITIAL_ADMIN_EMAIL = 'ravishanker2054@gmail.com';
const SESSION_SECRET =
  (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) ||
  crypto.randomBytes(32).toString('hex');
const LOCAL_TOKEN_PREFIX = 'nslocal.';

export function sanitizeProfile<T extends Record<string, unknown>>(row: T): AuthProfile {
  const { passwordHash, ...rest } = row as T & { passwordHash?: string };
  return {
    ...(rest as unknown as Omit<AuthProfile, 'hasPassword'>),
    hasPassword: Boolean(passwordHash && String(passwordHash).length > 0),
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function issueLocalSessionToken(uid: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ uid, exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${LOCAL_TOKEN_PREFIX}${payload}.${sig}`;
}

export function verifyLocalSessionToken(token: string): { uid: string } | null {
  if (!token.startsWith(LOCAL_TOKEN_PREFIX)) return null;
  const raw = token.slice(LOCAL_TOKEN_PREFIX.length);
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return { uid: parsed.uid };
  } catch {
    return null;
  }
}

export async function getOrCreateProfile(
  uid: string,
  email: string,
  displayName?: string
): Promise<AuthProfile> {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db
    .select()
    .from(profiles)
    .where(eq(profiles.uid, uid))
    .limit(1);

  if (existing.length > 0) {
    const row = existing[0];
    if (normalizedEmail === INITIAL_ADMIN_EMAIL && row.role !== 'super_admin') {
      const updated = await db
        .update(profiles)
        .set({ role: 'super_admin', updatedAt: new Date() })
        .where(eq(profiles.id, row.id))
        .returning();
      return sanitizeProfile(updated[0]);
    }
    return sanitizeProfile(row);
  }

  // Check if a local email+password or pre-invited staff profile exists for this email
  if (normalizedEmail) {
    const byEmail = await db
      .select()
      .from(profiles)
      .where(sql`lower(${profiles.email}) = ${normalizedEmail}`)
      .limit(1);

    if (byEmail.length > 0) {
      const matched = byEmail[0];
      if (matched.uid.startsWith('pending:')) {
        const upgraded = await db
          .update(profiles)
          .set({
            uid,
            email: email || normalizedEmail,
            fullName: displayName || matched.fullName,
            role: normalizedEmail === INITIAL_ADMIN_EMAIL ? 'super_admin' : matched.role,
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, matched.id))
          .returning();
        return sanitizeProfile(upgraded[0]);
      }
      // Link existing Cloud SQL profile to Google sign-in while preserving stored details & permissions
      if (normalizedEmail === INITIAL_ADMIN_EMAIL && matched.role !== 'super_admin') {
        const [promoted] = await db
          .update(profiles)
          .set({ role: 'super_admin', updatedAt: new Date() })
          .where(eq(profiles.id, matched.id))
          .returning();
        return sanitizeProfile(promoted);
      }
      return sanitizeProfile(matched);
    }
  }

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(profiles);
  const totalProfiles = countResult[0]?.count ?? 0;

  const assignedRole: UserRole =
    normalizedEmail === INITIAL_ADMIN_EMAIL || totalProfiles === 0
      ? 'super_admin'
      : 'customer';

  const now = new Date();
  const inserted = await db
    .insert(profiles)
    .values({
      uid,
      email: email || normalizedEmail,
      fullName: displayName || email.split('@')[0] || 'NagrikSewa User',
      role: assignedRole,
      preferredLanguage: 'en',
      isActive: true,
      authProvider: 'google',
      loginCount: 1,
      lastLoginAt: now,
    })
    .onConflictDoUpdate({
      target: profiles.uid,
      set: {
        email: email || normalizedEmail,
        updatedAt: now,
      },
    })
    .returning();

  return sanitizeProfile(inserted[0]);
}

export async function recordUserLogin(
  profileId: number,
  authProvider?: string
): Promise<AuthProfile | null> {
  const now = new Date();
  const [updated] = await db
    .update(profiles)
    .set({
      loginCount: sql`COALESCE(${profiles.loginCount}, 0) + 1`,
      lastLoginAt: now,
      updatedAt: now,
      ...(authProvider ? { authProvider } : {}),
    })
    .where(eq(profiles.id, profileId))
    .returning();
  return updated ? sanitizeProfile(updated) : null;
}

async function resolveBearerUser(token: string): Promise<{
  decoded?: DecodedIdToken;
  profile: AuthProfile | null;
}> {
  if (token.startsWith(LOCAL_TOKEN_PREFIX)) {
    const verified = verifyLocalSessionToken(token);
    if (!verified) return { profile: null };
    const [row] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, verified.uid))
      .limit(1);
    if (!row) return { profile: null };
    return { profile: sanitizeProfile(row) };
  }

  const decodedToken = await adminAuth.verifyIdToken(token);
  const profile = await getOrCreateProfile(
    decodedToken.uid,
    decodedToken.email || '',
    typeof decodedToken.name === 'string' ? decodedToken.name : undefined
  );
  return { decoded: decodedToken, profile };
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.split('Bearer ')[1];
  if (!token) {
    return next();
  }
  try {
    const { decoded, profile } = await resolveBearerUser(token);
    if (profile && profile.isActive) {
      if (decoded) req.user = decoded;
      req.profile = profile;
    }
  } catch {
    // Ignore invalid optional tokens on public routes
  }
  return next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const { decoded, profile } = await resolveBearerUser(token);
    if (!profile) {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }
    if (!profile.isActive) {
      return res.status(403).json({ error: 'Account is currently deactivated.' });
    }
    if (decoded) req.user = decoded;
    req.profile = profile;
    return next();
  } catch (error) {
    console.error('Error verifying session token:', error);
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
};

export const requireRoles = (allowedRoles: UserRole[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.profile) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.profile.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions for this administrative action.',
      });
    }
    return next();
  };
};

export const requirePermission = (permissionKey: PermissionKey) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.profile) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const role = req.profile.role;
    if (role === 'super_admin') {
      return next();
    }
    if (role === 'customer') {
      return res.status(403).json({
        error: 'Insufficient permissions for this administrative action.',
      });
    }
    try {
      const [settings] = await db.select().from(siteSettings).limit(1);
      const parsed: Partial<PermissionsMap> = settings?.permissionsJson
        ? JSON.parse(settings.permissionsJson)
        : {};
      const rolePerms: Partial<RolePermissionSet> = {
        ...DEFAULT_PERMISSIONS_MAP[role],
        ...(parsed[role] || {}),
      };
      if (rolePerms[permissionKey]) {
        return next();
      }
    } catch {
      if (DEFAULT_PERMISSIONS_MAP[role]?.[permissionKey]) {
        return next();
      }
    }
    return res.status(403).json({
      error: `Role "${role}" does not currently have "${permissionKey}" permission enabled.`,
    });
  };
};
