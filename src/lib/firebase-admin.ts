import crypto from 'crypto';
import fs from 'fs';

export interface DecodedIdToken {
  uid: string;
  sub: string;
  aud: string;
  iss: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  iat: number;
  exp: number;
  auth_time?: number;
  [key: string]: unknown;
}

let projectId =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.GCLOUD_PROJECT ||
  '';

try {
  const configPath = new URL('../../firebase-applet-config.json', import.meta.url);
  const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
  if (parsed?.projectId) {
    projectId = parsed.projectId;
  }
} catch {
  // Fallback to environment project ID if firebase-applet-config.json is absent
}

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: Record<string, string> = {};
let certsExpiresAtMs = 0;

async function fetchGoogleCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certsExpiresAtMs > now && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Google public keys (${res.status})`);
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;

  cachedCerts = certs;
  certsExpiresAtMs = now + maxAgeSec * 1000;
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const json = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(json) as T;
}

export const adminAuth = {
  async verifyIdToken(token: string): Promise<DecodedIdToken> {
    if (!token || typeof token !== 'string') {
      throw new Error('Firebase ID token must be a non-empty string.');
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Firebase ID token has invalid JWT structure.');
    }

    const [headerB64, payloadB64, sigB64] = parts;
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
    const payload = decodeBase64UrlJson<Record<string, unknown>>(payloadB64);

    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Firebase ID token has invalid algorithm or key ID.');
    }

    let certs = await fetchGoogleCerts(false);
    let certPem = certs[header.kid];
    if (!certPem) {
      certs = await fetchGoogleCerts(true);
      certPem = certs[header.kid];
    }
    if (!certPem) {
      throw new Error('Firebase ID token signing key not found.');
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigBuffer = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(certPem, sigBuffer)) {
      throw new Error('Firebase ID token signature verification failed.');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const exp = Number(payload.exp);
    const iat = Number(payload.iat);
    const authTime = payload.auth_time !== undefined ? Number(payload.auth_time) : undefined;
    const sub = typeof payload.sub === 'string' ? payload.sub : '';
    const aud = typeof payload.aud === 'string' ? payload.aud : '';
    const iss = typeof payload.iss === 'string' ? payload.iss : '';

    if (!Number.isFinite(exp) || exp <= nowSec) {
      throw new Error('Firebase ID token has expired.');
    }
    if (!Number.isFinite(iat) || iat > nowSec + 300) {
      throw new Error('Firebase ID token issued-at time is invalid.');
    }
    if (authTime !== undefined && (!Number.isFinite(authTime) || authTime > nowSec + 300)) {
      throw new Error('Firebase ID token auth_time is invalid.');
    }
    if (!sub || sub.length > 128) {
      throw new Error('Firebase ID token subject is invalid.');
    }
    if (projectId) {
      if (aud !== projectId) {
        throw new Error('Firebase ID token audience mismatch.');
      }
      if (iss !== `https://securetoken.google.com/${projectId}`) {
        throw new Error('Firebase ID token issuer mismatch.');
      }
    }

    return {
      ...payload,
      uid: sub,
      sub,
      aud,
      iss,
      iat,
      exp,
      ...(authTime !== undefined ? { auth_time: authTime } : {}),
    } as DecodedIdToken;
  },
};
