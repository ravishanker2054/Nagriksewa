import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db, createPool } from './src/db/index.ts';
import {
  applicationDocuments,
  applications,
  auditLogs,
  batchGroupMembers,
  batchGroups,
  bookingOfferings,
  bookingOrders,
  businessCategories,
  businessFollowers,
  businessInquiries,
  businessOfferings,
  citizenDocuments,
  communityPosts,
  communityTopics,
  consentRecords,
  directMessages,
  districts,
  friendRequests,
  heroCarouselPhotos,
  institutions,
  localBusinesses,
  localServiceCategories,
  localServices,
  marqueeNotices,
  municipalities,
  news,
  notifications,
  officeContacts,
  offices,
  payments,
  postComments,
  postLikes,
  postReports,
  postSaves,
  profiles,
  provinces,
  reportAttachments,
  reports,
  roles,
  serviceCategories,
  serviceRequests,
  serviceRequirements,
  services,
  serviceSources,
  shopCategories,
  shopOrders,
  shopProducts,
  siteSettings,
  supportTickets,
  userFollows,
  verificationRecords,
  wards,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { STARTER_PARTNERS } from './src/db/catalogSeedData.ts';
import {
  DB_TABLE_MAP,
  DB_TABLE_REGISTRY,
  buildCsvContent,
  buildExcelSpreadsheetXml,
  buildFullDatabaseZipBuffer,
  buildSqlDumpContent,
  coerceRowValues,
  fetchAllRowsForTable,
  getDatabaseOverviewStats,
  queryTableRows,
  serializeDbRow,
} from './src/db/adminRegistry.ts';
import {
  DEFAULT_PRIVACY_SETTINGS,
  parseOccupationDetails,
  parsePrivacySettings,
  sanitizeOccupationType,
} from './src/lib/profileExtras.ts';
import { Type } from '@google/genai';
import { getGeminiClient } from './src/lib/gemini.ts';
import {
  DEFAULT_PERMISSIONS_MAP,
  hashPassword,
  issueLocalSessionToken,
  optionalAuth,
  recordUserLogin,
  requireAuth,
  requirePermission,
  requireRoles,
  sanitizeProfile,
  verifyPassword,
  type AuthProfile,
  type AuthRequest,
  type PermissionsMap,
  type UserRole,
} from './src/middleware/auth.ts';

function resolveServerPort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (arg === '--port' && i + 1 < args.length) {
      const parsed = Number(args[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  if (process.env.NODE_ENV !== 'production' && (!process.env.PORT || process.env.PORT === '8080')) {
    return 3000;
  }
  const envPort = Number(process.env.PORT || 3000);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolveServerPort();
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
const PUBLIC_MEDIA_DIR = path.resolve(process.cwd(), 'uploads', 'public-media');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_MEDIA_DIR, { recursive: true });

const ALLOWED_EXTS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.doc', '.docx', '.txt']);
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const IMAGE_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.jfif',
  '.pjpeg',
  '.pjp',
  '.png',
  '.apng',
  '.webp',
  '.gif',
  '.heic',
  '.heif',
  '.avif',
  '.bmp',
  '.tif',
  '.tiff',
  '.svg',
  '.ico',
]);
const VIDEO_EXTS = new Set([
  '.mp4',
  '.m4v',
  '.mov',
  '.webm',
  '.mkv',
  '.avi',
  '.3gp',
  '.3g2',
  '.ogv',
  '.ogg',
  '.mpeg',
  '.mpg',
  '.flv',
  '.wmv',
  '.ts',
  '.mts',
  '.m2ts',
]);
const MEDIA_EXTS = new Set([...IMAGE_EXTS, ...VIDEO_EXTS]);
const MIME_TO_MEDIA_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/pjpeg': '.jpg',
  'image/png': '.png',
  'image/apng': '.apng',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
  'image/avif': '.avif',
  'image/bmp': '.bmp',
  'image/tiff': '.tiff',
  'image/svg+xml': '.svg',
  'image/x-icon': '.ico',
  'video/mp4': '.mp4',
  'video/x-m4v': '.m4v',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'video/x-matroska': '.mkv',
  'video/x-msvideo': '.avi',
  'video/avi': '.avi',
  'video/3gpp': '.3gp',
  'video/3gpp2': '.3g2',
  'video/ogg': '.ogv',
  'video/mpeg': '.mpeg',
  'video/x-flv': '.flv',
  'video/x-ms-wmv': '.wmv',
  'video/mp2t': '.ts',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ALLOWED_EXTS.has(ext) ? ext : '.bin';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new Error('Unsupported file type. Allowed: PDF, JPG, PNG, WEBP, DOC, DOCX, TXT (max 5MB).'));
    }
    return cb(null, true);
  },
});

const mediaUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PUBLIC_MEDIA_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const mime = (file.mimetype || '').toLowerCase();
      const safeExt = MEDIA_EXTS.has(ext)
        ? ext
        : MIME_TO_MEDIA_EXT[mime] || (mime.startsWith('video/') ? '.mp4' : mime.startsWith('image/') ? '.jpg' : '.bin');
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    const isImageOrVideoMime = mime.startsWith('image/') || mime.startsWith('video/');
    const hasMediaExt = MEDIA_EXTS.has(ext);
    if (!isImageOrVideoMime && !hasMediaExt) {
      return cb(new Error('Unsupported media type. Please upload any image or video file (max 100MB).'));
    }
    return cb(null, true);
  },
});


const rateWindowMap = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const record = rateWindowMap.get(key);
    if (!record || record.resetAt < now) {
      rateWindowMap.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (record.count >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }
    record.count += 1;
    return next();
  };
}

function generateRefNo(prefix: 'NS-REQ' | 'NS-REP' | 'NS-BKG' | 'NS-ORD' | 'NS-BIZ'): string {
  const year = new Date().getFullYear();
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${token}`;
}

function sanitizeSafeUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return '';
  }
  if (/^\/api\/media\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return trimmed;
  }
  if (/^\/(src\/)?assets\/[a-zA-Z0-9._/% -]+$/.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  if (/^\/uploads\/[a-zA-Z0-9._/% -]+$/.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  const candidate =
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && /^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/|$)/.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeNavTarget(url: string | undefined | null, fallback = '/services'): string {
  if (!url) return fallback;
  const trimmed = url.trim().slice(0, 300);
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..')) {
    return trimmed;
  }
  return sanitizeSafeUrl(trimmed) || fallback;
}

function stripSourceRefUrl<T extends { sourceRefUrl?: string | null }>(prod: T): Omit<T, 'sourceRefUrl'> {
  const { sourceRefUrl: _hidden, ...publicProd } = prod;
  return publicProd;
}

const VALID_SOCIAL_PLATFORMS = new Set([
  'youtube',
  'facebook',
  'instagram',
  'tiktok',
  'snapchat',
  'playstore',
  'whatsapp',
  'other',
]);

function normalizeSocialPlatformServer(val: unknown): string {
  if (typeof val === 'string' && VALID_SOCIAL_PLATFORMS.has(val)) return val;
  return 'other';
}

function sanitizeSocialUrlServer(platform: string, raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..')) {
    return trimmed.slice(0, 300);
  }
  if (platform === 'whatsapp' && /^[+\d][\d\s()-]{6,20}$/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length >= 7 && digits.length <= 16) {
      return `https://wa.me/${digits}`;
    }
    return '';
  }
  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate.replace(/^\/+/, '')}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeSocialLinksJson(rawJson: unknown, fallback: string): string {
  if (rawJson === undefined) return fallback;
  try {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson || '[]') : rawJson;
    if (!Array.isArray(parsed)) return fallback;
    const cleaned: Array<{ id: string; platform: string; label: string; url: string; isActive: boolean }> = [];
    for (let i = 0; i < parsed.length && cleaned.length < 25; i += 1) {
      const item = parsed[i];
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const platform = normalizeSocialPlatformServer(rec.platform);
      const url = sanitizeSocialUrlServer(platform, rec.url);
      if (!url) continue;
      const rawLabel = typeof rec.label === 'string' ? rec.label.trim().slice(0, 48) : '';
      const defaultLabels: Record<string, string> = {
        youtube: 'YouTube',
        facebook: 'Facebook',
        instagram: 'Instagram',
        tiktok: 'TikTok',
        snapchat: 'Snapchat',
        playstore: 'Play Store',
        whatsapp: 'WhatsApp',
        other: 'Website Link',
      };
      const rawId = typeof rec.id === 'string' ? rec.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) : '';
      cleaned.push({
        id: rawId || `social-${platform}-${i + 1}`,
        platform,
        label: rawLabel || defaultLabels[platform] || 'Link',
        url,
        isActive: rec.isActive !== false,
      });
    }
    return JSON.stringify(cleaned);
  } catch {
    return fallback;
  }
}


function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

function sanitizeStepsJson(raw: unknown): string {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return '[]';
    const clean = parsed
      .slice(0, 40)
      .map((item: Record<string, unknown>, idx: number) => ({
        step: idx + 1,
        titleEn: String(item?.titleEn || `Step ${idx + 1}`).slice(0, 300),
        titleNe: String(item?.titleNe || item?.titleEn || `चरण ${idx + 1}`).slice(0, 300),
        detailEn: String(item?.detailEn || '').slice(0, 2000),
        detailNe: String(item?.detailNe || item?.detailEn || '').slice(0, 2000),
        imageUrl: sanitizeSafeUrl(typeof item?.imageUrl === 'string' ? item.imageUrl : ''),
        videoUrl: sanitizeSafeUrl(typeof item?.videoUrl === 'string' ? item.videoUrl : ''),
      }));
    return JSON.stringify(clean);
  } catch {
    return '[]';
  }
}


async function logAudit(
  actorUid: string,
  actorEmail: string,
  action: string,
  entityType: string,
  entityId: string,
  details: string
) {
  try {
    await db.insert(auditLogs).values({
      actorUid,
      actorEmail,
      action,
      entityType,
      entityId,
      details,
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

let socialSchemaPromise: Promise<void> | null = null;
async function ensureSocialSchema(): Promise<void> {
  if (!socialSchemaPromise) {
    socialSchemaPromise = (async () => {
      const pool = createPool();
      await pool.query(`
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'community_posts'
          AND column_name = 'batch_group_id'
        LIMIT 1;
      `);
    })().catch((err) => {
      socialSchemaPromise = null;
      console.error('Social schema verification warning:', err);
    });
  }
  return socialSchemaPromise;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nagriksewa', timestamp: new Date().toISOString() });
  });

  // Google Play Trusted Web Activity (TWA) Digital Asset Links verification endpoint
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const packageName = (process.env.ANDROID_PACKAGE_NAME || 'com.nagriksewa.app').trim();
    const rawFingerprints = (process.env.ANDROID_SHA256_FINGERPRINT || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^[A-Fa-f0-9:]{50,}$/.test(s));
    const statement =
      rawFingerprints.length > 0
        ? [
            {
              relation: ['delegate_permission/common.handle_all_urls'],
              target: {
                namespace: 'android_app',
                package_name: packageName,
                sha256_cert_fingerprints: rawFingerprints,
              },
            },
          ]
        : [
            {
              relation: ['delegate_permission/common.handle_all_urls'],
              target: {
                namespace: 'android_app',
                package_name: packageName,
                sha256_cert_fingerprints: [],
              },
            },
          ];
    res.setHeader('Content-Type', 'application/json');
    res.json(statement);
  });

  // SEO robots.txt and dynamic sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const base = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /dashboard\nDisallow: /api\nSitemap: ${base}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      await ensureSeeded();
      const base = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const [svcRows, offRows, instRows, newsRows, shopProdRows] = await Promise.all([
        db.select({ slug: services.slug }).from(services),
        db.select({ slug: offices.slug }).from(offices),
        db.select({ slug: institutions.slug }).from(institutions),
        db.select({ slug: news.slug }).from(news),
        db.select({ slug: shopProducts.slug }).from(shopProducts).where(eq(shopProducts.isActive, true)),
      ]);

      const staticPaths = [
        '/',
        '/about',
        '/mobile-app',
        '/shop',
        '/services',
        '/government-services',
        '/private-services',
        '/education',
        '/employment',
        '/business-tax',
        '/health',
        '/agriculture',
        '/legal-services',
        '/land-property',
        '/transport',
        '/foreign-employment',
        '/office-directory',
        '/provinces',
        '/districts',
        '/municipalities',
        '/reports',
        '/news',
        '/document-services',
        '/book-services',
        '/flights',
        '/transport-booking',
        '/digital-marketing',
        '/education-abroad',
        '/gov-billing',
        '/partners',
        '/request-service',
        '/track-request',
        '/tools',
        '/help',
        '/faq',
        '/contact',
        '/privacy-policy',
        '/terms',
        '/disclaimer',
        '/refund-policy',
        '/security',
      ];

      const allUrls = [
        ...staticPaths,
        ...svcRows.map((s) => `/services/${s.slug}`),
        ...offRows.map((o) => `/office-directory/${o.slug}`),
        ...instRows.map((i) => `/private-services/${i.slug}`),
        ...newsRows.map((n) => `/news/${n.slug}`),
        ...shopProdRows.map((p) => `/shop/product/${p.slug}`),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
        .map((u) => `  <url><loc>${base}${u}</loc></url>`)
        .join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch (error) {
      console.error('Sitemap generation failed:', error);
      res.status(500).send('Unable to generate sitemap');
    }
  });

  // Public Media Serving for Admin-Uploaded Step Images & Videos
  app.get('/api/media/:filename', (req, res) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      return res.status(400).json({ error: 'Invalid media filename.' });
    }
    const resolved = path.resolve(PUBLIC_MEDIA_DIR, rawName);
    if (!resolved.startsWith(PUBLIC_MEDIA_DIR + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'Media file not found.' });
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    if (rawName.toLowerCase().endsWith('.svg')) {
      res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
    }
    return res.sendFile(resolved);
  });

  // Public Site Settings
  app.get('/api/settings', async (_req, res) => {
    try {
      await ensureSeeded();
      const [settings] = await db.select().from(siteSettings).limit(1);
      res.json({ siteSettings: settings || null });
    } catch (error) {
      console.error('Settings fetch failed:', error);
      res.status(500).json({ error: 'Unable to load site settings.' });
    }
  });

  // Bootstrap data for initial UI render
  app.get('/api/bootstrap', async (_req, res) => {
    try {
      await ensureSeeded();
      const [
        provRows,
        distRows,
        muniRows,
        catRows,
        svcRows,
        newsRows,
        offRows,
        instRows,
        settingsRows,
        offeringRows,
        topicRows,
        shopCatRows,
        shopProdRows,
        marqueeRows,
        heroPhotoRows,
        bizCatRows,
        localBizRows,
        bizOfferingRows,
      ] = await Promise.all([
        db.select().from(provinces).orderBy(asc(provinces.id)),
        db.select().from(districts).orderBy(asc(districts.nameEn)),
        db.select().from(municipalities).orderBy(asc(municipalities.nameEn)),
        db.select().from(serviceCategories).orderBy(asc(serviceCategories.sortOrder)),
        db.select().from(services).orderBy(desc(services.isPopular), asc(services.id)),
        db.select().from(news).orderBy(desc(news.publishedDate), desc(news.id)),
        db.select().from(offices).orderBy(asc(offices.id)),
        db.select().from(institutions).orderBy(asc(institutions.id)),
        db.select().from(siteSettings).limit(1),
        db
          .select()
          .from(bookingOfferings)
          .where(eq(bookingOfferings.isActive, true))
          .orderBy(asc(bookingOfferings.sortOrder), asc(bookingOfferings.id)),
        db
          .select()
          .from(communityTopics)
          .where(eq(communityTopics.isActive, true))
          .orderBy(asc(communityTopics.sortOrder), asc(communityTopics.id)),
        db
          .select()
          .from(shopCategories)
          .where(eq(shopCategories.isActive, true))
          .orderBy(asc(shopCategories.sortOrder), asc(shopCategories.id)),
        db
          .select()
          .from(shopProducts)
          .where(eq(shopProducts.isActive, true))
          .orderBy(desc(shopProducts.isFeatured), asc(shopProducts.sortOrder), asc(shopProducts.id)),
        db
          .select()
          .from(marqueeNotices)
          .where(eq(marqueeNotices.isActive, true))
          .orderBy(asc(marqueeNotices.sortOrder), asc(marqueeNotices.id)),
        db
          .select()
          .from(heroCarouselPhotos)
          .where(eq(heroCarouselPhotos.isActive, true))
          .orderBy(asc(heroCarouselPhotos.sortOrder), asc(heroCarouselPhotos.id)),
        db
          .select()
          .from(businessCategories)
          .where(eq(businessCategories.isActive, true))
          .orderBy(asc(businessCategories.sortOrder), asc(businessCategories.id)),
        db
          .select()
          .from(localBusinesses)
          .where(eq(localBusinesses.isActive, true))
          .orderBy(desc(localBusinesses.isVerified), desc(localBusinesses.isFeaturedOnHome), desc(localBusinesses.id)),
        db
          .select()
          .from(businessOfferings)
          .where(eq(businessOfferings.isActive, true))
          .orderBy(desc(businessOfferings.isFeatured), asc(businessOfferings.sortOrder), desc(businessOfferings.id)),
      ]);

      res.json({
        provinces: provRows,
        districts: distRows,
        municipalities: muniRows,
        categories: catRows,
        services: svcRows,
        news: newsRows,
        offices: offRows,
        institutions: instRows,
        siteSettings: settingsRows[0] || null,
        bookingOfferings: offeringRows,
        communityTopics: topicRows,
        shopCategories: shopCatRows,
        shopProducts: shopProdRows.map(stripSourceRefUrl),
        marqueeNotices: marqueeRows,
        heroCarouselPhotos: heroPhotoRows,
        businessCategories: bizCatRows,
        localBusinesses: localBizRows,
        businessOfferings: bizOfferingRows,
      });
    } catch (error) {
      console.error('Bootstrap failed:', error);
      res.status(500).json({ error: 'Failed to load platform directory data.' });
    }
  });

  // Bilingual unified search
  app.get('/api/search', async (req, res) => {
    try {
      await ensureSeeded();
      const q = String(req.query.q || '').trim();
      const categorySlug = String(req.query.category || '').trim();
      const provinceId = req.query.provinceId ? Number(req.query.provinceId) : null;
      const districtId = req.query.districtId ? Number(req.query.districtId) : null;

      const pattern = `%${q}%`;

      let svcQuery = db
        .select()
        .from(services)
        .where(
          q
            ? or(
                ilike(services.titleEn, pattern),
                ilike(services.titleNe, pattern),
                ilike(services.summaryEn, pattern),
                ilike(services.summaryNe, pattern),
                ilike(services.authorityEn, pattern),
                ilike(services.authorityNe, pattern)
              )
            : undefined
        );

      const allCats = await db.select().from(serviceCategories);
      const matchedCat = categorySlug
        ? allCats.find((c) => c.slug === categorySlug)
        : undefined;

      const [svcResults, officeResults, instResults, newsResults, provResults, distResults, muniResults] =
        await Promise.all([
          svcQuery,
          db
            .select()
            .from(offices)
            .where(
              and(
                q
                  ? or(
                      ilike(offices.nameEn, pattern),
                      ilike(offices.nameNe, pattern),
                      ilike(offices.addressEn, pattern),
                      ilike(offices.servicesOfferedEn, pattern)
                    )
                  : undefined,
                provinceId ? eq(offices.provinceId, provinceId) : undefined,
                districtId ? eq(offices.districtId, districtId) : undefined
              )
            ),
          db
            .select()
            .from(institutions)
            .where(
              and(
                q
                  ? or(
                      ilike(institutions.nameEn, pattern),
                      ilike(institutions.nameNe, pattern),
                      ilike(institutions.sector, pattern),
                      ilike(institutions.availableServicesEn, pattern)
                    )
                  : undefined,
                provinceId ? eq(institutions.provinceId, provinceId) : undefined,
                districtId ? eq(institutions.districtId, districtId) : undefined
              )
            ),
          db
            .select()
            .from(news)
            .where(
              q
                ? or(
                    ilike(news.titleEn, pattern),
                    ilike(news.titleNe, pattern),
                    ilike(news.summaryEn, pattern),
                    ilike(news.summaryNe, pattern)
                  )
                : undefined
            ),
          q
            ? db
                .select()
                .from(provinces)
                .where(or(ilike(provinces.nameEn, pattern), ilike(provinces.nameNe, pattern)))
            : Promise.resolve([]),
          q
            ? db
                .select()
                .from(districts)
                .where(or(ilike(districts.nameEn, pattern), ilike(districts.nameNe, pattern)))
            : Promise.resolve([]),
          q
            ? db
                .select()
                .from(municipalities)
                .where(or(ilike(municipalities.nameEn, pattern), ilike(municipalities.nameNe, pattern)))
            : Promise.resolve([]),
        ]);

      const filteredServices = matchedCat
        ? svcResults.filter((s) => s.categoryId === matchedCat.id)
        : svcResults;

      res.json({
        query: q,
        services: filteredServices,
        offices: officeResults,
        institutions: instResults,
        news: newsResults,
        provinces: provResults,
        districts: distResults,
        municipalities: muniResults,
      });
    } catch (error) {
      console.error('Search failed:', error);
      res.status(500).json({ error: 'Search failed. Please try again.' });
    }
  });

  // Service catalog and detail endpoints
  app.get('/api/services', async (req, res) => {
    try {
      await ensureSeeded();
      const categorySlug = String(req.query.category || '').trim();
      const q = String(req.query.q || '').trim();
      const allCats = await db.select().from(serviceCategories);
      const targetCat = categorySlug ? allCats.find((c) => c.slug === categorySlug) : undefined;
      const pattern = `%${q}%`;

      const rows = await db
        .select()
        .from(services)
        .where(
          and(
            targetCat ? eq(services.categoryId, targetCat.id) : undefined,
            q
              ? or(
                  ilike(services.titleEn, pattern),
                  ilike(services.titleNe, pattern),
                  ilike(services.summaryEn, pattern),
                  ilike(services.summaryNe, pattern)
                )
              : undefined
          )
        )
        .orderBy(desc(services.isPopular), asc(services.id));

      res.json({ categories: allCats, services: rows });
    } catch (error) {
      console.error('Failed to fetch services:', error);
      res.status(500).json({ error: 'Unable to load services.' });
    }
  });

  app.get('/api/services/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const slug = String(req.params.slug || '');
      const [service] = await db
        .select()
        .from(services)
        .where(eq(services.slug, slug))
        .limit(1);

      if (!service) {
        return res.status(404).json({ error: 'Service not found.' });
      }

      const [categoryRows, reqRows, sourceRows] = await Promise.all([
        db
          .select()
          .from(serviceCategories)
          .where(eq(serviceCategories.id, service.categoryId))
          .limit(1),
        db
          .select()
          .from(serviceRequirements)
          .where(eq(serviceRequirements.serviceId, service.id)),
        db
          .select()
          .from(serviceSources)
          .where(eq(serviceSources.serviceId, service.id)),
      ]);

      res.json({
        service,
        category: categoryRows[0] ?? null,
        requirements: reqRows,
        sources: sourceRows,
      });
    } catch (error) {
      console.error('Failed to fetch service detail:', error);
      res.status(500).json({ error: 'Unable to load service details.' });
    }
  });

  // Locations hierarchy
  app.get('/api/locations', async (_req, res) => {
    try {
      await ensureSeeded();
      const [provRows, distRows, muniRows, wardRows] = await Promise.all([
        db.select().from(provinces).orderBy(asc(provinces.id)),
        db.select().from(districts).orderBy(asc(districts.nameEn)),
        db.select().from(municipalities).orderBy(asc(municipalities.nameEn)),
        db.select().from(wards).orderBy(asc(wards.wardNumber)),
      ]);
      res.json({ provinces: provRows, districts: distRows, municipalities: muniRows, wards: wardRows });
    } catch (error) {
      console.error('Locations load failed:', error);
      res.status(500).json({ error: 'Unable to load locations.' });
    }
  });

  // Offices directory
  app.get('/api/offices', async (req, res) => {
    try {
      await ensureSeeded();
      const provinceId = req.query.provinceId ? Number(req.query.provinceId) : null;
      const districtId = req.query.districtId ? Number(req.query.districtId) : null;
      const officeType = String(req.query.type || '').trim();
      const q = String(req.query.q || '').trim();
      const pattern = `%${q}%`;

      const rows = await db
        .select()
        .from(offices)
        .where(
          and(
            provinceId ? eq(offices.provinceId, provinceId) : undefined,
            districtId ? eq(offices.districtId, districtId) : undefined,
            officeType ? eq(offices.officeType, officeType) : undefined,
            q
              ? or(
                  ilike(offices.nameEn, pattern),
                  ilike(offices.nameNe, pattern),
                  ilike(offices.addressEn, pattern),
                  ilike(offices.servicesOfferedEn, pattern)
                )
              : undefined
          )
        )
        .orderBy(asc(offices.id));
      res.json({ offices: rows });
    } catch (error) {
      console.error('Offices query failed:', error);
      res.status(500).json({ error: 'Unable to load offices.' });
    }
  });

  app.get('/api/offices/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const [office] = await db
        .select()
        .from(offices)
        .where(eq(offices.slug, String(req.params.slug)))
        .limit(1);
      if (!office) return res.status(404).json({ error: 'Office not found.' });
      res.json({ office });
    } catch (error) {
      console.error('Office detail failed:', error);
      res.status(500).json({ error: 'Unable to load office details.' });
    }
  });

  // Non-Government institutions directory
  app.get('/api/institutions', async (req, res) => {
    try {
      await ensureSeeded();
      const sector = String(req.query.sector || '').trim();
      const provinceId = req.query.provinceId ? Number(req.query.provinceId) : null;
      const districtId = req.query.districtId ? Number(req.query.districtId) : null;
      const q = String(req.query.q || '').trim();
      const pattern = `%${q}%`;

      const rows = await db
        .select()
        .from(institutions)
        .where(
          and(
            sector ? eq(institutions.sector, sector) : undefined,
            provinceId ? eq(institutions.provinceId, provinceId) : undefined,
            districtId ? eq(institutions.districtId, districtId) : undefined,
            q
              ? or(
                  ilike(institutions.nameEn, pattern),
                  ilike(institutions.nameNe, pattern),
                  ilike(institutions.sector, pattern),
                  ilike(institutions.availableServicesEn, pattern)
                )
              : undefined
          )
        )
        .orderBy(asc(institutions.id));
      res.json({ institutions: rows });
    } catch (error) {
      console.error('Institutions query failed:', error);
      res.status(500).json({ error: 'Unable to load institutions.' });
    }
  });

  app.get('/api/institutions/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const [inst] = await db
        .select()
        .from(institutions)
        .where(eq(institutions.slug, String(req.params.slug)))
        .limit(1);
      if (!inst) return res.status(404).json({ error: 'Institution not found.' });
      res.json({ institution: inst });
    } catch (error) {
      console.error('Institution detail failed:', error);
      res.status(500).json({ error: 'Unable to load institution details.' });
    }
  });


  // News & Notices
  app.get('/api/news', async (req, res) => {
    try {
      await ensureSeeded();
      const category = String(req.query.category || '').trim();
      const q = String(req.query.q || '').trim();
      const pattern = `%${q}%`;
      const rows = await db
        .select()
        .from(news)
        .where(
          and(
            category ? eq(news.category, category) : undefined,
            q
              ? or(
                  ilike(news.titleEn, pattern),
                  ilike(news.titleNe, pattern),
                  ilike(news.summaryEn, pattern)
                )
              : undefined
          )
        )
        .orderBy(desc(news.publishedDate), desc(news.id));
      res.json({ news: rows });
    } catch (error) {
      console.error('News fetch failed:', error);
      res.status(500).json({ error: 'Unable to load news and notices.' });
    }
  });

  app.get('/api/news/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const [item] = await db
        .select()
        .from(news)
        .where(eq(news.slug, String(req.params.slug)))
        .limit(1);
      if (!item) return res.status(404).json({ error: 'Notice not found.' });
      res.json({ news: item });
    } catch (error) {
      console.error('News detail failed:', error);
      res.status(500).json({ error: 'Unable to load notice.' });
    }
  });

  // Submit Service Request (with private document upload)
  app.post(
    '/api/requests',
    rateLimit(15, 60_000),
    optionalAuth,
    upload.array('files', 8),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const {
          serviceId,
          serviceType,
          serviceTitle,
          applicantName,
          applicantPhone,
          applicantEmail,
          address,
          provinceId,
          districtId,
          description,
          consentGiven,
        } = req.body;

        const cleanName = String(applicantName || '').trim();
        const cleanPhone = String(applicantPhone || '').trim();
        const cleanServiceTitle = String(serviceTitle || '').trim();
        const cleanAddress = String(address || '').trim();
        const cleanEmail = String(applicantEmail || req.profile?.email || '').trim();
        const cleanDescription =
          String(description || '').trim() ||
          (cleanAddress
            ? `Address: ${cleanAddress} | Requested Service: ${cleanServiceTitle}`
            : `Citizen Assistance Request: ${cleanServiceTitle}`);

        if (!cleanName || !cleanPhone || !cleanServiceTitle) {
          return res.status(400).json({
            error: 'Please enter your name, phone number, and service selection.',
          });
        }
        if (consentGiven !== true && consentGiven !== 'true') {
          return res.status(400).json({
            error: 'Privacy and assistance consent is required to submit a request.',
          });
        }

        const parsedServiceId = serviceId ? Number(serviceId) : null;
        let feeNpr = 200;
        const cleanTypeCode = String(serviceType || 'service_guidance').slice(0, 80);

        if (parsedServiceId) {
          const [svc] = await db
            .select()
            .from(services)
            .where(eq(services.id, parsedServiceId))
            .limit(1);
          if (svc) feeNpr = svc.assistanceFeeNpr;
        }

        const referenceNo = generateRefNo('NS-REQ');
        const userUid = req.profile?.uid || '';

        const [created] = await db
          .insert(serviceRequests)
          .values({
            referenceNo,
            userId: req.profile?.id ?? null,
            userUid,
            serviceId: parsedServiceId,
            serviceType: cleanTypeCode,
            serviceTitle: cleanServiceTitle.slice(0, 200),
            applicantName: cleanName.slice(0, 120),
            applicantPhone: cleanPhone.slice(0, 40),
            applicantEmail: cleanEmail.slice(0, 160),
            provinceId: provinceId ? Number(provinceId) : null,
            districtId: districtId ? Number(districtId) : null,
            description: cleanDescription.slice(0, 4000),
            applicantDetailsJson: cleanAddress ? JSON.stringify({ address: cleanAddress.slice(0, 240) }) : '{}',
            status: 'submitted',
            assistanceFeeNpr: feeNpr,
            paymentStatus: feeNpr > 0 ? 'unpaid' : 'verified',
            consentGiven: true,
          })
          .returning();

        const files = (req.files as Express.Multer.File[]) || [];
        for (const f of files) {
          await db.insert(applicationDocuments).values({
            requestId: created.id,
            userUid,
            fileName: f.originalname.slice(0, 200),
            mimeType: f.mimetype,
            fileSize: f.size,
            storageKey: f.filename,
            documentKind: 'customer_upload',
          });
        }

        await db.insert(consentRecords).values({
          userUid,
          referenceNo,
          consentType: 'service_assistance_privacy',
          consentVersion: 'v1.0',
          accepted: true,
        });

        if (userUid) {
          await db.insert(notifications).values({
            userUid,
            titleEn: `Request Submitted (${referenceNo})`,
            titleNe: `अनुरोध दर्ता भयो (${referenceNo})`,
            messageEn: `Your NagrikSewa assistance request for "${created.serviceTitle}" has been received.`,
            messageNe: `"${created.serviceTitle}" को लागि तपाईंको नागरिक सेवा सहायता अनुरोध प्राप्त भएको छ।`,
            type: 'request_update',
            linkUrl: `/track-request?ref=${referenceNo}`,
          });
        }

        await logAudit(
          userUid || 'guest',
          req.profile?.email || String(applicantEmail),
          'create_service_request',
          'service_request',
          referenceNo,
          `Service: ${created.serviceTitle}`
        );

        res.status(201).json({ request: created, referenceNo });
      } catch (error: unknown) {
        console.error('Create request failed:', error);
        const msg = error instanceof Error ? error.message : 'Unable to submit service request.';
        res.status(500).json({ error: msg });
      }
    }
  );

  // Public Tracking (non-PII status summary)
  app.get('/api/track', async (req, res) => {
    try {
      await ensureSeeded();
      const ref = String(req.query.ref || '').trim().toUpperCase();
      if (!ref) {
        return res.status(400).json({ error: 'Please enter a NagrikSewa reference number.' });
      }

      if (ref.startsWith('NS-REQ-')) {
        const [reqRow] = await db
          .select({
            referenceNo: serviceRequests.referenceNo,
            serviceTitle: serviceRequests.serviceTitle,
            serviceType: serviceRequests.serviceType,
            status: serviceRequests.status,
            assistanceFeeNpr: serviceRequests.assistanceFeeNpr,
            paymentStatus: serviceRequests.paymentStatus,
            adminNotes: serviceRequests.adminNotes,
            createdAt: serviceRequests.createdAt,
            updatedAt: serviceRequests.updatedAt,
          })
          .from(serviceRequests)
          .where(eq(serviceRequests.referenceNo, ref))
          .limit(1);

        if (!reqRow) {
          return res.status(404).json({ error: 'No NagrikSewa service request found with that reference number.' });
        }
        return res.json({ kind: 'service_request', record: reqRow });
      }

      if (ref.startsWith('NS-REP-')) {
        const [repRow] = await db
          .select({
            referenceNo: reports.referenceNo,
            category: reports.category,
            institutionOrOffice: reports.institutionOrOffice,
            incidentDate: reports.incidentDate,
            status: reports.status,
            adminResponse: reports.adminResponse,
            createdAt: reports.createdAt,
            updatedAt: reports.updatedAt,
          })
          .from(reports)
          .where(eq(reports.referenceNo, ref))
          .limit(1);

        if (!repRow) {
          return res.status(404).json({ error: 'No NagrikSewa report found with that reference number.' });
        }
        return res.json({ kind: 'public_report', record: repRow });
      }

      if (ref.startsWith('NS-BKG-')) {
        const [bkgRow] = await db
          .select({
            referenceNo: bookingOrders.referenceNo,
            serviceTitle: bookingOrders.serviceTitle,
            division: bookingOrders.division,
            status: bookingOrders.status,
            amountNpr: bookingOrders.amountNpr,
            paymentProvider: bookingOrders.paymentProvider,
            paymentStatus: bookingOrders.paymentStatus,
            esewaRef: bookingOrders.esewaRef,
            adminNotes: bookingOrders.adminNotes,
            createdAt: bookingOrders.createdAt,
            updatedAt: bookingOrders.updatedAt,
          })
          .from(bookingOrders)
          .where(eq(bookingOrders.referenceNo, ref))
          .limit(1);

        if (!bkgRow) {
          return res.status(404).json({ error: 'No booking or eSewa billing found with that reference number.' });
        }
        return res.json({ kind: 'booking_order', record: bkgRow });
      }

      if (ref.startsWith('NS-ORD-')) {
        const [ordRow] = await db
          .select({
            orderNo: shopOrders.orderNo,
            orderStatus: shopOrders.orderStatus,
            paymentMethod: shopOrders.paymentMethod,
            paymentStatus: shopOrders.paymentStatus,
            paymentRef: shopOrders.paymentRef,
            subtotalNpr: shopOrders.subtotalNpr,
            deliveryFeeNpr: shopOrders.deliveryFeeNpr,
            totalNpr: shopOrders.totalNpr,
            province: shopOrders.province,
            district: shopOrders.district,
            adminNotes: shopOrders.adminNotes,
            createdAt: shopOrders.createdAt,
            updatedAt: shopOrders.updatedAt,
          })
          .from(shopOrders)
          .where(eq(shopOrders.orderNo, ref))
          .limit(1);

        if (!ordRow) {
          return res.status(404).json({ error: 'No shop order found with that reference number.' });
        }
        return res.json({ kind: 'shop_order', record: ordRow });
      }

      return res.status(404).json({
        error: 'Invalid reference prefix. Use NS-REQ-..., NS-BKG-..., NS-ORD-..., or NS-REP-...',
      });
    } catch (error) {
      console.error('Tracking lookup failed:', error);
      res.status(500).json({ error: 'Unable to track reference number.' });
    }
  });

  // Public Reporting & Complaint Portal
  app.post(
    '/api/reports',
    rateLimit(10, 60_000),
    optionalAuth,
    upload.array('files', 3),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const {
          category,
          provinceId,
          districtId,
          municipalityId,
          wardNumber,
          institutionOrOffice,
          description,
          incidentDate,
          isAnonymous,
          contactPreference,
          contactValue,
          privacyConsent,
        } = req.body;

        if (!category || !description || !incidentDate) {
          return res.status(400).json({
            error: 'Category, incident date, and issue description are required.',
          });
        }
        if (privacyConsent !== true && privacyConsent !== 'true') {
          return res.status(400).json({
            error: 'Privacy consent is required before submitting a report.',
          });
        }

        const anonymousFlag = isAnonymous === true || isAnonymous === 'true';
        const referenceNo = generateRefNo('NS-REP');
        const userUid = anonymousFlag ? '' : req.profile?.uid || '';

        const [created] = await db
          .insert(reports)
          .values({
            referenceNo,
            userUid,
            category: String(category).slice(0, 100),
            provinceId: provinceId ? Number(provinceId) : null,
            districtId: districtId ? Number(districtId) : null,
            municipalityId: municipalityId ? Number(municipalityId) : null,
            wardNumber: wardNumber ? Number(wardNumber) : null,
            institutionOrOffice: String(institutionOrOffice || '').slice(0, 200),
            description: String(description).slice(0, 4000),
            incidentDate: String(incidentDate).slice(0, 30),
            isAnonymous: anonymousFlag,
            contactPreference: anonymousFlag
              ? 'none'
              : String(contactPreference || 'email').slice(0, 40),
            contactValue: anonymousFlag ? '' : String(contactValue || '').slice(0, 160),
            privacyConsent: true,
            status: 'submitted',
          })
          .returning();

        const files = (req.files as Express.Multer.File[]) || [];
        for (const f of files) {
          await db.insert(reportAttachments).values({
            reportId: created.id,
            fileName: f.originalname.slice(0, 200),
            mimeType: f.mimetype,
            fileSize: f.size,
            storageKey: f.filename,
          });
        }

        await db.insert(consentRecords).values({
          userUid,
          referenceNo,
          consentType: 'public_report_privacy',
          consentVersion: 'v1.0',
          accepted: true,
        });

        res.status(201).json({ report: created, referenceNo });
      } catch (error: unknown) {
        console.error('Report submission failed:', error);
        res.status(500).json({ error: 'Unable to submit report.' });
      }
    }
  );

  // Support, Contact, Incorrect Info & Abuse Tickets
  app.post('/api/support', rateLimit(15, 60_000), optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const { name, email, phone, subject, message, ticketType } = req.body;
      if (!name || !email || !subject || !message) {
        return res.status(400).json({ error: 'Name, email, subject, and message are required.' });
      }
      const allowedTypes = new Set(['contact', 'support', 'incorrect_info', 'abuse']);
      const safeType = allowedTypes.has(String(ticketType)) ? String(ticketType) : 'contact';

      const [ticket] = await db
        .insert(supportTickets)
        .values({
          userUid: req.profile?.uid || '',
          name: String(name).slice(0, 120),
          email: String(email).slice(0, 160),
          phone: String(phone || '').slice(0, 40),
          subject: String(subject).slice(0, 200),
          message: String(message).slice(0, 4000),
          ticketType: safeType,
          status: 'open',
        })
        .returning();

      res.status(201).json({ ticket });
    } catch (error) {
      console.error('Support ticket failed:', error);
      res.status(500).json({ error: 'Unable to submit message.' });
    }
  });

  // Payment initiation (architectural record; real gateways require merchant credentials)
  app.post('/api/payments/initiate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { requestId, provider } = req.body;
      const allowedProviders = new Set(['esewa', 'khalti', 'fonepay', 'bank_transfer']);
      if (!requestId || !allowedProviders.has(String(provider))) {
        return res.status(400).json({ error: 'Valid requestId and Nepal payment provider are required.' });
      }

      const [reqRow] = await db
        .select()
        .from(serviceRequests)
        .where(eq(serviceRequests.id, Number(requestId)))
        .limit(1);

      if (!reqRow || reqRow.userUid !== req.profile!.uid) {
        return res.status(404).json({ error: 'Service request not found for your account.' });
      }

      const transactionRef = `NS-PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const [payment] = await db
        .insert(payments)
        .values({
          requestId: reqRow.id,
          userUid: req.profile!.uid,
          provider: String(provider),
          amountNpr: reqRow.assistanceFeeNpr,
          transactionRef,
          status: 'pending_merchant_config',
          receiptNo: '',
        })
        .returning();

      res.status(201).json({
        payment,
        gatewayConfigured: false,
        message:
          'Payment intent recorded. Live eSewa / Khalti / Fonepay / Bank verification requires official merchant credentials in server configuration; no fake transaction was simulated.',
      });
    } catch (error) {
      console.error('Payment initiation failed:', error);
      res.status(500).json({ error: 'Unable to record payment initiation.' });
    }
  });

  // Email / Password Registration, Login & Forgot-Password Endpoints
  app.post('/api/auth/register', rateLimit(10, 60_000), async (req, res) => {
    try {
      await ensureSeeded();
      const fullName = String(req.body?.fullName || '').trim().slice(0, 120);
      const gender = String(req.body?.gender || '').trim().slice(0, 30);
      const dateOfBirth = String(req.body?.dateOfBirth || '').trim().slice(0, 30);
      const rawDobBs = String(req.body?.dobBs || '').trim().slice(0, 30);
      const provinceId = req.body?.provinceId ? Number(req.body.provinceId) || null : null;
      const accountDetailsCompleted = Boolean(req.body?.accountDetailsCompleted);
      const address = String(req.body?.address || '').trim().slice(0, 240);
      const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
      const phone = String(req.body?.phone || '').trim().slice(0, 40);
      const occupationType = sanitizeOccupationType(req.body?.occupationType);
      const occDetails = parseOccupationDetails(req.body?.occupationDetailsJson);
      const dobBs = rawDobBs || occDetails.dobBs || '';
      if (dobBs && !occDetails.dobBs) occDetails.dobBs = dobBs;
      const privacySettings = {
        ...DEFAULT_PRIVACY_SETTINGS,
        consentUpdatedAt: new Date().toISOString(),
      };
      const password = String(req.body?.password || '');
      const confirmPassword = String(req.body?.confirmPassword || '');

      if (!fullName || !gender || !address || !email || !phone || !password) {
        return res.status(400).json({
          error: 'Please fill in Name, Gender, Address, Email, Mobile Number, and Password.',
        });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }
      if (phone.replace(/\D/g, '').length < 7) {
        return res.status(400).json({ error: 'Please enter a valid mobile number.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      }
      if (password !== confirmPassword) {
        return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
      }

      const [existing] = await db
        .select()
        .from(profiles)
        .where(sql`lower(${profiles.email}) = ${email}`)
        .limit(1);

      const pwHash = hashPassword(password);

      let createdProfile;
      if (existing) {
        if (!existing.uid.startsWith('pending:')) {
          return res.status(409).json({
            error: 'An account with this email already exists. Please sign in or use Forgot Password.',
          });
        }
        const uid = `local:${crypto.randomUUID()}`;
        const [upgraded] = await db
          .update(profiles)
          .set({
            uid,
            email,
            fullName,
            phone,
            gender,
            address,
            dateOfBirth,
            dobBs,
            provinceId,
            accountDetailsCompleted,
            occupationType,
            occupationDetailsJson: JSON.stringify(occDetails),
            privacySettingsJson: JSON.stringify(privacySettings),
            passwordHash: pwHash,
            isActive: true,
            authProvider: 'password',
            loginCount: 1,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, existing.id))
          .returning();
        createdProfile = upgraded;
      } else {
        const uid = `local:${crypto.randomUUID()}`;
        const assignedRole: UserRole =
          email === 'ravishanker2054@gmail.com' ? 'super_admin' : 'customer';
        const now = new Date();
        const [inserted] = await db
          .insert(profiles)
          .values({
            uid,
            email,
            fullName,
            phone,
            gender,
            address,
            dateOfBirth,
            dobBs,
            provinceId,
            accountDetailsCompleted,
            occupationType,
            occupationDetailsJson: JSON.stringify(occDetails),
            privacySettingsJson: JSON.stringify(privacySettings),
            passwordHash: pwHash,
            role: assignedRole,
            preferredLanguage: 'en',
            isActive: true,
            authProvider: 'password',
            loginCount: 1,
            lastLoginAt: now,
          })
          .returning();
        createdProfile = inserted;
      }

      const token = issueLocalSessionToken(createdProfile.uid);
      await logAudit(
        createdProfile.uid,
        createdProfile.email,
        'register_account',
        'profile',
        String(createdProfile.id),
        'Citizen registered with email & password'
      );

      return res.status(201).json({
        token,
        profile: sanitizeProfile(createdProfile),
        unreadNotifications: 0,
      });
    } catch (error) {
      console.error('Registration failed:', error);
      return res.status(500).json({ error: 'Unable to register account.' });
    }
  });

  app.post('/api/auth/login', rateLimit(15, 60_000), async (req, res) => {
    try {
      await ensureSeeded();
      const identifier = String(req.body?.identifier || req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!identifier || !password) {
        return res.status(400).json({ error: 'Email/Mobile and Password are required.' });
      }

      const [userRow] = await db
        .select()
        .from(profiles)
        .where(
          or(
            sql`lower(${profiles.email}) = ${identifier}`,
            eq(profiles.phone, identifier)
          )
        )
        .limit(1);

      if (!userRow || !userRow.passwordHash || !verifyPassword(password, userRow.passwordHash)) {
        return res.status(401).json({
          error: 'Invalid credentials. If you registered via Google, please continue with Google or ask an Admin to set a password.',
        });
      }

      if (!userRow.isActive) {
        return res.status(403).json({ error: 'Your account is currently deactivated. Contact support.' });
      }

      const updatedLoginProfile = await recordUserLogin(userRow.id, 'password');
      const token = issueLocalSessionToken(userRow.uid);
      const unreadCountRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(and(eq(notifications.userUid, userRow.uid), eq(notifications.isRead, false)));

      await logAudit(
        userRow.uid,
        userRow.email,
        'login_password',
        'profile',
        String(userRow.id),
        'Signed in with email/mobile & password'
      );

      return res.json({
        token,
        profile: updatedLoginProfile || sanitizeProfile(userRow),
        unreadNotifications: unreadCountRes[0]?.count ?? 0,
      });
    } catch (error) {
      console.error('Email login failed:', error);
      return res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/auth/forgot-password', rateLimit(5, 60_000), async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
      const phone = String(req.body?.phone || '').trim().slice(0, 40);
      const note = String(req.body?.note || '').trim().slice(0, 500);

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid registered email address.' });
      }

      const [matched] = await db
        .select()
        .from(profiles)
        .where(sql`lower(${profiles.email}) = ${email}`)
        .limit(1);

      if (matched) {
        await db.insert(supportTickets).values({
          userUid: matched.uid,
          name: matched.fullName || email,
          email: matched.email,
          phone: phone || matched.phone || '',
          subject: `Password Recovery Request (${matched.email})`,
          message:
            note ||
            `User requested password reset assistance via /forgot-password. Registered phone entered: ${phone || 'N/A'}.`,
          ticketType: 'password_reset',
          status: 'open',
        });

        await logAudit(
          matched.uid,
          matched.email,
          'password_reset_requested',
          'profile',
          String(matched.id),
          'Password reset assistance request logged'
        );
      }

      return res.json({
        ok: true,
        message:
          'If an account matches this email address, your recovery request has been recorded. Our Admin team can update your email or reset your login password via the Admin Panel.',
      });
    } catch (error) {
      console.error('Forgot password request failed:', error);
      return res.status(500).json({ error: 'Unable to process password recovery request.' });
    }
  });

  // Authenticated Customer Endpoints
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const unreadCountRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(
          and(eq(notifications.userUid, req.profile!.uid), eq(notifications.isRead, false))
        );
      res.json({
        profile: req.profile,
        unreadNotifications: unreadCountRes[0]?.count ?? 0,
      });
    } catch (error) {
      console.error('Profile fetch failed:', error);
      res.status(500).json({ error: 'Unable to load profile.' });
    }
  });

  app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const {
        fullName,
        phone,
        gender,
        address,
        dateOfBirth,
        dobBs,
        accountDetailsCompleted,
        occupationType,
        occupationDetailsJson,
        privacySettingsJson,
        headline,
        bio,
        expertise,
        isMentor,
        officeName,
        officeAddress,
        partnerPosition,
        avatarUrl,
        provinceId,
        districtId,
        municipalityId,
        preferredLanguage,
      } = req.body;
      const lang =
        preferredLanguage === 'ne'
          ? 'ne'
          : preferredLanguage === 'en'
          ? 'en'
          : req.profile!.preferredLanguage || 'en';

      const nextOccupationType =
        occupationType !== undefined
          ? sanitizeOccupationType(occupationType)
          : sanitizeOccupationType(req.profile!.occupationType);

      const nextOccDetails =
        occupationDetailsJson !== undefined
          ? parseOccupationDetails(occupationDetailsJson)
          : parseOccupationDetails(req.profile!.occupationDetailsJson);

      const nextDobBs =
        typeof dobBs === 'string'
          ? dobBs.trim().slice(0, 30)
          : nextOccDetails.dobBs || req.profile!.dobBs || '';
      if (nextDobBs && nextOccDetails.dobBs !== nextDobBs) {
        nextOccDetails.dobBs = nextDobBs;
      }

      const nextPrivacySettings =
        privacySettingsJson !== undefined
          ? {
              ...parsePrivacySettings(privacySettingsJson),
              consentUpdatedAt: new Date().toISOString(),
            }
          : parsePrivacySettings(req.profile!.privacySettingsJson);

      const nextDob =
        typeof dateOfBirth === 'string'
          ? dateOfBirth.trim().slice(0, 30)
          : req.profile!.dateOfBirth || '';

      const nextAccountDetailsCompleted =
        typeof accountDetailsCompleted === 'boolean'
          ? accountDetailsCompleted
          : Boolean(req.profile!.accountDetailsCompleted);

      const [updated] = await db
        .update(profiles)
        .set({
          fullName: typeof fullName === 'string' ? fullName.trim().slice(0, 120) : req.profile!.fullName,
          phone: typeof phone === 'string' ? phone.trim().slice(0, 40) : req.profile!.phone,
          gender: typeof gender === 'string' ? gender.trim().slice(0, 30) : req.profile!.gender,
          address: typeof address === 'string' ? address.trim().slice(0, 240) : req.profile!.address,
          dateOfBirth: nextDob,
          dobBs: nextDobBs,
          accountDetailsCompleted: nextAccountDetailsCompleted,
          occupationType: nextOccupationType,
          occupationDetailsJson: JSON.stringify(nextOccDetails),
          privacySettingsJson: JSON.stringify(nextPrivacySettings),
          headline: typeof headline === 'string' ? headline.trim().slice(0, 180) : req.profile!.headline,
          bio: typeof bio === 'string' ? bio.trim().slice(0, 1000) : req.profile!.bio,
          expertise: typeof expertise === 'string' ? expertise.trim().slice(0, 300) : req.profile!.expertise,
          isMentor: typeof isMentor === 'boolean' ? isMentor : req.profile!.isMentor,
          officeName: typeof officeName === 'string' ? officeName.trim().slice(0, 160) : req.profile!.officeName,
          officeAddress: typeof officeAddress === 'string' ? officeAddress.trim().slice(0, 240) : req.profile!.officeAddress,
          partnerPosition: typeof partnerPosition === 'string' ? partnerPosition.trim().slice(0, 140) : req.profile!.partnerPosition,
          avatarUrl: avatarUrl !== undefined ? sanitizeSafeUrl(avatarUrl) : req.profile!.avatarUrl,
          provinceId:
            provinceId !== undefined ? (provinceId ? Number(provinceId) : null) : req.profile!.provinceId,
          districtId:
            districtId !== undefined ? (districtId ? Number(districtId) : null) : req.profile!.districtId,
          municipalityId:
            municipalityId !== undefined
              ? municipalityId
                ? Number(municipalityId)
                : null
              : req.profile!.municipalityId,
          preferredLanguage: lang,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, req.profile!.id))
        .returning();

      if (privacySettingsJson !== undefined) {
        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_privacy_preferences',
          'profile',
          String(req.profile!.id),
          `Visibility=${nextPrivacySettings.operatorVisibility}, EmailAlerts=${nextPrivacySettings.emailNotifications}`
        );
      }

      res.json({ profile: sanitizeProfile(updated) });
    } catch (error) {
      console.error('Profile update failed:', error);
      res.status(500).json({ error: 'Unable to update profile.' });
    }
  });

  app.patch('/api/me/password', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentPassword = String(req.body?.currentPassword || '');
      const newPassword = String(req.body?.newPassword || '');
      const confirmPassword = String(req.body?.confirmPassword || '');

      if (newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      }
      if (newPassword !== confirmPassword) {
        return res.status(400).json({ error: 'New password and confirmation do not match.' });
      }

      const [row] = await db
        .select()
        .from(profiles)
        .where(eq(profiles.id, req.profile!.id))
        .limit(1);

      if (!row) return res.status(404).json({ error: 'Account not found.' });

      if (row.passwordHash && !verifyPassword(currentPassword, row.passwordHash)) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }

      const [updated] = await db
        .update(profiles)
        .set({
          passwordHash: hashPassword(newPassword),
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, row.id))
        .returning();

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'self_update_password',
        'profile',
        String(row.id),
        'User updated account password'
      );

      return res.json({ profile: sanitizeProfile(updated) });
    } catch (error) {
      console.error('Password change failed:', error);
      return res.status(500).json({ error: 'Unable to update password.' });
    }
  });

  app.post('/api/me/login-sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const provider = req.user ? 'google' : String(req.body?.authProvider || 'password');
      const updated = await recordUserLogin(req.profile!.id, provider);
      const unreadCountRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(and(eq(notifications.userUid, req.profile!.uid), eq(notifications.isRead, false)));
      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'login_session_recorded',
        'profile',
        String(req.profile!.id),
        `Recorded lifetime login via ${provider}`
      );
      return res.json({
        profile: updated || req.profile,
        unreadNotifications: unreadCountRes[0]?.count ?? 0,
      });
    } catch (error) {
      console.error('Login sync failed:', error);
      return res.status(500).json({ error: 'Unable to record login session.' });
    }
  });

  app.post('/api/me/deletion-request', requireAuth, async (_req: AuthRequest, res) => {
    return res.status(403).json({
      error:
        'Account self-deletion is disabled. All citizen and user records are retained permanently for lifetime verification and audit history.',
    });
  });

  app.delete('/api/me/deletion-request', requireAuth, async (_req: AuthRequest, res) => {
    return res.status(403).json({
      error:
        'Account self-deletion is disabled. All citizen and user records are retained permanently for lifetime verification and audit history.',
    });
  });

  app.get('/api/me/export', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.profile!.uid;
      const [reqRows, vaultRows, notifRows] = await Promise.all([
        db
          .select({
            referenceNo: serviceRequests.referenceNo,
            serviceTitle: serviceRequests.serviceTitle,
            serviceType: serviceRequests.serviceType,
            status: serviceRequests.status,
            assistanceFeeNpr: serviceRequests.assistanceFeeNpr,
            createdAt: serviceRequests.createdAt,
          })
          .from(serviceRequests)
          .where(eq(serviceRequests.userUid, uid))
          .orderBy(desc(serviceRequests.createdAt)),
        db
          .select({
            id: citizenDocuments.id,
            categoryCode: citizenDocuments.categoryCode,
            title: citizenDocuments.title,
            documentNumber: citizenDocuments.documentNumber,
            issuedDate: citizenDocuments.issuedDate,
            expiryDate: citizenDocuments.expiryDate,
            issuingAuthority: citizenDocuments.issuingAuthority,
            side: citizenDocuments.side,
            fileName: citizenDocuments.fileName,
            mimeType: citizenDocuments.mimeType,
            fileSize: citizenDocuments.fileSize,
            createdAt: citizenDocuments.createdAt,
          })
          .from(citizenDocuments)
          .where(eq(citizenDocuments.userUid, uid))
          .orderBy(desc(citizenDocuments.createdAt)),
        db
          .select({
            id: notifications.id,
            titleEn: notifications.titleEn,
            titleNe: notifications.titleNe,
            messageEn: notifications.messageEn,
            isRead: notifications.isRead,
            createdAt: notifications.createdAt,
          })
          .from(notifications)
          .where(eq(notifications.userUid, uid))
          .orderBy(desc(notifications.createdAt)),
      ]);

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'export_personal_data',
        'profile',
        String(req.profile!.id),
        'User exported personal account & privacy archive'
      );

      res.json({
        exportedAt: new Date().toISOString(),
        platform: 'NagrikSewa.com',
        account: {
          email: req.profile!.email,
          fullName: req.profile!.fullName,
          phone: req.profile!.phone,
          gender: req.profile!.gender,
          dateOfBirth: req.profile!.dateOfBirth,
          dobBs: req.profile!.dobBs,
          provinceId: req.profile!.provinceId,
          accountDetailsCompleted: req.profile!.accountDetailsCompleted,
          address: req.profile!.address,
          preferredLanguage: req.profile!.preferredLanguage,
          occupationType: req.profile!.occupationType,
          occupationDetails: parseOccupationDetails(req.profile!.occupationDetailsJson),
          privacySettings: parsePrivacySettings(req.profile!.privacySettingsJson),
          lifetimeRetention: true,
          authProvider: req.profile!.authProvider || 'google',
          loginCount: req.profile!.loginCount ?? 1,
          memberSince: req.profile!.createdAt || null,
          lastLoginAt: req.profile!.lastLoginAt || null,
        },
        citizenDocumentVault: vaultRows,
        serviceRequests: reqRows,
        notifications: notifRows,
      });
    } catch (error) {
      console.error('Data export failed:', error);
      res.status(500).json({ error: 'Unable to export personal data.' });
    }
  });

  app.get('/api/dashboard/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.profile!.uid;
      const [
        reqRows,
        docRows,
        vaultRows,
        notifRows,
        payRows,
        ticketRows,
        repRows,
        bkgRows,
        shopOrdRows,
        myCommunityPostsRows,
        myReplyCountRes,
        myFollowerCountRes,
        myFollowingCountRes,
      ] = await Promise.all([
        db
          .select()
          .from(serviceRequests)
          .where(eq(serviceRequests.userUid, uid))
          .orderBy(desc(serviceRequests.createdAt)),
        db
          .select()
          .from(applicationDocuments)
          .where(eq(applicationDocuments.userUid, uid))
          .orderBy(desc(applicationDocuments.uploadedAt)),
        db
          .select()
          .from(citizenDocuments)
          .where(eq(citizenDocuments.userUid, uid))
          .orderBy(desc(citizenDocuments.updatedAt)),
        db
          .select()
          .from(notifications)
          .where(eq(notifications.userUid, uid))
          .orderBy(desc(notifications.createdAt)),
        db
          .select()
          .from(payments)
          .where(eq(payments.userUid, uid))
          .orderBy(desc(payments.createdAt)),
        db
          .select()
          .from(supportTickets)
          .where(eq(supportTickets.userUid, uid))
          .orderBy(desc(supportTickets.createdAt)),
        db
          .select()
          .from(reports)
          .where(eq(reports.userUid, uid))
          .orderBy(desc(reports.createdAt)),
        db
          .select()
          .from(bookingOrders)
          .where(
            req.profile!.email
              ? or(eq(bookingOrders.userUid, uid), sql`lower(${bookingOrders.applicantEmail}) = ${req.profile!.email.toLowerCase()}`)
              : eq(bookingOrders.userUid, uid)
          )
          .orderBy(desc(bookingOrders.createdAt)),
        db
          .select()
          .from(shopOrders)
          .where(
            req.profile!.email
              ? or(eq(shopOrders.userUid, uid), sql`lower(${shopOrders.customerEmail}) = ${req.profile!.email.toLowerCase()}`)
              : eq(shopOrders.userUid, uid)
          )
          .orderBy(desc(shopOrders.createdAt)),
        db
          .select()
          .from(communityPosts)
          .where(eq(communityPosts.authorUid, uid))
          .orderBy(desc(communityPosts.createdAt))
          .limit(20),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(postComments)
          .where(eq(postComments.authorUid, uid)),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(userFollows)
          .where(eq(userFollows.followingUid, uid)),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(userFollows)
          .where(eq(userFollows.followerUid, uid)),
      ]);

      res.json({
        requests: reqRows,
        documents: docRows,
        citizenDocuments: vaultRows,
        notifications: notifRows,
        payments: payRows,
        tickets: ticketRows,
        reports: repRows,
        bookings: bkgRows,
        shopOrders: shopOrdRows,
        communitySummary: {
          postsCount: myCommunityPostsRows.length,
          repliesCount: myReplyCountRes[0]?.count ?? 0,
          followersCount: myFollowerCountRes[0]?.count ?? 0,
          followingCount: myFollowingCountRes[0]?.count ?? 0,
          myPosts: myCommunityPostsRows,
        },
      });
    } catch (error) {
      console.error('Customer dashboard overview failed:', error);
      res.status(500).json({ error: 'Unable to load dashboard data.' });
    }
  });

  app.patch('/api/dashboard/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const [updated] = await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.id, id), eq(notifications.userUid, req.profile!.uid)))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Notification not found.' });
      res.json({ notification: updated });
    } catch (error) {
      console.error('Mark notification read failed:', error);
      res.status(500).json({ error: 'Unable to update notification.' });
    }
  });

  // Secure Document Download (strict ownership or admin/operator authorization)
  app.get('/api/documents/:id/download', requireAuth, async (req: AuthRequest, res) => {
    try {
      const docId = Number(req.params.id);
      const [doc] = await db
        .select()
        .from(applicationDocuments)
        .where(eq(applicationDocuments.id, docId))
        .limit(1);

      if (!doc) return res.status(404).json({ error: 'Document not found.' });

      const role = req.profile!.role;
      const isOwner = doc.userUid === req.profile!.uid;
      const isAdmin = role === 'super_admin' || role === 'admin';
      let isAssignedOperator = false;
      if (role === 'service_operator') {
        const [reqRow] = await db
          .select()
          .from(serviceRequests)
          .where(eq(serviceRequests.id, doc.requestId))
          .limit(1);
        isAssignedOperator = reqRow?.assignedOperatorUid === req.profile!.uid;
      }

      if (!isOwner && !isAdmin && !isAssignedOperator) {
        return res.status(403).json({ error: 'You are not authorized to access this document.' });
      }

      const resolvedPath = path.resolve(UPLOAD_DIR, doc.storageKey);
      if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
        return res.status(404).json({ error: 'Stored file not found.' });
      }

      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.fileName)}"`);
      res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
      return res.sendFile(resolvedPath);
    } catch (error) {
      console.error('Document download failed:', error);
      res.status(500).json({ error: 'Unable to download document.' });
    }
  });

  // Helper to safely delete an uploaded file confined inside UPLOAD_DIR
  function safeUnlinkUploadedFile(storageKey: string | undefined | null) {
    if (!storageKey) return;
    const resolved = path.resolve(UPLOAD_DIR, storageKey);
    if (resolved.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(resolved)) {
      try {
        fs.unlinkSync(resolved);
      } catch (err) {
        console.error('Failed to remove stored file:', err);
      }
    }
  }

  // Personal Citizen Document Wallet (Nagarik App-style Vault: Upload, Update, Delete, View/Download)
  app.get('/api/citizen-documents', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await db
        .select()
        .from(citizenDocuments)
        .where(eq(citizenDocuments.userUid, req.profile!.uid))
        .orderBy(desc(citizenDocuments.updatedAt));
      res.json({ documents: rows });
    } catch (error) {
      console.error('Citizen documents list failed:', error);
      res.status(500).json({ error: 'Unable to load citizen documents.' });
    }
  });

  app.post(
    '/api/citizen-documents',
    requireAuth,
    upload.single('file'),
    async (req: AuthRequest, res) => {
      try {
        const file = req.file;
        if (!file) {
          return res.status(400).json({ error: 'Please attach a document file (PDF, JPG, PNG, WEBP, DOC, DOCX, TXT).' });
        }

        const categoryCode = String(req.body?.categoryCode || '').trim().slice(0, 80);
        const title = String(req.body?.title || '').trim().slice(0, 180);
        if (!categoryCode || !title) {
          safeUnlinkUploadedFile(file.filename);
          return res.status(400).json({ error: 'Document category and title are required.' });
        }

        const documentNumber = String(req.body?.documentNumber || '').trim().slice(0, 120);
        const issuedDate = String(req.body?.issuedDate || '').trim().slice(0, 40);
        const expiryDate = String(req.body?.expiryDate || '').trim().slice(0, 40);
        const issuingAuthority = String(req.body?.issuingAuthority || '').trim().slice(0, 180);
        const rawSide = String(req.body?.side || 'full').trim().slice(0, 40);
        const allowedSides = new Set(['full', 'front', 'back', 'transcript', 'other']);
        const side = allowedSides.has(rawSide) ? rawSide : 'full';
        const notes = String(req.body?.notes || '').trim().slice(0, 1000);

        const [created] = await db
          .insert(citizenDocuments)
          .values({
            userUid: req.profile!.uid,
            categoryCode,
            title,
            documentNumber,
            issuedDate,
            expiryDate,
            issuingAuthority,
            side,
            notes,
            fileName: file.originalname.slice(0, 200),
            mimeType: file.mimetype,
            fileSize: file.size,
            storageKey: file.filename,
          })
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'upload_citizen_document',
          'citizen_document',
          String(created.id),
          `Uploaded ${categoryCode}: ${title}`
        );

        res.status(201).json({ document: created });
      } catch (error) {
        if (req.file) safeUnlinkUploadedFile(req.file.filename);
        console.error('Citizen document upload failed:', error);
        res.status(500).json({ error: 'Unable to save citizen document.' });
      }
    }
  );

  app.patch(
    '/api/citizen-documents/:id',
    requireAuth,
    upload.single('file'),
    async (req: AuthRequest, res) => {
      try {
        const docId = Number(req.params.id);
        if (!Number.isInteger(docId) || docId <= 0) {
          if (req.file) safeUnlinkUploadedFile(req.file.filename);
          return res.status(400).json({ error: 'Invalid document ID.' });
        }

        const [existing] = await db
          .select()
          .from(citizenDocuments)
          .where(and(eq(citizenDocuments.id, docId), eq(citizenDocuments.userUid, req.profile!.uid)))
          .limit(1);

        if (!existing) {
          if (req.file) safeUnlinkUploadedFile(req.file.filename);
          return res.status(404).json({ error: 'Document not found in your personal wallet.' });
        }

        const nextCategory =
          typeof req.body?.categoryCode === 'string' && req.body.categoryCode.trim()
            ? req.body.categoryCode.trim().slice(0, 80)
            : existing.categoryCode;
        const nextTitle =
          typeof req.body?.title === 'string' && req.body.title.trim()
            ? req.body.title.trim().slice(0, 180)
            : existing.title;
        const nextDocNo =
          typeof req.body?.documentNumber === 'string'
            ? req.body.documentNumber.trim().slice(0, 120)
            : existing.documentNumber;
        const nextIssuedDate =
          typeof req.body?.issuedDate === 'string'
            ? req.body.issuedDate.trim().slice(0, 40)
            : existing.issuedDate;
        const nextExpiryDate =
          typeof req.body?.expiryDate === 'string'
            ? req.body.expiryDate.trim().slice(0, 40)
            : existing.expiryDate;
        const nextAuthority =
          typeof req.body?.issuingAuthority === 'string'
            ? req.body.issuingAuthority.trim().slice(0, 180)
            : existing.issuingAuthority;
        const allowedSides = new Set(['full', 'front', 'back', 'transcript', 'other']);
        const rawSide = typeof req.body?.side === 'string' ? req.body.side.trim().slice(0, 40) : existing.side;
        const nextSide = allowedSides.has(rawSide) ? rawSide : existing.side;
        const nextNotes =
          typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 1000) : existing.notes;

        const file = req.file;
        const [updated] = await db
          .update(citizenDocuments)
          .set({
            categoryCode: nextCategory,
            title: nextTitle,
            documentNumber: nextDocNo,
            issuedDate: nextIssuedDate,
            expiryDate: nextExpiryDate,
            issuingAuthority: nextAuthority,
            side: nextSide,
            notes: nextNotes,
            ...(file
              ? {
                  fileName: file.originalname.slice(0, 200),
                  mimeType: file.mimetype,
                  fileSize: file.size,
                  storageKey: file.filename,
                }
              : {}),
            updatedAt: new Date(),
          })
          .where(and(eq(citizenDocuments.id, docId), eq(citizenDocuments.userUid, req.profile!.uid)))
          .returning();

        if (file && existing.storageKey && existing.storageKey !== file.filename) {
          safeUnlinkUploadedFile(existing.storageKey);
        }

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_citizen_document',
          'citizen_document',
          String(docId),
          `Updated ${updated.categoryCode}: ${updated.title}${file ? ' (file replaced)' : ''}`
        );

        res.json({ document: updated });
      } catch (error) {
        if (req.file) safeUnlinkUploadedFile(req.file.filename);
        console.error('Citizen document update failed:', error);
        res.status(500).json({ error: 'Unable to update citizen document.' });
      }
    }
  );

  app.delete('/api/citizen-documents/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const docId = Number(req.params.id);
      if (!Number.isInteger(docId) || docId <= 0) {
        return res.status(400).json({ error: 'Invalid document ID.' });
      }

      const [existing] = await db
        .select()
        .from(citizenDocuments)
        .where(and(eq(citizenDocuments.id, docId), eq(citizenDocuments.userUid, req.profile!.uid)))
        .limit(1);

      if (!existing) {
        return res.status(404).json({ error: 'Document not found in your personal wallet.' });
      }

      await db
        .delete(citizenDocuments)
        .where(and(eq(citizenDocuments.id, docId), eq(citizenDocuments.userUid, req.profile!.uid)));

      safeUnlinkUploadedFile(existing.storageKey);

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'delete_citizen_document',
        'citizen_document',
        String(docId),
        `Deleted ${existing.categoryCode}: ${existing.title}`
      );

      res.json({ deleted: true, id: docId });
    } catch (error) {
      console.error('Citizen document delete failed:', error);
      res.status(500).json({ error: 'Unable to delete citizen document.' });
    }
  });

  app.get('/api/citizen-documents/:id/download', requireAuth, async (req: AuthRequest, res) => {
    try {
      const docId = Number(req.params.id);
      if (!Number.isInteger(docId) || docId <= 0) {
        return res.status(400).json({ error: 'Invalid document ID.' });
      }

      const [doc] = await db
        .select()
        .from(citizenDocuments)
        .where(eq(citizenDocuments.id, docId))
        .limit(1);

      if (!doc) {
        return res.status(404).json({ error: 'Document not found.' });
      }
      if (doc.userUid !== req.profile!.uid) {
        return res.status(403).json({ error: 'You are not authorized to access this personal document.' });
      }

      const resolvedPath = path.resolve(UPLOAD_DIR, doc.storageKey);
      if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
        return res.status(404).json({ error: 'Stored file not found.' });
      }

      const isSafeInline =
        req.query.preview === '1' &&
        (doc.mimeType === 'application/pdf' ||
          doc.mimeType === 'image/jpeg' ||
          doc.mimeType === 'image/png' ||
          doc.mimeType === 'image/webp');

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `${isSafeInline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(doc.fileName)}"`
      );
      if (isSafeInline) {
        res.setHeader('Content-Security-Policy', 'sandbox');
      }
      res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
      return res.sendFile(resolvedPath);
    } catch (error) {
      console.error('Citizen document download failed:', error);
      res.status(500).json({ error: 'Unable to download citizen document.' });
    }
  });

  // Helper to check Community Moderation permission
  async function canModerateCommunity(profile: AuthProfile): Promise<boolean> {
    if (profile.role === 'super_admin') return true;
    if (profile.role === 'customer') return false;
    try {
      const [settings] = await db.select().from(siteSettings).limit(1);
      const parsed: Partial<PermissionsMap> = settings?.permissionsJson
        ? JSON.parse(settings.permissionsJson)
        : {};
      const rolePerms = {
        ...DEFAULT_PERMISSIONS_MAP[profile.role],
        ...(parsed[profile.role] || {}),
      };
      return Boolean(rolePerms.manageCommunity);
    } catch {
      return Boolean(DEFAULT_PERMISSIONS_MAP[profile.role]?.manageCommunity);
    }
  }

  async function canManageContent(profile: AuthProfile): Promise<boolean> {
    if (profile.role === 'super_admin' || profile.role === 'admin') return true;
    if (profile.role === 'customer') return false;
    try {
      const [settings] = await db.select().from(siteSettings).limit(1);
      const parsed: Partial<PermissionsMap> = settings?.permissionsJson
        ? JSON.parse(settings.permissionsJson)
        : {};
      const rolePerms = {
        ...DEFAULT_PERMISSIONS_MAP[profile.role],
        ...(parsed[profile.role] || {}),
      };
      return Boolean(rolePerms.manageContent);
    } catch {
      return Boolean(DEFAULT_PERMISSIONS_MAP[profile.role]?.manageContent);
    }
  }

  function buildPublicMentorCard(
    p: typeof profiles.$inferSelect,
    followersCount: number,
    followingCount: number,
    postsCount: number,
    repliesCount: number,
    isFollowing: boolean
  ) {
    const occ = parseOccupationDetails(p.occupationDetailsJson);
    const derivedOfficeName =
      p.officeName || occ.officeName || occ.businessName || occ.schoolOrCollegeName || '';
    const derivedOfficeAddress =
      p.officeAddress || occ.officeAddress || occ.businessAddress || occ.schoolOrCollegeAddress || '';
    const derivedPosition =
      p.partnerPosition || occ.position || occ.businessRole || occ.studentLevel || '';

    let derivedHeadline = p.headline || '';
    let occupationSummary = '';
    if (derivedPosition || derivedOfficeName) {
      occupationSummary = [derivedPosition, derivedOfficeName].filter(Boolean).join(' · ');
      if (!derivedHeadline) derivedHeadline = occupationSummary || 'Verified Partner';
    } else if (p.occupationType === 'employee') {
      occupationSummary = [occ.position, occ.officeName].filter(Boolean).join(' · ');
      if (!derivedHeadline) derivedHeadline = occupationSummary || occ.employmentSector || 'Working Professional & Partner';
    } else if (p.occupationType === 'businessman') {
      occupationSummary = [occ.businessRole, occ.businessName, occ.businessType].filter(Boolean).join(' · ');
      if (!derivedHeadline) derivedHeadline = occupationSummary || 'Entrepreneur & Business Partner';
    } else if (p.occupationType === 'student') {
      occupationSummary = [occ.studentLevel, occ.schoolOrCollegeName].filter(Boolean).join(' · ');
      if (!derivedHeadline) derivedHeadline = occupationSummary || 'Academic & Peer Partner';
    } else if (!derivedHeadline) {
      derivedHeadline = 'Citizen Service Partner';
    }

    return {
      id: p.id,
      uid: p.uid,
      fullName: p.fullName || 'NagrikSewa Partner',
      phone: p.phone || '',
      gender: p.gender || '',
      dobBs: p.dobBs || '',
      headline: derivedHeadline,
      bio: p.bio || '',
      expertise: p.expertise || '',
      occupationType: p.occupationType || '',
      occupationSummary,
      address: p.address || '',
      location: p.address ? p.address.split(',').slice(-2).join(',').trim() : '',
      officeName: derivedOfficeName,
      officeAddress: derivedOfficeAddress,
      partnerPosition: derivedPosition,
      clientsFound: Number(p.clientsFound || 0),
      workDoneCount: Number(p.workDoneCount || 0),
      isPartnerFeatured: Boolean(p.isPartnerFeatured),
      isMentor: p.isMentor,
      avatarUrl: p.avatarUrl || '',
      role: p.role,
      followersCount,
      followingCount,
      postsCount,
      repliesCount,
      isFollowing,
      createdAt: p.createdAt,
    };
  }

  // Community & Mentor Media Upload (for any logged-in user)
  app.post(
    '/api/community/media',
    requireAuth,
    rateLimit(20, 60_000),
    mediaUpload.single('file'),
    async (req: AuthRequest, res) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'Please select an image or video file to upload.' });
        }
        const mediaUrl = `/api/media/${req.file.filename}`;
        const uploadedExt = path.extname(req.file.filename || req.file.originalname || '').toLowerCase();
        const isVideo =
          (req.file.mimetype || '').toLowerCase().startsWith('video/') || VIDEO_EXTS.has(uploadedExt);
        res.status(201).json({
          url: mediaUrl,
          fileName: req.file.originalname,
          mimeType: req.file.mimetype,
          mediaType: isVideo ? 'video' : 'image',
        });
      } catch (error) {
        console.error('Community media upload failed:', error);
        res.status(500).json({ error: 'Unable to upload media.' });
      }
    }
  );

  // Public/Authenticated Community & Mentor Feed (Supports tabs, mediaType, pagination, audience, saves & shared notices)
  app.get('/api/community/feed', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      await ensureSocialSchema();
      const scope = String(req.query.scope || 'all').trim();
      const tab = String(req.query.tab || '').trim();
      const mediaType = String(req.query.mediaType || '').trim();
      const topic = String(req.query.topic || '').trim();
      const authorUid = String(req.query.authorUid || '').trim();
      const batchGroupIdParam = req.query.batchGroupId ? Number(req.query.batchGroupId) : null;
      const q = String(req.query.q || '').trim().toLowerCase();
      const page = Math.max(1, Number(req.query.page || 1) || 1);
      const limit = Math.min(60, Math.max(1, Number(req.query.limit || 24) || 24));
      const viewerUid = req.profile?.uid || '';
      const isViewerStaff = Boolean(
        req.profile && ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(req.profile.role)
      );

      let followingUids: string[] = [];
      let friendUids: string[] = [];
      let savedPostIds: number[] = [];
      let memberBatchIds: number[] = [];

      if (viewerUid) {
        const [fRows, frRows, sRows, bmRows] = await Promise.all([
          db
            .select({ followingUid: userFollows.followingUid })
            .from(userFollows)
            .where(eq(userFollows.followerUid, viewerUid)),
          db
            .select()
            .from(friendRequests)
            .where(
              and(
                eq(friendRequests.status, 'accepted'),
                or(eq(friendRequests.senderUid, viewerUid), eq(friendRequests.receiverUid, viewerUid))
              )
            ),
          db
            .select({ postId: postSaves.postId })
            .from(postSaves)
            .where(eq(postSaves.userUid, viewerUid)),
          db
            .select({ groupId: batchGroupMembers.groupId })
            .from(batchGroupMembers)
            .where(eq(batchGroupMembers.userUid, viewerUid)),
        ]);
        followingUids = fRows.map((r) => r.followingUid);
        friendUids = frRows.map((r) => (r.senderUid === viewerUid ? r.receiverUid : r.senderUid));
        savedPostIds = sRows.map((r) => r.postId);
        memberBatchIds = bmRows.map((r) => r.groupId);
      }

      const followingSet = new Set(followingUids);
      const friendSet = new Set(friendUids);
      const savedSet = new Set(savedPostIds);
      const memberBatchSet = new Set(memberBatchIds);

      const [rawPosts, allProfiles, allLocalBiz, allNewsRows, allBatchRows] = await Promise.all([
        db
          .select()
          .from(communityPosts)
          .where(eq(communityPosts.isHidden, false))
          .orderBy(desc(communityPosts.isPinned), desc(communityPosts.createdAt))
          .limit(200),
        db.select().from(profiles).where(eq(profiles.isActive, true)),
        db.select({ ownerUid: localBusinesses.ownerUid, businessNameEn: localBusinesses.businessNameEn }).from(localBusinesses).where(eq(localBusinesses.isActive, true)),
        db.select().from(news),
        db.select().from(batchGroups).where(eq(batchGroups.isActive, true)),
      ]);

      const profileMap = new Map(allProfiles.map((p) => [p.uid, p]));
      const shopOwnerSet = new Set(allLocalBiz.map((b) => b.ownerUid).filter(Boolean));
      const newsMap = new Map(allNewsRows.map((n) => [n.id, n]));
      const batchMap = new Map(allBatchRows.map((bg) => [bg.id, bg]));

      // Respect audience & batch privacy visibility first
      let filtered = rawPosts.filter((p) => {
        if (p.batchGroupId) {
          const batch = batchMap.get(p.batchGroupId);
          if (!batch) return false;
          if (batch.privacy === 'friends') {
            if (!viewerUid) return false;
            const canSeeBatch =
              memberBatchSet.has(batch.id) ||
              batch.creatorUid === viewerUid ||
              friendSet.has(batch.creatorUid) ||
              isViewerStaff;
            if (!canSeeBatch) return false;
          }
        }
        if (!p.audience || p.audience === 'public') return true;
        if (!viewerUid) return false;
        if (p.authorUid === viewerUid || isViewerStaff) return true;
        if (p.audience === 'friends') return friendSet.has(p.authorUid);
        if (p.audience === 'followers') return followingSet.has(p.authorUid) || friendSet.has(p.authorUid);
        return true;
      });

      const activeTab = tab || scope;
      if (activeTab === 'following') {
        if (viewerUid) {
          const allowedSet = new Set([...followingUids, viewerUid]);
          filtered = filtered.filter((p) => allowedSet.has(p.authorUid));
        } else {
          filtered = [];
        }
      } else if (activeTab === 'friends') {
        if (viewerUid) {
          const allowedSet = new Set([...friendUids, viewerUid]);
          filtered = filtered.filter((p) => allowedSet.has(p.authorUid));
        } else {
          filtered = [];
        }
      } else if (activeTab === 'partners') {
        filtered = filtered.filter((p) => {
          const a = profileMap.get(p.authorUid);
          return Boolean(a && (a.isPartnerFeatured || a.isMentor) && p.authorUid !== 'partner:nagriksewa-official');
        });
      } else if (activeTab === 'official') {
        filtered = filtered.filter((p) => {
          const a = profileMap.get(p.authorUid);
          return (
            p.authorUid === 'partner:nagriksewa-official' ||
            p.postType === 'update' ||
            a?.role === 'super_admin' ||
            a?.role === 'admin'
          );
        });
      } else if (activeTab === 'batches') {
        filtered = filtered.filter((p) => Boolean(p.batchGroupId));
      } else if (activeTab === 'saved') {
        filtered = viewerUid ? filtered.filter((p) => savedSet.has(p.id)) : [];
      } else if (activeTab === 'questions') {
        filtered = filtered.filter((p) => p.postType === 'question');
      } else if (activeTab === 'pinned') {
        filtered = filtered.filter((p) => p.isPinned);
      } else if (activeTab === 'latest') {
        filtered = [...filtered].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }

      if (mediaType === 'reel') {
        filtered = filtered.filter((p) => p.postType === 'reel' || (Boolean(p.videoUrl) && p.postType === 'video'));
      } else if (mediaType === 'video') {
        filtered = filtered.filter((p) => Boolean(p.videoUrl));
      } else if (mediaType === 'photo') {
        filtered = filtered.filter((p) => Boolean(p.imageUrl));
      }

      if (topic && topic !== 'All') {
        filtered = filtered.filter((p) => p.topic === topic);
      }
      if (authorUid) {
        filtered = filtered.filter((p) => p.authorUid === authorUid);
      }
      if (batchGroupIdParam && Number.isInteger(batchGroupIdParam) && batchGroupIdParam > 0) {
        filtered = filtered.filter((p) => p.batchGroupId === batchGroupIdParam);
      }
      if (q) {
        filtered = filtered.filter((p) => {
          const author = profileMap.get(p.authorUid);
          const batchName = p.batchGroupId ? batchMap.get(p.batchGroupId)?.name || '' : '';
          return `${p.title} ${p.content} ${p.topic} ${p.location || ''} ${batchName} ${author?.fullName || ''}`
            .toLowerCase()
            .includes(q);
        });
      }

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const offset = (page - 1) * limit;
      const pagedRows = filtered.slice(offset, offset + limit);

      const postIds = pagedRows.map((p) => p.id);
      const [commentRows, likeRows, saveRows] = await Promise.all([
        postIds.length > 0
          ? db
              .select()
              .from(postComments)
              .where(and(inArray(postComments.postId, postIds), eq(postComments.isHidden, false)))
              .orderBy(asc(postComments.createdAt))
          : Promise.resolve([]),
        postIds.length > 0
          ? db.select().from(postLikes).where(inArray(postLikes.postId, postIds))
          : Promise.resolve([]),
        postIds.length > 0
          ? db.select().from(postSaves).where(inArray(postSaves.postId, postIds))
          : Promise.resolve([]),
      ]);

      const enrichedPosts = pagedRows.map((post) => {
        const author = profileMap.get(post.authorUid);
        const occ = author ? parseOccupationDetails(author.occupationDetailsJson) : null;
        const fallbackHeadline =
          author?.headline ||
          (author?.occupationType === 'employee' && occ
            ? [occ.position, occ.officeName].filter(Boolean).join(' · ')
            : author?.occupationType === 'businessman' && occ
            ? [occ.businessRole, occ.businessName].filter(Boolean).join(' · ')
            : author?.occupationType === 'student' && occ
            ? [occ.studentLevel, occ.schoolOrCollegeName].filter(Boolean).join(' · ')
            : '') ||
          'Citizen Member';

        const accountType =
          post.authorUid === 'partner:nagriksewa-official' || author?.role === 'super_admin' || author?.role === 'admin'
            ? 'official'
            : author?.isPartnerFeatured
            ? 'partner'
            : shopOwnerSet.has(post.authorUid) || author?.occupationType === 'businessman'
            ? 'shop'
            : 'person';

        const likesForPost = likeRows.filter((l) => l.postId === post.id);
        const savesForPost = saveRows.filter((s) => s.postId === post.id);
        const commentsForPost = commentRows
          .filter((c) => c.postId === post.id)
          .map((c) => {
            const ca = profileMap.get(c.authorUid);
            return {
              id: c.id,
              postId: c.postId,
              authorUid: c.authorUid,
              authorName: ca?.fullName || 'NagrikSewa Member',
              authorHeadline: ca?.headline || 'Community Member',
              authorIsMentor: ca?.isMentor ?? true,
              authorAvatarUrl: ca?.avatarUrl || '',
              content: c.content,
              isMentorReply: c.isMentorReply,
              createdAt: c.createdAt,
            };
          });

        const linkedNotice = post.sharedNoticeId ? newsMap.get(post.sharedNoticeId) || null : null;

        return {
          id: post.id,
          authorUid: post.authorUid,
          authorName: author?.fullName || 'NagrikSewa Citizen',
          authorHeadline: fallbackHeadline,
          authorExpertise: author?.expertise || '',
          authorPosition: author?.partnerPosition || occ?.position || occ?.businessRole || '',
          authorOfficeName: author?.officeName || occ?.officeName || occ?.businessName || '',
          authorOfficeAddress: author?.officeAddress || occ?.officeAddress || occ?.businessAddress || '',
          authorAddress: author?.address || '',
          authorIsPartnerFeatured: Boolean(author?.isPartnerFeatured),
          authorIsMentor: author?.isMentor ?? true,
          authorAvatarUrl: author?.avatarUrl || '',
          authorRole: author?.role || 'customer',
          accountType,
          postType: post.postType,
          title: post.title,
          content: post.content,
          topic: post.topic,
          location: post.location || '',
          audience: post.audience || 'public',
          sharedNoticeId: post.sharedNoticeId || null,
          batchGroupId: post.batchGroupId || null,
          batchGroupName: post.batchGroupId ? batchMap.get(post.batchGroupId)?.name || '' : '',
          sharedNotice: linkedNotice
            ? {
                id: linkedNotice.id,
                slug: linkedNotice.slug,
                titleEn: linkedNotice.titleEn,
                titleNe: linkedNotice.titleNe,
                category: linkedNotice.category,
                sourceName: linkedNotice.sourceName,
                publishedDate: linkedNotice.publishedDate,
              }
            : null,
          imageUrl: post.imageUrl,
          videoUrl: post.videoUrl,
          isPinned: post.isPinned,
          createdAt: post.createdAt,
          likesCount: likesForPost.length,
          savesCount: savesForPost.length,
          isLikedByMe: viewerUid ? likesForPost.some((l) => l.userUid === viewerUid) : false,
          isSavedByMe: viewerUid ? savesForPost.some((s) => s.userUid === viewerUid) : false,
          isFollowingAuthor: viewerUid ? followingSet.has(post.authorUid) : false,
          isFriendAuthor: viewerUid ? friendSet.has(post.authorUid) : false,
          comments: commentsForPost,
        };
      });

      res.json({
        posts: enrichedPosts,
        followingUids,
        savedPostIds,
        total,
        page,
        totalPages,
        hasMore: page < totalPages,
      });
    } catch (error) {
      console.error('Community feed load failed:', error);
      res.status(500).json({ error: 'Unable to load community feed.' });
    }
  });

  // Create Community Post (Text, Image, Video, Reel, Question, Notice Share)
  app.post('/api/community/posts', requireAuth, rateLimit(20, 60_000), async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      await ensureSocialSchema();
      const postTypeRaw = String(req.body?.postType || 'guide');
      const allowedTypes = new Set(['guide', 'question', 'mentor_tip', 'experience', 'update', 'reel', 'video', 'photo', 'notice_share']);
      const postType = allowedTypes.has(postTypeRaw) ? postTypeRaw : 'guide';
      const title = String(req.body?.title || '').trim().slice(0, 200);
      const content = String(req.body?.content || '').trim().slice(0, 4000);
      const topic = String(req.body?.topic || 'General').trim().slice(0, 80) || 'General';
      const location = String(req.body?.location || '').trim().slice(0, 120);
      const audienceRaw = String(req.body?.audience || 'public').trim();
      const audience = ['public', 'followers', 'friends'].includes(audienceRaw) ? audienceRaw : 'public';
      const sharedNoticeIdRaw = req.body?.sharedNoticeId ? Number(req.body.sharedNoticeId) : null;
      const sharedNoticeId = sharedNoticeIdRaw && Number.isInteger(sharedNoticeIdRaw) && sharedNoticeIdRaw > 0 ? sharedNoticeIdRaw : null;
      const batchGroupIdRaw = req.body?.batchGroupId ? Number(req.body.batchGroupId) : null;
      const batchGroupId = batchGroupIdRaw && Number.isInteger(batchGroupIdRaw) && batchGroupIdRaw > 0 ? batchGroupIdRaw : null;
      const imageUrl = sanitizeSafeUrl(req.body?.imageUrl);
      const videoUrl = sanitizeSafeUrl(req.body?.videoUrl);

      if (batchGroupId) {
        const [targetBatch] = await db
          .select()
          .from(batchGroups)
          .where(eq(batchGroups.id, batchGroupId))
          .limit(1);
        if (!targetBatch || !targetBatch.isActive) {
          return res.status(404).json({ error: 'Selected batch group was not found.' });
        }
        const isStaffPoster = ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(
          req.profile!.role
        );
        const [membership] = await db
          .select()
          .from(batchGroupMembers)
          .where(and(eq(batchGroupMembers.groupId, batchGroupId), eq(batchGroupMembers.userUid, req.profile!.uid)))
          .limit(1);
        if (!membership && targetBatch.creatorUid !== req.profile!.uid && !isStaffPoster) {
          if (targetBatch.privacy === 'friends') {
            return res.status(403).json({ error: 'Join this friends-only batch group first before posting inside it.' });
          }
          // Public / occupational batch: auto-enroll authenticated user seamlessly
          await db.insert(batchGroupMembers).values({
            groupId: batchGroupId,
            userUid: req.profile!.uid,
            role: 'member',
            addedByUid: req.profile!.uid,
            status: 'active',
          });
        }
      }

      const [created] = await db
        .insert(communityPosts)
        .values({
          authorUid: req.profile!.uid,
          postType,
          title,
          content,
          topic,
          location,
          audience,
          sharedNoticeId,
          batchGroupId,
          imageUrl,
          videoUrl,
        })
        .returning();

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'create_community_post',
        'community_post',
        String(created.id),
        `${postType}: ${title || content.slice(0, 60)}`
      );

      res.status(201).json({ post: created });
    } catch (error) {
      console.error('Create community post failed:', error);
      res.status(500).json({ error: 'Unable to publish post.' });
    }
  });

  app.patch('/api/community/posts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid post ID.' });
      const [existing] = await db.select().from(communityPosts).where(eq(communityPosts.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Post not found.' });

      const isMod = await canModerateCommunity(req.profile!);
      if (existing.authorUid !== req.profile!.uid && !isMod) {
        return res.status(403).json({ error: 'You do not have permission to edit this post.' });
      }

      const b = req.body || {};
      const allowedTypes = new Set(['guide', 'question', 'mentor_tip', 'experience', 'update', 'reel', 'video', 'photo']);
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (typeof b.title === 'string') updates.title = b.title.trim().slice(0, 200);
      if (typeof b.content === 'string') updates.content = b.content.trim().slice(0, 4000);
      if (typeof b.topic === 'string' && b.topic.trim()) updates.topic = b.topic.trim().slice(0, 80);
      if (typeof b.postType === 'string' && allowedTypes.has(b.postType)) updates.postType = b.postType;
      if (b.imageUrl !== undefined) updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (b.videoUrl !== undefined) updates.videoUrl = sanitizeSafeUrl(b.videoUrl);

      const [updated] = await db
        .update(communityPosts)
        .set(updates)
        .where(eq(communityPosts.id, id))
        .returning();

      res.json({ post: updated });
    } catch (error) {
      console.error('Update post failed:', error);
      res.status(500).json({ error: 'Unable to update post.' });
    }
  });

  app.delete('/api/community/posts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid post ID.' });
      const [existing] = await db.select().from(communityPosts).where(eq(communityPosts.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Post not found.' });

      const isMod = await canModerateCommunity(req.profile!);
      if (existing.authorUid !== req.profile!.uid && !isMod) {
        return res.status(403).json({ error: 'You do not have permission to delete this post.' });
      }

      await db.delete(communityPosts).where(eq(communityPosts.id, id));
      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'delete_community_post',
        'community_post',
        String(id),
        existing.title || existing.content.slice(0, 60)
      );
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete community post failed:', error);
      res.status(500).json({ error: 'Unable to delete post.' });
    }
  });

  // Like / Helpful Toggle
  app.post('/api/community/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId) || postId <= 0) return res.status(400).json({ error: 'Invalid post ID.' });

      const [existing] = await db
        .select()
        .from(postLikes)
        .where(and(eq(postLikes.postId, postId), eq(postLikes.userUid, req.profile!.uid)))
        .limit(1);

      let liked = false;
      if (existing) {
        await db.delete(postLikes).where(eq(postLikes.id, existing.id));
        liked = false;
      } else {
        await db.insert(postLikes).values({ postId, userUid: req.profile!.uid });
        liked = true;
      }

      const countRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(postLikes)
        .where(eq(postLikes.postId, postId));

      res.json({ liked, likesCount: countRes[0]?.count ?? 0 });
    } catch (error) {
      console.error('Post like toggle failed:', error);
      res.status(500).json({ error: 'Unable to update reaction.' });
    }
  });

  // Save / Bookmark Post Toggle
  app.post('/api/community/posts/:id/save', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSocialSchema();
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId) || postId <= 0) return res.status(400).json({ error: 'Invalid post ID.' });

      const [existing] = await db
        .select()
        .from(postSaves)
        .where(and(eq(postSaves.postId, postId), eq(postSaves.userUid, req.profile!.uid)))
        .limit(1);

      let saved = false;
      if (existing) {
        await db.delete(postSaves).where(eq(postSaves.id, existing.id));
        saved = false;
      } else {
        await db.insert(postSaves).values({ postId, userUid: req.profile!.uid });
        saved = true;
      }

      const countRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(postSaves)
        .where(eq(postSaves.postId, postId));

      res.json({ saved, savesCount: countRes[0]?.count ?? 0 });
    } catch (error) {
      console.error('Post save toggle failed:', error);
      res.status(500).json({ error: 'Unable to save post.' });
    }
  });

  // Report Post
  app.post('/api/community/posts/:id/report', requireAuth, rateLimit(10, 60_000), async (req: AuthRequest, res) => {
    try {
      await ensureSocialSchema();
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId) || postId <= 0) return res.status(400).json({ error: 'Invalid post ID.' });
      const reason = String(req.body?.reason || 'misleading').trim().slice(0, 80) || 'misleading';
      const details = String(req.body?.details || '').trim().slice(0, 1000);

      const [existing] = await db
        .select()
        .from(postReports)
        .where(
          and(
            eq(postReports.postId, postId),
            eq(postReports.reporterUid, req.profile!.uid),
            eq(postReports.status, 'pending')
          )
        )
        .limit(1);

      if (existing) {
        return res.json({ reported: true, reportId: existing.id, alreadyReported: true });
      }

      const [created] = await db
        .insert(postReports)
        .values({
          postId,
          reporterUid: req.profile!.uid,
          reason,
          details,
          status: 'pending',
        })
        .returning();

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'report_community_post',
        'community_post',
        String(postId),
        `Reason=${reason}`
      );

      res.status(201).json({ reported: true, reportId: created.id });
    } catch (error) {
      console.error('Report community post failed:', error);
      res.status(500).json({ error: 'Unable to submit report.' });
    }
  });

  // Reply / Answer as Mentor on a Post
  app.post(
    '/api/community/posts/:id/comments',
    requireAuth,
    rateLimit(30, 60_000),
    async (req: AuthRequest, res) => {
      try {
        const postId = Number(req.params.id);
        if (!Number.isInteger(postId) || postId <= 0) return res.status(400).json({ error: 'Invalid post ID.' });

        const content = String(req.body?.content || '').trim().slice(0, 2000);
        const isMentorReply = req.body?.isMentorReply !== false;
        if (!content) {
          return res.status(400).json({ error: 'Please write a reply before submitting.' });
        }

        const [postRow] = await db
          .select()
          .from(communityPosts)
          .where(eq(communityPosts.id, postId))
          .limit(1);
        if (!postRow) return res.status(404).json({ error: 'Post not found.' });

        const [created] = await db
          .insert(postComments)
          .values({
            postId,
            authorUid: req.profile!.uid,
            content,
            isMentorReply,
          })
          .returning();

        if (
          postRow.authorUid &&
          postRow.authorUid !== req.profile!.uid &&
          !postRow.authorUid.startsWith('mentor:') &&
          !postRow.authorUid.startsWith('partner:')
        ) {
          await db.insert(notifications).values({
            userUid: postRow.authorUid,
            titleEn: `${req.profile!.fullName || 'A Partner'} replied to your post`,
            titleNe: `${req.profile!.fullName || 'एक साझेदार'} ले तपाईंको पोस्टमा जवाफ दिनुभयो`,
            messageEn: content.slice(0, 180),
            messageNe: content.slice(0, 180),
            type: 'mentor_reply',
            linkUrl: '/partners',
          });
        }

        res.status(201).json({
          comment: {
            ...created,
            authorName: req.profile!.fullName || 'NagrikSewa Partner',
            authorHeadline: req.profile!.headline || 'Our Partner Member',
            authorIsMentor: req.profile!.isMentor,
            authorAvatarUrl: req.profile!.avatarUrl || '',
          },
        });
      } catch (error) {
        console.error('Post comment failed:', error);
        res.status(500).json({ error: 'Unable to submit reply.' });
      }
    }
  );

  app.delete('/api/community/comments/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid reply ID.' });
      const [comment] = await db.select().from(postComments).where(eq(postComments.id, id)).limit(1);
      if (!comment) return res.status(404).json({ error: 'Reply not found.' });
      const [postRow] = await db.select().from(communityPosts).where(eq(communityPosts.id, comment.postId)).limit(1);
      const isMod = await canModerateCommunity(req.profile!);
      if (comment.authorUid !== req.profile!.uid && postRow?.authorUid !== req.profile!.uid && !isMod) {
        return res.status(403).json({ error: 'You do not have permission to remove this reply.' });
      }
      await db.delete(postComments).where(eq(postComments.id, id));
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete comment failed:', error);
      res.status(500).json({ error: 'Unable to remove reply.' });
    }
  });

  // Our Partner & Public User Network Directory (+ legacy /api/mentors aliases)
  const listPublicPartnersHandler = async (req: AuthRequest, res: any) => {
    try {
      await ensureSeeded();
      const q = String(req.query.q || '').trim().toLowerCase();
      const featuredOnly = String(req.query.featured || '').trim() === '1';
      const viewerUid = req.profile?.uid || '';

      const [allUsers, allFollows, allPosts, allComments] = await Promise.all([
        db.select().from(profiles).where(eq(profiles.isActive, true)).orderBy(desc(profiles.createdAt)),
        db.select().from(userFollows),
        db.select({ authorUid: communityPosts.authorUid }).from(communityPosts).where(eq(communityPosts.isHidden, false)),
        db.select({ authorUid: postComments.authorUid }).from(postComments).where(eq(postComments.isHidden, false)),
      ]);

      const followerCounts = new Map<string, number>();
      const followingCounts = new Map<string, number>();
      const viewerFollowingSet = new Set<string>();
      for (const f of allFollows) {
        followerCounts.set(f.followingUid, (followerCounts.get(f.followingUid) || 0) + 1);
        followingCounts.set(f.followerUid, (followingCounts.get(f.followerUid) || 0) + 1);
        if (viewerUid && f.followerUid === viewerUid) {
          viewerFollowingSet.add(f.followingUid);
        }
      }

      const postCounts = new Map<string, number>();
      for (const p of allPosts) postCounts.set(p.authorUid, (postCounts.get(p.authorUid) || 0) + 1);

      const replyCounts = new Map<string, number>();
      for (const c of allComments) replyCounts.set(c.authorUid, (replyCounts.get(c.authorUid) || 0) + 1);

      let partners = allUsers
        .filter((u) => !u.uid.startsWith('pending:') && u.isMentor)
        .map((u) =>
          buildPublicMentorCard(
            u,
            followerCounts.get(u.uid) || 0,
            followingCounts.get(u.uid) || 0,
            postCounts.get(u.uid) || 0,
            replyCounts.get(u.uid) || 0,
            viewerFollowingSet.has(u.uid)
          )
        );

      if (featuredOnly) {
        partners = partners.filter((m) => m.isPartnerFeatured);
      }

      if (q) {
        partners = partners.filter((m) =>
          `${m.fullName} ${m.headline} ${m.expertise} ${m.bio} ${m.occupationType} ${m.occupationSummary} ${m.location} ${m.address} ${m.officeName} ${m.officeAddress} ${m.partnerPosition}`
            .toLowerCase()
            .includes(q)
        );
      }

      partners.sort(
        (a, b) =>
          Number(b.isPartnerFeatured) - Number(a.isPartnerFeatured) ||
          b.postsCount + b.followersCount + b.repliesCount -
            (a.postsCount + a.followersCount + a.repliesCount)
      );
      res.json({ mentors: partners, partners });
    } catch (error) {
      console.error('Partner directory load failed:', error);
      res.status(500).json({ error: 'Unable to load partner directory.' });
    }
  };

  app.get('/api/mentors', optionalAuth, listPublicPartnersHandler);
  app.get('/api/partners', optionalAuth, listPublicPartnersHandler);

  const getPublicPartnerHandler = async (req: AuthRequest, res: any) => {
    try {
      await ensureSeeded();
      const identifier = decodeURIComponent(String(req.params.identifier || '').trim());
      const viewerUid = req.profile?.uid || '';
      const numericId = Number(identifier);

      const [target] =
        Number.isInteger(numericId) && numericId > 0
          ? await db.select().from(profiles).where(eq(profiles.id, numericId)).limit(1)
          : await db.select().from(profiles).where(eq(profiles.uid, identifier)).limit(1);

      if (!target || !target.isActive) {
        return res.status(404).json({ error: 'Partner profile not found.' });
      }

      const [followersRows, followingRows, postsRows, repliesRows] = await Promise.all([
        db.select().from(userFollows).where(eq(userFollows.followingUid, target.uid)),
        db.select().from(userFollows).where(eq(userFollows.followerUid, target.uid)),
        db
          .select()
          .from(communityPosts)
          .where(and(eq(communityPosts.authorUid, target.uid), eq(communityPosts.isHidden, false)))
          .orderBy(desc(communityPosts.createdAt)),
        db
          .select()
          .from(postComments)
          .where(and(eq(postComments.authorUid, target.uid), eq(postComments.isHidden, false))),
      ]);

      const isFollowing = viewerUid ? followersRows.some((f) => f.followerUid === viewerUid) : false;
      const card = buildPublicMentorCard(
        target,
        followersRows.length,
        followingRows.length,
        postsRows.length,
        repliesRows.length,
        isFollowing
      );

      res.json({ mentor: card, partner: card });
    } catch (error) {
      console.error('Partner profile fetch failed:', error);
      res.status(500).json({ error: 'Unable to load partner profile.' });
    }
  };

  app.get('/api/mentors/:identifier', optionalAuth, getPublicPartnerHandler);
  app.get('/api/partners/:identifier', optionalAuth, getPublicPartnerHandler);

  const togglePartnerFollowHandler = async (req: AuthRequest, res: any) => {
    try {
      const identifier = decodeURIComponent(String(req.params.identifier || '').trim());
      const numericId = Number(identifier);
      const [target] =
        Number.isInteger(numericId) && numericId > 0
          ? await db.select().from(profiles).where(eq(profiles.id, numericId)).limit(1)
          : await db.select().from(profiles).where(eq(profiles.uid, identifier)).limit(1);

      if (!target || !target.isActive) {
        return res.status(404).json({ error: 'Partner not found.' });
      }
      if (target.uid === req.profile!.uid) {
        return res.status(400).json({ error: 'You cannot follow your own profile.' });
      }

      const [existing] = await db
        .select()
        .from(userFollows)
        .where(
          and(
            eq(userFollows.followerUid, req.profile!.uid),
            eq(userFollows.followingUid, target.uid)
          )
        )
        .limit(1);

      let following = false;
      if (existing) {
        await db.delete(userFollows).where(eq(userFollows.id, existing.id));
        following = false;
      } else {
        await db.insert(userFollows).values({
          followerUid: req.profile!.uid,
          followingUid: target.uid,
        });
        following = true;

        if (!target.uid.startsWith('mentor:') && !target.uid.startsWith('partner:')) {
          await db.insert(notifications).values({
            userUid: target.uid,
            titleEn: `${req.profile!.fullName || 'A member'} started following you`,
            titleNe: `${req.profile!.fullName || 'एक सदस्य'} ले तपाईंलाई फलो गर्नुभयो`,
            messageEn: 'Your future guides and partner posts will now appear in their Home feed.',
            messageNe: 'तपाईंको आगामी गाइड तथा पोस्टहरू उहाँको गृहपृष्ठ फिडमा देखिनेछन्।',
            type: 'follow',
            linkUrl: `/partners/${encodeURIComponent(req.profile!.uid)}`,
          });
        }
      }

      const countRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(userFollows)
        .where(eq(userFollows.followingUid, target.uid));

      res.json({ following, followersCount: countRes[0]?.count ?? 0, targetUid: target.uid });
    } catch (error) {
      console.error('Follow toggle failed:', error);
      res.status(500).json({ error: 'Unable to update follow status.' });
    }
  };

  app.post('/api/mentors/:identifier/follow', requireAuth, togglePartnerFollowHandler);
  app.post('/api/partners/:identifier/follow', requireAuth, togglePartnerFollowHandler);

  // Real Friend Requests & Suggested Connections (strictly real database records)
  app.get('/api/friends/overview', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      await ensureSocialSchema();
      const viewerUid = req.profile?.uid || '';

      const [allUsers, allFollows, allFriendReqs, allBusinesses, allBizFollows] = await Promise.all([
        db.select().from(profiles).where(eq(profiles.isActive, true)).orderBy(desc(profiles.createdAt)),
        db.select().from(userFollows),
        viewerUid
          ? db
              .select()
              .from(friendRequests)
              .where(or(eq(friendRequests.senderUid, viewerUid), eq(friendRequests.receiverUid, viewerUid)))
              .orderBy(desc(friendRequests.updatedAt))
          : Promise.resolve([]),
        db.select().from(localBusinesses).where(eq(localBusinesses.isActive, true)).orderBy(desc(localBusinesses.isVerified), desc(localBusinesses.id)),
        db.select().from(businessFollowers),
      ]);

      const followerCounts = new Map<string, number>();
      const viewerFollowingSet = new Set<string>();
      for (const f of allFollows) {
        followerCounts.set(f.followingUid, (followerCounts.get(f.followingUid) || 0) + 1);
        if (viewerUid && f.followerUid === viewerUid) viewerFollowingSet.add(f.followingUid);
      }

      const bizFollowerCounts = new Map<number, number>();
      const followedBusinessIds: number[] = [];
      for (const bf of allBizFollows) {
        bizFollowerCounts.set(bf.businessId, (bizFollowerCounts.get(bf.businessId) || 0) + 1);
        if (viewerUid && bf.userUid === viewerUid) followedBusinessIds.push(bf.businessId);
      }

      const profileMap = new Map(allUsers.map((u) => [u.uid, u]));
      const friendUidSet = new Set<string>();
      const pendingIncomingUids = new Set<string>();
      const pendingOutgoingUids = new Set<string>();

      const incomingRequests: any[] = [];
      const outgoingRequests: any[] = [];
      const friends: any[] = [];

      const formatMiniProfile = (u: typeof allUsers[number]) => ({
        id: u.id,
        uid: u.uid,
        fullName: u.fullName || 'NagrikSewa Member',
        headline: u.headline || u.partnerPosition || u.officeName || (u.isPartnerFeatured ? 'Verified Partner' : 'Citizen Member'),
        officeName: u.officeName || '',
        address: u.address || '',
        avatarUrl: u.avatarUrl || '',
        isPartnerFeatured: Boolean(u.isPartnerFeatured),
        isMentor: Boolean(u.isMentor),
        followersCount: followerCounts.get(u.uid) || 0,
        isFollowing: viewerUid ? viewerFollowingSet.has(u.uid) : false,
      });

      for (const fr of allFriendReqs) {
        if (fr.status === 'accepted') {
          const otherUid = fr.senderUid === viewerUid ? fr.receiverUid : fr.senderUid;
          friendUidSet.add(otherUid);
          const other = profileMap.get(otherUid);
          if (other) {
            friends.push({
              ...formatMiniProfile(other),
              requestId: fr.id,
              connectedAt: fr.updatedAt,
            });
          }
        } else if (fr.status === 'pending') {
          if (fr.receiverUid === viewerUid) {
            pendingIncomingUids.add(fr.senderUid);
            const sender = profileMap.get(fr.senderUid);
            if (sender) {
              incomingRequests.push({
                requestId: fr.id,
                createdAt: fr.createdAt,
                ...formatMiniProfile(sender),
              });
            }
          } else if (fr.senderUid === viewerUid) {
            pendingOutgoingUids.add(fr.receiverUid);
            const receiver = profileMap.get(fr.receiverUid);
            if (receiver) {
              outgoingRequests.push({
                requestId: fr.id,
                createdAt: fr.createdAt,
                ...formatMiniProfile(receiver),
              });
            }
          }
        }
      }

      const activeMembers = allUsers.filter(
        (u) => !u.uid.startsWith('pending:') && u.uid !== viewerUid
      );

      const suggestedPeople = activeMembers
        .filter((u) => !u.isPartnerFeatured && !friendUidSet.has(u.uid))
        .slice(0, 12)
        .map((u) => ({
          ...formatMiniProfile(u),
          requestStatus: pendingIncomingUids.has(u.uid)
            ? 'incoming'
            : pendingOutgoingUids.has(u.uid)
            ? 'outgoing'
            : 'none',
        }));

      const suggestedPartners = activeMembers
        .filter((u) => u.isPartnerFeatured || u.uid === 'partner:nagriksewa-official')
        .slice(0, 12)
        .map((u) => ({
          ...formatMiniProfile(u),
          requestStatus: friendUidSet.has(u.uid)
            ? 'accepted'
            : pendingIncomingUids.has(u.uid)
            ? 'incoming'
            : pendingOutgoingUids.has(u.uid)
            ? 'outgoing'
            : 'none',
        }));

      const suggestedShops = allBusinesses.slice(0, 12).map((b) => ({
        id: b.id,
        slug: b.slug,
        nameEn: b.businessNameEn,
        nameNe: b.businessNameNe,
        categorySlug: b.categorySlug,
        address: [b.streetAddress, b.municipalityName].filter(Boolean).join(', '),
        logoUrl: b.logoUrl || b.coverImageUrl || '',
        isVerified: b.isVerified,
        followersCount: bizFollowerCounts.get(b.id) || 0,
        isFollowing: followedBusinessIds.includes(b.id),
      }));

      res.json({
        incomingRequests,
        outgoingRequests,
        friends,
        suggestedPeople,
        suggestedPartners,
        suggestedShops,
        followingUids: Array.from(viewerFollowingSet),
        followedBusinessIds,
      });
    } catch (error) {
      console.error('Friends overview failed:', error);
      res.status(500).json({ error: 'Unable to load connections.' });
    }
  });

  app.post('/api/friends/request', requireAuth, rateLimit(30, 60_000), async (req: AuthRequest, res) => {
    try {
      await ensureSocialSchema();
      const targetUid = String(req.body?.targetUid || '').trim();
      if (!targetUid || targetUid === req.profile!.uid) {
        return res.status(400).json({ error: 'Valid target user is required.' });
      }
      const [target] = await db.select().from(profiles).where(and(eq(profiles.uid, targetUid), eq(profiles.isActive, true))).limit(1);
      if (!target) return res.status(404).json({ error: 'User profile not found.' });

      const [existing] = await db
        .select()
        .from(friendRequests)
        .where(
          or(
            and(eq(friendRequests.senderUid, req.profile!.uid), eq(friendRequests.receiverUid, targetUid)),
            and(eq(friendRequests.senderUid, targetUid), eq(friendRequests.receiverUid, req.profile!.uid))
          )
        )
        .limit(1);

      if (existing) {
        if (existing.status === 'accepted') {
          return res.json({ status: 'accepted', requestId: existing.id });
        }
        if (existing.status === 'pending' && existing.receiverUid === req.profile!.uid) {
          const [accepted] = await db
            .update(friendRequests)
            .set({ status: 'accepted', updatedAt: new Date() })
            .where(eq(friendRequests.id, existing.id))
            .returning();
          return res.json({ status: accepted.status, requestId: accepted.id });
        }
        if (existing.status === 'declined') {
          const [reopened] = await db
            .update(friendRequests)
            .set({
              senderUid: req.profile!.uid,
              receiverUid: targetUid,
              status: 'pending',
              updatedAt: new Date(),
            })
            .where(eq(friendRequests.id, existing.id))
            .returning();
          return res.status(201).json({ status: reopened.status, requestId: reopened.id });
        }
        return res.json({ status: existing.status, requestId: existing.id });
      }

      const [created] = await db
        .insert(friendRequests)
        .values({
          senderUid: req.profile!.uid,
          receiverUid: targetUid,
          status: 'pending',
        })
        .returning();

      if (!target.uid.startsWith('mentor:') && !target.uid.startsWith('partner:')) {
        await db.insert(notifications).values({
          userUid: target.uid,
          titleEn: `${req.profile!.fullName || 'A citizen'} sent you a friend request`,
          titleNe: `${req.profile!.fullName || 'एक सदस्य'} ले तपाईंलाई साथी अनुरोध पठाउनुभयो`,
          messageEn: 'Open NagrikSewa Connections to accept or view profile.',
          messageNe: 'स्वीकार गर्न वा प्रोफाइल हेर्न नागरिक सेवा जडान खण्ड खोल्नुहोस्।',
          type: 'friend_request',
          linkUrl: '/#connections',
        });
      }

      res.status(201).json({ status: created.status, requestId: created.id });
    } catch (error) {
      console.error('Send friend request failed:', error);
      res.status(500).json({ error: 'Unable to send friend request.' });
    }
  });

  app.post('/api/friends/respond', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSocialSchema();
      const requestId = Number(req.body?.requestId || 0);
      const senderUid = String(req.body?.senderUid || '').trim();
      const action = req.body?.action === 'accept' ? 'accepted' : 'declined';

      const [existing] =
        Number.isInteger(requestId) && requestId > 0
          ? await db.select().from(friendRequests).where(eq(friendRequests.id, requestId)).limit(1)
          : senderUid
          ? await db
              .select()
              .from(friendRequests)
              .where(
                and(
                  eq(friendRequests.senderUid, senderUid),
                  eq(friendRequests.receiverUid, req.profile!.uid),
                  eq(friendRequests.status, 'pending')
                )
              )
              .limit(1)
          : [];

      if (!existing || existing.receiverUid !== req.profile!.uid) {
        return res.status(404).json({ error: 'Friend request not found.' });
      }

      const [updated] = await db
        .update(friendRequests)
        .set({ status: action, updatedAt: new Date() })
        .where(eq(friendRequests.id, existing.id))
        .returning();

      if (action === 'accepted' && !existing.senderUid.startsWith('mentor:') && !existing.senderUid.startsWith('partner:')) {
        await db.insert(notifications).values({
          userUid: existing.senderUid,
          titleEn: `${req.profile!.fullName || 'A member'} accepted your friend request`,
          titleNe: `${req.profile!.fullName || 'एक सदस्य'} ले तपाईंको साथी अनुरोध स्वीकार गर्नुभयो`,
          messageEn: 'You are now connected on NagrikSewa Community.',
          messageNe: 'अब तपाईंहरू नागरिक सेवा समुदायमा जोडिनुभएको छ।',
          type: 'friend_accepted',
          linkUrl: '/#community-feed',
        });
      }

      res.json({ status: updated.status, requestId: updated.id });
    } catch (error) {
      console.error('Respond friend request failed:', error);
      res.status(500).json({ error: 'Unable to respond to friend request.' });
    }
  });

  app.delete('/api/friends/:targetUid', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSocialSchema();
      const targetUid = decodeURIComponent(String(req.params.targetUid || '').trim());
      if (!targetUid) return res.status(400).json({ error: 'Invalid user UID.' });

      await db
        .delete(friendRequests)
        .where(
          or(
            and(eq(friendRequests.senderUid, req.profile!.uid), eq(friendRequests.receiverUid, targetUid)),
            and(eq(friendRequests.senderUid, targetUid), eq(friendRequests.receiverUid, req.profile!.uid))
          )
        );
      res.json({ removed: true, targetUid });
    } catch (error) {
      console.error('Remove friend/request failed:', error);
      res.status(500).json({ error: 'Unable to remove connection.' });
    }
  });

  // ============================================================================
  // Batch Groups & Society Community API (Users & Partners)
  // ============================================================================
  function slugifyBatchName(name: string): string {
    const ascii = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    const suffix = crypto.randomBytes(3).toString('hex');
    return ascii ? `${ascii}-${suffix}` : `batch-${suffix}`;
  }

  async function buildBatchGroupsResponse(opts: {
    viewerUid?: string;
    includeInactive?: boolean;
    q?: string;
    mineOnly?: boolean;
  }) {
    await ensureSeeded();
    const viewerUid = opts.viewerUid || '';
    const q = (opts.q || '').trim().toLowerCase();

    const [allGroups, allMembers, allUsers, allAcceptedFriends, allBatchPosts] = await Promise.all([
      db
        .select()
        .from(batchGroups)
        .orderBy(desc(batchGroups.isFeatured), desc(batchGroups.updatedAt), desc(batchGroups.id)),
      db.select().from(batchGroupMembers).orderBy(asc(batchGroupMembers.id)),
      db.select().from(profiles).where(eq(profiles.isActive, true)),
      viewerUid
        ? db
            .select()
            .from(friendRequests)
            .where(
              and(
                eq(friendRequests.status, 'accepted'),
                or(eq(friendRequests.senderUid, viewerUid), eq(friendRequests.receiverUid, viewerUid))
              )
            )
        : Promise.resolve([]),
      db
        .select({ id: communityPosts.id, batchGroupId: communityPosts.batchGroupId })
        .from(communityPosts)
        .where(eq(communityPosts.isHidden, false)),
    ]);

    const userMap = new Map(allUsers.filter((u) => !u.uid.startsWith('pending:')).map((u) => [u.uid, u]));
    const viewerFriendSet = new Set<string>();
    for (const fr of allAcceptedFriends) {
      viewerFriendSet.add(fr.senderUid === viewerUid ? fr.receiverUid : fr.senderUid);
    }

    const postCountByGroup = new Map<number, number>();
    for (const bp of allBatchPosts) {
      if (bp.batchGroupId) {
        postCountByGroup.set(bp.batchGroupId, (postCountByGroup.get(bp.batchGroupId) || 0) + 1);
      }
    }

    const membersByGroup = new Map<number, typeof allMembers>();
    for (const m of allMembers) {
      const arr = membersByGroup.get(m.groupId) || [];
      arr.push(m);
      membersByGroup.set(m.groupId, arr);
    }

    const formatMember = (m: typeof allMembers[number]) => {
      const p = userMap.get(m.userUid);
      if (!p) return null;
      const occ = parseOccupationDetails(p.occupationDetailsJson);
      const occLabel =
        occ.officeName || occ.businessName || occ.schoolOrCollegeName || p.officeName || '';
      return {
        id: m.id,
        uid: p.uid,
        fullName: p.fullName || 'NagrikSewa Member',
        avatarUrl: p.avatarUrl || '',
        headline: p.headline || p.partnerPosition || occLabel || 'Citizen Member',
        officeName: p.officeName || occLabel,
        occupationSummary: [p.partnerPosition || occ.position || occ.businessRole || occ.studentLevel, occLabel]
          .filter(Boolean)
          .join(' · '),
        address: p.address || '',
        isPartnerFeatured: Boolean(p.isPartnerFeatured),
        role: m.role,
        addedByUid: m.addedByUid,
        joinedAt: m.createdAt,
      };
    };

    let enriched = allGroups
      .filter((g) => opts.includeInactive || g.isActive)
      .map((g) => {
        const rawMembers = membersByGroup.get(g.id) || [];
        const members = rawMembers.map(formatMember).filter((item): item is NonNullable<typeof item> => Boolean(item));
        const creator = userMap.get(g.creatorUid);
        const isMember = viewerUid ? members.some((m) => m.uid === viewerUid) : false;
        const isOwner = viewerUid
          ? g.creatorUid === viewerUid || members.some((m) => m.uid === viewerUid && m.role === 'owner')
          : false;

        return {
          id: g.id,
          slug: g.slug,
          name: g.name,
          batchYear: g.batchYear,
          organizationOrSchool: g.organizationOrSchool,
          category: g.category,
          address: g.address,
          description: g.description,
          creatorUid: g.creatorUid,
          creatorName: creator?.fullName || 'NagrikSewa Member',
          creatorAvatarUrl: creator?.avatarUrl || '',
          privacy: g.privacy,
          isFeatured: g.isFeatured,
          isActive: g.isActive,
          memberCount: members.length,
          postsCount: postCountByGroup.get(g.id) || 0,
          isMember,
          isOwner,
          members,
          createdAt: g.createdAt,
          updatedAt: g.updatedAt,
        };
      });

    if (!opts.includeInactive) {
      enriched = enriched.filter((g) => {
        if (g.privacy === 'friends') {
          if (!viewerUid) return false;
          return g.isMember || g.creatorUid === viewerUid || viewerFriendSet.has(g.creatorUid);
        }
        return true;
      });
    }

    if (opts.mineOnly && viewerUid) {
      enriched = enriched.filter((g) => g.isMember || g.creatorUid === viewerUid);
    }

    if (q) {
      enriched = enriched.filter((g) => {
        const memberNames = g.members.map((m) => `${m.fullName} ${m.officeName} ${m.address}`).join(' ');
        return `${g.name} ${g.batchYear} ${g.organizationOrSchool} ${g.category} ${g.address} ${g.description} ${g.creatorName} ${memberNames}`
          .toLowerCase()
          .includes(q);
      });
    }

    return enriched;
  }

  app.get('/api/batch-groups', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const q = String(req.query.q || '');
      const mineOnly = String(req.query.mine || '') === '1';
      const groups = await buildBatchGroupsResponse({
        viewerUid: req.profile?.uid,
        includeInactive: false,
        q,
        mineOnly,
      });
      res.json({ groups });
    } catch (error) {
      console.error('Batch groups list failed:', error);
      res.status(500).json({ error: 'Unable to load batch groups.' });
    }
  });

  app.get('/api/batch-groups-people', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const viewerUid = req.profile!.uid;
      const q = String(req.query.q || '').trim().toLowerCase();

      const [allUsers, allFriendReqs] = await Promise.all([
        db.select().from(profiles).where(eq(profiles.isActive, true)).orderBy(desc(profiles.isPartnerFeatured), asc(profiles.fullName)),
        db
          .select()
          .from(friendRequests)
          .where(
            and(
              eq(friendRequests.status, 'accepted'),
              or(eq(friendRequests.senderUid, viewerUid), eq(friendRequests.receiverUid, viewerUid))
            )
          ),
      ]);

      const friendUidSet = new Set<string>();
      for (const fr of allFriendReqs) {
        friendUidSet.add(fr.senderUid === viewerUid ? fr.receiverUid : fr.senderUid);
      }

      let people = allUsers
        .filter((u) => !u.uid.startsWith('pending:') && u.uid !== viewerUid)
        .map((u) => {
          const occ = parseOccupationDetails(u.occupationDetailsJson);
          const orgName = u.officeName || occ.officeName || occ.businessName || occ.schoolOrCollegeName || '';
          return {
            uid: u.uid,
            fullName: u.fullName || 'NagrikSewa Member',
            avatarUrl: u.avatarUrl || '',
            headline: u.headline || u.partnerPosition || orgName || 'Citizen Member',
            officeName: orgName,
            occupationSummary: [u.partnerPosition || occ.position || occ.businessRole || occ.studentLevel, orgName]
              .filter(Boolean)
              .join(' · '),
            address: u.address || '',
            isFriend: friendUidSet.has(u.uid),
            isPartnerFeatured: Boolean(u.isPartnerFeatured),
          };
        });

      if (q) {
        people = people.filter((p) =>
          `${p.fullName} ${p.headline} ${p.officeName} ${p.occupationSummary} ${p.address}`.toLowerCase().includes(q)
        );
      }

      people.sort((a, b) => Number(b.isFriend) - Number(a.isFriend) || Number(b.isPartnerFeatured) - Number(a.isPartnerFeatured));
      res.json({ people: people.slice(0, 60) });
    } catch (error) {
      console.error('Batch group people lookup failed:', error);
      res.status(500).json({ error: 'Unable to load people directory.' });
    }
  });

  app.get('/api/batch-groups/:identifier', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const identifier = decodeURIComponent(String(req.params.identifier || '').trim());
      const groups = await buildBatchGroupsResponse({
        viewerUid: req.profile?.uid,
        includeInactive: false,
      });
      const numId = Number(identifier);
      const found =
        Number.isInteger(numId) && numId > 0
          ? groups.find((g) => g.id === numId)
          : groups.find((g) => g.slug === identifier);
      if (!found) {
        return res.status(404).json({ error: 'Batch group not found.' });
      }
      res.json({ group: found });
    } catch (error) {
      console.error('Batch group detail failed:', error);
      res.status(500).json({ error: 'Unable to load batch group.' });
    }
  });

  app.post('/api/batch-groups', requireAuth, rateLimit(25, 60_000), async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const b = req.body || {};
      const name = String(b.name || '').trim().slice(0, 120);
      if (name.length < 2) {
        return res.status(400).json({ error: 'Please enter a batch group name (at least 2 characters).' });
      }

      const batchYear = String(b.batchYear || '').trim().slice(0, 40);
      const organizationOrSchool = String(b.organizationOrSchool || '').trim().slice(0, 160);
      const category = String(b.category || 'Batch & Society').trim().slice(0, 80) || 'Batch & Society';
      const address = String(b.address || '').trim().slice(0, 160);
      const description = String(b.description || '').trim().slice(0, 600);
      const privacy = b.privacy === 'friends' ? 'friends' : 'public';
      const memberUidsRaw: string[] = Array.isArray(b.memberUids)
        ? b.memberUids.map((u: unknown) => String(u || '').trim()).filter(Boolean)
        : [];

      const [created] = await db
        .insert(batchGroups)
        .values({
          slug: slugifyBatchName(name),
          name,
          batchYear,
          organizationOrSchool,
          category,
          address,
          description,
          creatorUid: req.profile!.uid,
          privacy,
          isFeatured: false,
          isActive: true,
        })
        .returning();

      const uniqueUids = Array.from(new Set(memberUidsRaw.filter((uid) => uid !== req.profile!.uid)));
      const validUsers =
        uniqueUids.length > 0
          ? await db
              .select({ uid: profiles.uid })
              .from(profiles)
              .where(and(inArray(profiles.uid, uniqueUids), eq(profiles.isActive, true)))
          : [];

      const memberInserts: Array<{ groupId: number; userUid: string; role: string; addedByUid: string }> = [
        { groupId: created.id, userUid: req.profile!.uid, role: 'owner', addedByUid: req.profile!.uid },
      ];
      for (const u of validUsers) {
        memberInserts.push({
          groupId: created.id,
          userUid: u.uid,
          role: 'member',
          addedByUid: req.profile!.uid,
        });
      }
      await db.insert(batchGroupMembers).values(memberInserts);

      for (const u of validUsers) {
        if (!u.uid.startsWith('mentor:') && !u.uid.startsWith('partner:')) {
          await db.insert(notifications).values({
            userUid: u.uid,
            titleEn: `${req.profile!.fullName || 'A friend'} added you to batch group "${name}"`,
            titleNe: `${req.profile!.fullName || 'एक साथी'} ले तपाईंलाई "${name}" ब्याच समूहमा थप्नुभयो`,
            messageEn: 'Open Our Partners or Home Connections to view your batch members.',
            messageNe: 'ब्याचका साथीहरू हेर्न हाम्रो साझेदार वा गृहपृष्ठ खोल्नुहोस्।',
            type: 'batch_group',
            linkUrl: '/partners',
          });
        }
      }

      const enriched = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: false });
      const createdGroup = enriched.find((g) => g.id === created.id);
      res.status(201).json({ group: createdGroup || created });
    } catch (error) {
      console.error('Create batch group failed:', error);
      res.status(500).json({ error: 'Unable to create batch group.' });
    }
  });

  app.patch('/api/batch-groups/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid batch group ID.' });

      const [existing] = await db.select().from(batchGroups).where(eq(batchGroups.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Batch group not found.' });

      const isAdminRole = req.profile!.role === 'super_admin' || req.profile!.role === 'admin';
      if (existing.creatorUid !== req.profile!.uid && !isAdminRole) {
        return res.status(403).json({ error: 'Only the batch group creator or admin can edit this group.' });
      }

      const b = req.body || {};
      const nextName = b.name !== undefined ? String(b.name || '').trim().slice(0, 120) : existing.name;
      if (nextName.length < 2) {
        return res.status(400).json({ error: 'Batch group name must be at least 2 characters.' });
      }

      await db
        .update(batchGroups)
        .set({
          name: nextName,
          batchYear: b.batchYear !== undefined ? String(b.batchYear || '').trim().slice(0, 40) : existing.batchYear,
          organizationOrSchool:
            b.organizationOrSchool !== undefined
              ? String(b.organizationOrSchool || '').trim().slice(0, 160)
              : existing.organizationOrSchool,
          category: b.category !== undefined ? String(b.category || '').trim().slice(0, 80) : existing.category,
          address: b.address !== undefined ? String(b.address || '').trim().slice(0, 160) : existing.address,
          description: b.description !== undefined ? String(b.description || '').trim().slice(0, 600) : existing.description,
          privacy: b.privacy === 'friends' ? 'friends' : b.privacy === 'public' ? 'public' : existing.privacy,
          updatedAt: new Date(),
        })
        .where(eq(batchGroups.id, id));

      const enriched = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: false });
      res.json({ group: enriched.find((g) => g.id === id) });
    } catch (error) {
      console.error('Update batch group failed:', error);
      res.status(500).json({ error: 'Unable to update batch group.' });
    }
  });

  app.delete('/api/batch-groups/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid batch group ID.' });

      const [existing] = await db.select().from(batchGroups).where(eq(batchGroups.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Batch group not found.' });

      const isAdminRole = req.profile!.role === 'super_admin' || req.profile!.role === 'admin';
      if (existing.creatorUid !== req.profile!.uid && !isAdminRole) {
        return res.status(403).json({ error: 'Only the batch group creator or admin can delete this group.' });
      }

      await db.delete(batchGroups).where(eq(batchGroups.id, id));
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete batch group failed:', error);
      res.status(500).json({ error: 'Unable to delete batch group.' });
    }
  });

  app.post('/api/batch-groups/:id/members', requireAuth, rateLimit(40, 60_000), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid batch group ID.' });

      const [group] = await db.select().from(batchGroups).where(eq(batchGroups.id, id)).limit(1);
      if (!group || !group.isActive) return res.status(404).json({ error: 'Batch group not found.' });

      const rawList: string[] = [];
      if (Array.isArray(req.body?.memberUids)) {
        for (const u of req.body.memberUids) {
          const clean = String(u || '').trim();
          if (clean) rawList.push(clean);
        }
      }
      if (req.body?.memberUid) {
        const clean = String(req.body.memberUid).trim();
        if (clean) rawList.push(clean);
      }
      if (rawList.length === 0) {
        rawList.push(req.profile!.uid);
      }

      const uniqueUids = Array.from(new Set(rawList));
      const existingMembers = await db
        .select()
        .from(batchGroupMembers)
        .where(eq(batchGroupMembers.groupId, id));
      const existingSet = new Set(existingMembers.map((m) => m.userUid));
      const isViewerMemberOrCreator =
        group.creatorUid === req.profile!.uid || existingSet.has(req.profile!.uid);

      const addingOthers = uniqueUids.some((u) => u !== req.profile!.uid);
      const isAdminRole = req.profile!.role === 'super_admin' || req.profile!.role === 'admin';
      if (group.privacy === 'friends' && !isViewerMemberOrCreator && !isAdminRole) {
        return res.status(403).json({ error: 'Join or be a member of this batch group first.' });
      }
      if (addingOthers && !isViewerMemberOrCreator && !isAdminRole) {
        return res.status(403).json({ error: 'Join this batch group first before adding friends.' });
      }

      const toAddUids = uniqueUids.filter((u) => !existingSet.has(u));
      if (toAddUids.length > 0) {
        const validProfiles = await db
          .select({ uid: profiles.uid })
          .from(profiles)
          .where(and(inArray(profiles.uid, toAddUids), eq(profiles.isActive, true)));

        if (validProfiles.length > 0) {
          await db.insert(batchGroupMembers).values(
            validProfiles.map((p) => ({
              groupId: id,
              userUid: p.uid,
              role: p.uid === group.creatorUid ? 'owner' : 'member',
              addedByUid: req.profile!.uid,
            }))
          );
          await db.update(batchGroups).set({ updatedAt: new Date() }).where(eq(batchGroups.id, id));

          for (const p of validProfiles) {
            if (p.uid !== req.profile!.uid && !p.uid.startsWith('mentor:') && !p.uid.startsWith('partner:')) {
              await db.insert(notifications).values({
                userUid: p.uid,
                titleEn: `${req.profile!.fullName || 'A friend'} added you to "${group.name}"`,
                titleNe: `${req.profile!.fullName || 'एक साथी'} ले तपाईंलाई "${group.name}" ब्याच समूहमा थप्नुभयो`,
                messageEn: 'Connect with your batchmates in Our Partners & Home Connections.',
                messageNe: 'आफ्ना ब्याच साथीहरूसँग जोडिन साझेदार वा गृहपृष्ठ खोल्नुहोस्।',
                type: 'batch_group',
                linkUrl: '/partners',
              });
            }
          }
        }
      }

      const enriched = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: false });
      res.json({ group: enriched.find((g) => g.id === id) });
    } catch (error) {
      console.error('Add batch group members failed:', error);
      res.status(500).json({ error: 'Unable to add members to batch group.' });
    }
  });

  app.delete('/api/batch-groups/:id/members/:memberUid', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const memberUid = decodeURIComponent(String(req.params.memberUid || '').trim());
      if (!Number.isInteger(id) || id <= 0 || !memberUid) {
        return res.status(400).json({ error: 'Invalid request.' });
      }

      const [group] = await db.select().from(batchGroups).where(eq(batchGroups.id, id)).limit(1);
      if (!group) return res.status(404).json({ error: 'Batch group not found.' });

      const isAdminRole = req.profile!.role === 'super_admin' || req.profile!.role === 'admin';
      const isSelf = memberUid === req.profile!.uid;
      if (!isSelf && group.creatorUid !== req.profile!.uid && !isAdminRole) {
        return res.status(403).json({ error: 'Not authorized to remove this member.' });
      }

      await db
        .delete(batchGroupMembers)
        .where(and(eq(batchGroupMembers.groupId, id), eq(batchGroupMembers.userUid, memberUid)));

      const enriched = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: false });
      res.json({ group: enriched.find((g) => g.id === id) || null, removedUid: memberUid });
    } catch (error) {
      console.error('Remove batch group member failed:', error);
      res.status(500).json({ error: 'Unable to remove member.' });
    }
  });

  // Facebook-style Direct Messaging & Inbox Endpoints (Users & Partners)
  app.get('/api/messages/inbox', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const myUid = req.profile!.uid;
      const rows = await db
        .select()
        .from(directMessages)
        .where(
          and(
            eq(directMessages.isHidden, false),
            or(eq(directMessages.senderUid, myUid), eq(directMessages.receiverUid, myUid))
          )
        )
        .orderBy(desc(directMessages.createdAt));

      const allProfiles = await db
        .select({
          id: profiles.id,
          uid: profiles.uid,
          fullName: profiles.fullName,
          headline: profiles.headline,
          officeName: profiles.officeName,
          avatarUrl: profiles.avatarUrl,
          isPartnerFeatured: profiles.isPartnerFeatured,
          address: profiles.address,
          officeAddress: profiles.officeAddress,
          role: profiles.role,
          isActive: profiles.isActive,
        })
        .from(profiles)
        .where(eq(profiles.isActive, true))
        .orderBy(desc(profiles.isPartnerFeatured), desc(profiles.workDoneCount));

      const profileByUid = new Map(allProfiles.map((p) => [p.uid, p]));
      const convMap = new Map<
        string,
        {
          otherUid: string;
          otherName: string;
          otherHeadline: string;
          otherAvatarUrl: string;
          isPartnerFeatured: boolean;
          lastMessage: string;
          lastSenderUid: string;
          lastContextType: string;
          lastAt: Date;
          unreadCount: number;
          totalCount: number;
        }
      >();

      let totalUnread = 0;
      for (const msg of rows) {
        const isIncoming = msg.receiverUid === myUid;
        const otherUid = isIncoming ? msg.senderUid : msg.receiverUid;
        if (!otherUid || otherUid === myUid) continue;
        const prof = profileByUid.get(otherUid);
        const isUnread = isIncoming && !msg.isRead;
        if (isUnread) totalUnread += 1;

        const existing = convMap.get(otherUid);
        if (!existing) {
          convMap.set(otherUid, {
            otherUid,
            otherName:
              prof?.fullName ||
              (isIncoming ? msg.senderName : msg.receiverName) ||
              'NagrikSewa Member',
            otherHeadline: prof?.headline || prof?.officeName || '',
            otherAvatarUrl: prof?.avatarUrl || '',
            isPartnerFeatured: Boolean(prof?.isPartnerFeatured),
            lastMessage: msg.body,
            lastSenderUid: msg.senderUid,
            lastContextType: msg.contextType || 'direct',
            lastAt: msg.createdAt,
            unreadCount: isUnread ? 1 : 0,
            totalCount: 1,
          });
        } else {
          existing.totalCount += 1;
          if (isUnread) existing.unreadCount += 1;
        }
      }

      const contacts = allProfiles
        .filter((p) => p.uid !== myUid)
        .slice(0, 60)
        .map((p) => ({
          id: p.id,
          uid: p.uid,
          fullName: p.fullName || 'NagrikSewa Member',
          headline: p.headline || p.officeName || '',
          avatarUrl: p.avatarUrl || '',
          isPartnerFeatured: Boolean(p.isPartnerFeatured),
          locationLabel: p.officeAddress || p.address || '',
        }));

      res.json({
        conversations: Array.from(convMap.values()),
        unreadCount: totalUnread,
        contacts,
      });
    } catch (error) {
      console.error('Messages inbox fetch failed:', error);
      res.status(500).json({ error: 'Unable to load inbox.' });
    }
  });

  app.get('/api/messages/thread/:otherUid', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const myUid = req.profile!.uid;
      const rawIdentifier = decodeURIComponent(String(req.params.otherUid || '').trim());
      if (!rawIdentifier) return res.status(400).json({ error: 'Invalid recipient identifier.' });

      const numericId = Number(rawIdentifier);
      const [targetProfile] =
        Number.isInteger(numericId) && numericId > 0
          ? await db.select().from(profiles).where(eq(profiles.id, numericId)).limit(1)
          : await db.select().from(profiles).where(eq(profiles.uid, rawIdentifier)).limit(1);

      const resolvedUid = targetProfile?.uid || rawIdentifier;

      await db
        .update(directMessages)
        .set({ isRead: true, updatedAt: new Date() })
        .where(
          and(
            eq(directMessages.senderUid, resolvedUid),
            eq(directMessages.receiverUid, myUid),
            eq(directMessages.isRead, false)
          )
        );

      const messages = await db
        .select()
        .from(directMessages)
        .where(
          and(
            eq(directMessages.isHidden, false),
            or(
              and(eq(directMessages.senderUid, myUid), eq(directMessages.receiverUid, resolvedUid)),
              and(eq(directMessages.senderUid, resolvedUid), eq(directMessages.receiverUid, myUid))
            )
          )
        )
        .orderBy(asc(directMessages.createdAt));

      res.json({
        recipient: targetProfile
          ? {
              id: targetProfile.id,
              uid: targetProfile.uid,
              fullName: targetProfile.fullName || 'NagrikSewa Partner',
              headline: targetProfile.headline || targetProfile.officeName || '',
              avatarUrl: targetProfile.avatarUrl || '',
              isPartnerFeatured: Boolean(targetProfile.isPartnerFeatured),
              locationLabel: targetProfile.officeAddress || targetProfile.address || '',
            }
          : {
              id: 0,
              uid: resolvedUid,
              fullName: 'NagrikSewa Member',
              headline: '',
              avatarUrl: '',
              isPartnerFeatured: false,
              locationLabel: '',
            },
        messages,
      });
    } catch (error) {
      console.error('Message thread fetch failed:', error);
      res.status(500).json({ error: 'Unable to load conversation.' });
    }
  });

  app.post('/api/messages', requireAuth, rateLimit(40, 60_000), async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const myUid = req.profile!.uid;
      const rawReceiver = String(req.body?.receiverUid || '').trim();
      const body = String(req.body?.body || '').trim().slice(0, 2000);
      const subject = String(req.body?.subject || '').trim().slice(0, 160);
      const contextType = String(req.body?.contextType || 'direct').trim().slice(0, 40) || 'direct';
      const contextId = String(req.body?.contextId || '').trim().slice(0, 120);

      if (!rawReceiver || !body) {
        return res.status(400).json({ error: 'Recipient and message text are required.' });
      }

      const numericId = Number(rawReceiver);
      const [targetProfile] =
        Number.isInteger(numericId) && numericId > 0
          ? await db.select().from(profiles).where(eq(profiles.id, numericId)).limit(1)
          : await db.select().from(profiles).where(eq(profiles.uid, rawReceiver)).limit(1);

      const resolvedReceiverUid = targetProfile?.uid || rawReceiver;
      if (resolvedReceiverUid === myUid) {
        return res.status(400).json({ error: 'You cannot send a direct message to yourself.' });
      }
      if (!targetProfile && !resolvedReceiverUid.startsWith('partner:') && !resolvedReceiverUid.startsWith('mentor:')) {
        return res.status(404).json({ error: 'Recipient profile not found.' });
      }

      const senderName = req.profile!.fullName || 'NagrikSewa Member';
      const receiverName = targetProfile?.fullName || String(req.body?.receiverName || '').trim() || 'NagrikSewa Partner';

      const [created] = await db
        .insert(directMessages)
        .values({
          senderUid: myUid,
          receiverUid: resolvedReceiverUid,
          senderName,
          receiverName,
          subject,
          body,
          contextType,
          contextId,
          isRead: false,
          isHidden: false,
        })
        .returning();

      if (
        resolvedReceiverUid &&
        !resolvedReceiverUid.startsWith('mentor:') &&
        !resolvedReceiverUid.startsWith('partner:')
      ) {
        await db.insert(notifications).values({
          userUid: resolvedReceiverUid,
          titleEn: `New message from ${senderName}`,
          titleNe: `${senderName} बाट नयाँ सन्देश`,
          messageEn: body.slice(0, 140),
          messageNe: body.slice(0, 140),
          type: 'direct_message',
          linkUrl: `/messages?to=${encodeURIComponent(myUid)}`,
        });
      }

      res.status(201).json({ message: created });
    } catch (error) {
      console.error('Send direct message failed:', error);
      res.status(500).json({ error: 'Unable to send message.' });
    }
  });

  // Protected Administrator Endpoints
  app.get(
    '/api/admin/overview',
    requireAuth,
    requireRoles(['super_admin', 'admin', 'content_editor', 'service_operator']),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const [
          userCount,
          svcCount,
          offCount,
          instCount,
          reqRows,
          repRows,
          newsCount,
          ticketRows,
          auditRows,
          paymentRows,
          consentRows,
          bookingRows,
          offeringRows,
          shopCatRows,
          shopProdRows,
          shopOrderRows,
          marqueeCount,
          heroPhotoCount,
          localBizCount,
          bizOffCount,
        ] = await Promise.all([
          db.select({ count: sql<number>`count(*)::int` }).from(profiles),
          db.select({ count: sql<number>`count(*)::int` }).from(services),
          db.select({ count: sql<number>`count(*)::int` }).from(offices),
          db.select({ count: sql<number>`count(*)::int` }).from(institutions),
          db.select().from(serviceRequests).orderBy(desc(serviceRequests.createdAt)),
          db.select().from(reports).orderBy(desc(reports.createdAt)),
          db.select({ count: sql<number>`count(*)::int` }).from(news),
          db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt)),
          db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(50),
          db.select().from(payments).orderBy(desc(payments.createdAt)).limit(50),
          db.select().from(consentRecords).orderBy(desc(consentRecords.createdAt)).limit(50),
          db.select().from(bookingOrders).orderBy(desc(bookingOrders.createdAt)),
          db.select().from(bookingOfferings).orderBy(asc(bookingOfferings.sortOrder), asc(bookingOfferings.id)),
          db.select().from(shopCategories).orderBy(asc(shopCategories.sortOrder), asc(shopCategories.id)),
          db.select().from(shopProducts).orderBy(asc(shopProducts.sortOrder), asc(shopProducts.id)),
          db.select().from(shopOrders).orderBy(desc(shopOrders.createdAt)),
          db.select({ count: sql<number>`count(*)::int` }).from(marqueeNotices),
          db.select({ count: sql<number>`count(*)::int` }).from(heroCarouselPhotos),
          db.select({ count: sql<number>`count(*)::int` }).from(localBusinesses),
          db.select({ count: sql<number>`count(*)::int` }).from(businessOfferings),
        ]);

        const visibleRequests = reqRows;

        res.json({
          stats: {
            users: userCount[0]?.count ?? 0,
            services: svcCount[0]?.count ?? 0,
            offices: offCount[0]?.count ?? 0,
            institutions: instCount[0]?.count ?? 0,
            requestsTotal: visibleRequests.length,
            requestsPending: visibleRequests.filter((r) => r.status === 'submitted' || r.status === 'under_review').length,
            bookingsTotal: bookingRows.length,
            bookingsPending: bookingRows.filter((b) => b.status === 'submitted' || b.status === 'processing').length,
            shopProductsTotal: shopProdRows.length,
            shopOrdersTotal: shopOrderRows.length,
            shopOrdersPending: shopOrderRows.filter((o) => o.orderStatus === 'placed' || o.orderStatus === 'processing').length,
            marqueeNoticesTotal: marqueeCount[0]?.count ?? 0,
            heroPhotosTotal: heroPhotoCount[0]?.count ?? 0,
            localBusinessesTotal: localBizCount[0]?.count ?? 0,
            businessOfferingsTotal: bizOffCount[0]?.count ?? 0,
            reportsTotal: repRows.length,
            news: newsCount[0]?.count ?? 0,
            openTickets: ticketRows.filter((t) => t.status === 'open').length,
          },
          requests: visibleRequests,
          bookings: bookingRows,
          bookingOfferings: offeringRows,
          shopCategories: shopCatRows,
          shopProducts: shopProdRows,
          shopOrders: shopOrderRows,
          reports: repRows,
          tickets: ticketRows,
          auditLogs: auditRows,
          payments: paymentRows,
          consents: consentRows,
        });
      } catch (error) {
        console.error('Admin overview failed:', error);
        res.status(500).json({ error: 'Unable to load admin overview.' });
      }
    }
  );

  app.get(
    '/api/admin/users',
    requireAuth,
    requirePermission('manageUsers'),
    async (_req, res) => {
      try {
        await ensureSeeded();
        const [userRows, roleRows, reqCounts, orderCounts, bookingCounts] =
          await Promise.all([
            db
              .select()
              .from(profiles)
              .orderBy(desc(profiles.lastLoginAt), desc(profiles.createdAt), desc(profiles.id)),
            db.select().from(roles),
            db
              .select({
                uid: serviceRequests.userUid,
                count: sql<number>`count(*)::int`,
              })
              .from(serviceRequests)
              .groupBy(serviceRequests.userUid),
            db
              .select({
                uid: shopOrders.userUid,
                count: sql<number>`count(*)::int`,
              })
              .from(shopOrders)
              .groupBy(shopOrders.userUid),
            db
              .select({
                uid: bookingOrders.userUid,
                count: sql<number>`count(*)::int`,
              })
              .from(bookingOrders)
              .groupBy(bookingOrders.userUid),
          ]);

        const reqMap = new Map(reqCounts.map((r) => [r.uid, r.count]));
        const orderMap = new Map(orderCounts.map((r) => [r.uid, r.count]));
        const bookingMap = new Map(bookingCounts.map((r) => [r.uid, r.count]));

        const enrichedUsers = userRows.map((row) => ({
          ...sanitizeProfile(row),
          activitySummary: {
            serviceRequests: reqMap.get(row.uid) ?? 0,
            shopOrders: orderMap.get(row.uid) ?? 0,
            bookings: bookingMap.get(row.uid) ?? 0,
          },
        }));

        const summary = {
          totalUsers: enrichedUsers.length,
          activeUsers: enrichedUsers.filter((u) => u.isActive).length,
          customers: enrichedUsers.filter(
            (u) =>
              u.role === 'customer' &&
              !u.uid.startsWith('mentor:') &&
              !u.uid.startsWith('partner:')
          ).length,
          partners: enrichedUsers.filter(
            (u) => u.isMentor || u.uid.startsWith('mentor:') || u.uid.startsWith('partner:')
          ).length,
          staffAndAdmins: enrichedUsers.filter((u) =>
            ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(u.role)
          ).length,
          passwordAccounts: enrichedUsers.filter((u) => u.hasPassword).length,
        };

        res.json({ users: enrichedUsers, roles: roleRows, summary });
      } catch (error) {
        console.error('Admin users fetch failed:', error);
        res.status(500).json({ error: 'Unable to load users.' });
      }
    }
  );

  app.post(
    '/api/admin/users/sync-records',
    requireAuth,
    requirePermission('manageUsers'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const incomingRecords = Array.isArray(req.body?.records) ? req.body.records : [];
        let insertedCount = 0;
        let updatedCount = 0;

        for (const rec of incomingRecords.slice(0, 500)) {
          if (!rec || typeof rec !== 'object') continue;
          const uid = String(rec.uid || '').trim().slice(0, 128);
          const email = String(rec.email || '').trim().toLowerCase().slice(0, 160);
          if (!uid && !email) continue;

          const existingByUid = uid
            ? await db.select().from(profiles).where(eq(profiles.uid, uid)).limit(1)
            : [];
          const existingByEmail =
            existingByUid.length === 0 && email
              ? await db
                  .select()
                  .from(profiles)
                  .where(sql`lower(${profiles.email}) = ${email}`)
                  .limit(1)
              : [];

          const match = existingByUid[0] || existingByEmail[0];
          const fullName = String(rec.fullName || '').trim().slice(0, 120);
          const phone = String(rec.phone || '').trim().slice(0, 40);
          const gender = String(rec.gender || '').trim().slice(0, 30);
          const address = String(rec.address || '').trim().slice(0, 240);
          const dateOfBirth = String(rec.dateOfBirth || '').trim().slice(0, 30);
          const dobBs = String(rec.dobBs || '').trim().slice(0, 30);
          const provinceId = rec.provinceId ? Number(rec.provinceId) || null : null;
          const accountDetailsCompleted = Boolean(rec.accountDetailsCompleted);
          const occupationType = sanitizeOccupationType(rec.occupationType);
          const avatarUrl = sanitizeSafeUrl(rec.photoUrl || rec.avatarUrl || '');
          const authProvider = String(rec.authProvider || 'google').trim().slice(0, 40) || 'google';
          const incomingLoginCount = Math.max(1, Number(rec.loginCount || 1) || 1);
          const parsedLastLogin = rec.updatedAt ? new Date(String(rec.updatedAt)) : new Date();
          const validLastLogin = Number.isNaN(parsedLastLogin.getTime()) ? new Date() : parsedLastLogin;

          if (match) {
            const nextUpdates: Record<string, unknown> = {
              updatedAt: new Date(),
            };
            if (!match.fullName && fullName) nextUpdates.fullName = fullName;
            if (!match.phone && phone) nextUpdates.phone = phone;
            if (!match.gender && gender) nextUpdates.gender = gender;
            if (!match.address && address) nextUpdates.address = address;
            if (!match.dateOfBirth && dateOfBirth) nextUpdates.dateOfBirth = dateOfBirth;
            if (!match.dobBs && dobBs) nextUpdates.dobBs = dobBs;
            if (!match.provinceId && provinceId) nextUpdates.provinceId = provinceId;
            if (!match.accountDetailsCompleted && accountDetailsCompleted) {
              nextUpdates.accountDetailsCompleted = true;
            }
            if (!match.occupationType && occupationType) nextUpdates.occupationType = occupationType;
            if (!match.avatarUrl && avatarUrl) nextUpdates.avatarUrl = avatarUrl;
            if ((match.loginCount ?? 1) < incomingLoginCount) {
              nextUpdates.loginCount = incomingLoginCount;
            }
            if (!match.lastLoginAt || validLastLogin > new Date(match.lastLoginAt)) {
              nextUpdates.lastLoginAt = validLastLogin;
            }
            if (Object.keys(nextUpdates).length > 1) {
              await db.update(profiles).set(nextUpdates).where(eq(profiles.id, match.id));
              updatedCount += 1;
            }
          } else {
            const safeUid = uid || `cloud:${crypto.randomUUID()}`;
            const safeEmail = email || `${safeUid}@nagriksewa.local`;
            const assignedRole: UserRole =
              safeEmail === 'ravishanker2054@gmail.com' ? 'super_admin' : 'customer';
            await db.insert(profiles).values({
              uid: safeUid,
              email: safeEmail,
              fullName: fullName || safeEmail.split('@')[0] || 'NagrikSewa User',
              phone,
              gender,
              address,
              dateOfBirth,
              dobBs,
              provinceId,
              accountDetailsCompleted,
              occupationType,
              avatarUrl,
              role: assignedRole,
              preferredLanguage: rec.preferredLanguage === 'ne' ? 'ne' : 'en',
              isActive: true,
              authProvider,
              loginCount: incomingLoginCount,
              lastLoginAt: validLastLogin,
            });
            insertedCount += 1;
          }
        }

        if (insertedCount > 0 || updatedCount > 0) {
          await logAudit(
            req.profile!.uid,
            req.profile!.email,
            'sync_cloud_user_records',
            'profile',
            'batch',
            `Synced cloud user records (inserted=${insertedCount}, updated=${updatedCount})`
          );
        }

        const allUsers = await db
          .select()
          .from(profiles)
          .orderBy(desc(profiles.lastLoginAt), desc(profiles.createdAt), desc(profiles.id));

        return res.json({
          insertedCount,
          updatedCount,
          totalUsers: allUsers.length,
          users: allUsers.map(sanitizeProfile),
        });
      } catch (error) {
        console.error('Sync cloud user records failed:', error);
        return res.status(500).json({ error: 'Unable to synchronize cloud user records.' });
      }
    }
  );

  app.post(
    '/api/admin/users/invite',
    requireAuth,
    requirePermission('manageUsers'),
    async (req: AuthRequest, res) => {
      try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const fullName = String(req.body?.fullName || '').trim() || email.split('@')[0];
        const role = req.body?.role as UserRole;
        const validRoles: UserRole[] = [
          'super_admin',
          'admin',
          'content_editor',
          'service_operator',
          'customer',
        ];
        if (!email || !email.includes('@')) {
          return res.status(400).json({ error: 'Valid email address is required.' });
        }
        if (!validRoles.includes(role)) {
          return res.status(400).json({ error: 'Invalid role specified.' });
        }
        if (role === 'super_admin' && req.profile!.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only Super Admin can assign super_admin.' });
        }

        const existingByEmail = await db
          .select()
          .from(profiles)
          .where(sql`lower(${profiles.email}) = ${email}`)
          .limit(1);

        let resultProfile;
        if (existingByEmail.length > 0) {
          const [updated] = await db
            .update(profiles)
            .set({ role, isActive: true, updatedAt: new Date() })
            .where(eq(profiles.id, existingByEmail[0].id))
            .returning();
          resultProfile = updated;
        } else {
          const [inserted] = await db
            .insert(profiles)
            .values({
              uid: `pending:${email}`,
              email,
              fullName,
              role,
              preferredLanguage: 'en',
              isActive: true,
            })
            .returning();
          resultProfile = inserted;
        }

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'grant_staff_access',
          'profile',
          email,
          `Assigned role=${role}`
        );

        res.status(201).json({ user: sanitizeProfile(resultProfile) });
      } catch (error) {
        console.error('Staff invite failed:', error);
        res.status(500).json({ error: 'Unable to grant staff permissions.' });
      }
    }
  );

  app.patch(
    '/api/admin/users/:id/role',
    requireAuth,
    requirePermission('manageUsers'),
    async (req: AuthRequest, res) => {
      try {
        const targetId = Number(req.params.id);
        const { role, isActive } = req.body as { role?: UserRole; isActive?: boolean };
        const validRoles: UserRole[] = [
          'super_admin',
          'admin',
          'content_editor',
          'service_operator',
          'customer',
        ];
        if (role && !validRoles.includes(role)) {
          return res.status(400).json({ error: 'Invalid role specified.' });
        }
        if (role === 'super_admin' && req.profile!.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only a Super Administrator can assign super_admin.' });
        }

        const [updated] = await db
          .update(profiles)
          .set({
            ...(role ? { role } : {}),
            ...(typeof isActive === 'boolean' ? { isActive } : {}),
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, targetId))
          .returning();

        if (!updated) return res.status(404).json({ error: 'User profile not found.' });

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_user_role',
          'profile',
          String(targetId),
          `Role=${updated.role}, Active=${updated.isActive}`
        );

        res.json({ user: sanitizeProfile(updated) });
      } catch (error) {
        console.error('Role update failed:', error);
        res.status(500).json({ error: 'Unable to update user.' });
      }
    }
  );

  app.patch(
    '/api/admin/users/:id/credentials',
    requireAuth,
    requirePermission('manageUsers'),
    async (req: AuthRequest, res) => {
      try {
        const targetId = Number(req.params.id);
        if (!Number.isInteger(targetId) || targetId <= 0) {
          return res.status(400).json({ error: 'Invalid user ID.' });
        }

        const [existing] = await db
          .select()
          .from(profiles)
          .where(eq(profiles.id, targetId))
          .limit(1);

        if (!existing) {
          return res.status(404).json({ error: 'User profile not found.' });
        }
        if (existing.role === 'super_admin' && req.profile!.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only a Super Administrator can edit a Super Administrator account.' });
        }

        const {
          email,
          fullName,
          phone,
          gender,
          address,
          dateOfBirth,
          dobBs,
          provinceId,
          accountDetailsCompleted,
          occupationType,
          occupationDetailsJson,
          newPassword,
          role,
          isActive,
          isMentor,
          isPartnerFeatured,
          officeName,
          officeAddress,
          partnerPosition,
          headline,
          expertise,
          bio,
        } = req.body as {
          email?: string;
          fullName?: string;
          phone?: string;
          gender?: string;
          address?: string;
          dateOfBirth?: string;
          dobBs?: string;
          provinceId?: number | null;
          accountDetailsCompleted?: boolean;
          occupationType?: string;
          occupationDetailsJson?: string;
          newPassword?: string;
          role?: UserRole;
          isActive?: boolean;
          isMentor?: boolean;
          isPartnerFeatured?: boolean;
          officeName?: string;
          officeAddress?: string;
          partnerPosition?: string;
          headline?: string;
          expertise?: string;
          bio?: string;
        };

        const validRoles: UserRole[] = [
          'super_admin',
          'admin',
          'content_editor',
          'service_operator',
          'customer',
        ];
        if (role && !validRoles.includes(role)) {
          return res.status(400).json({ error: 'Invalid role specified.' });
        }
        if (role === 'super_admin' && req.profile!.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only a Super Administrator can assign super_admin.' });
        }

        let nextEmail = existing.email;
        if (typeof email === 'string' && email.trim()) {
          const candidateEmail = email.trim().toLowerCase().slice(0, 160);
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail)) {
            return res.status(400).json({ error: 'Please provide a valid email address.' });
          }
          if (candidateEmail !== existing.email.toLowerCase()) {
            const [dup] = await db
              .select({ id: profiles.id })
              .from(profiles)
              .where(sql`lower(${profiles.email}) = ${candidateEmail}`)
              .limit(1);
            if (dup && dup.id !== targetId) {
              return res.status(409).json({ error: 'That email address is already assigned to another user.' });
            }
          }
          nextEmail = candidateEmail;
        }

        let nextPasswordHash = existing.passwordHash;
        let passwordChanged = false;
        if (typeof newPassword === 'string' && newPassword.length > 0) {
          if (newPassword.length < 8) {
            return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
          }
          nextPasswordHash = hashPassword(newPassword);
          passwordChanged = true;
        }

        const nextOccType =
          occupationType !== undefined
            ? sanitizeOccupationType(occupationType)
            : existing.occupationType;
        const parsedOcc =
          occupationDetailsJson !== undefined
            ? parseOccupationDetails(occupationDetailsJson)
            : parseOccupationDetails(existing.occupationDetailsJson);
        const nextDobBs =
          typeof dobBs === 'string'
            ? dobBs.trim().slice(0, 30)
            : parsedOcc.dobBs || existing.dobBs || '';
        if (nextDobBs && parsedOcc.dobBs !== nextDobBs) {
          parsedOcc.dobBs = nextDobBs;
        }
        const nextOccJson = JSON.stringify(parsedOcc);

        const [updated] = await db
          .update(profiles)
          .set({
            email: nextEmail,
            fullName: typeof fullName === 'string' ? fullName.trim().slice(0, 120) : existing.fullName,
            phone: typeof phone === 'string' ? phone.trim().slice(0, 40) : existing.phone,
            gender: typeof gender === 'string' ? gender.trim().slice(0, 30) : existing.gender,
            address: typeof address === 'string' ? address.trim().slice(0, 240) : existing.address,
            dateOfBirth:
              typeof dateOfBirth === 'string'
                ? dateOfBirth.trim().slice(0, 30)
                : existing.dateOfBirth,
            dobBs: nextDobBs,
            provinceId:
              provinceId !== undefined ? (provinceId ? Number(provinceId) : null) : existing.provinceId,
            ...(typeof accountDetailsCompleted === 'boolean'
              ? { accountDetailsCompleted }
              : {}),
            occupationType: nextOccType,
            occupationDetailsJson: nextOccJson,
            passwordHash: nextPasswordHash,
            ...(role ? { role } : {}),
            ...(typeof isActive === 'boolean' ? { isActive } : {}),
            ...(typeof isMentor === 'boolean' ? { isMentor } : {}),
            ...(typeof isPartnerFeatured === 'boolean' ? { isPartnerFeatured } : {}),
            ...(typeof officeName === 'string' ? { officeName: officeName.trim().slice(0, 160) } : {}),
            ...(typeof officeAddress === 'string' ? { officeAddress: officeAddress.trim().slice(0, 240) } : {}),
            ...(typeof partnerPosition === 'string' ? { partnerPosition: partnerPosition.trim().slice(0, 140) } : {}),
            ...(typeof headline === 'string' ? { headline: headline.trim().slice(0, 180) } : {}),
            ...(typeof expertise === 'string' ? { expertise: expertise.trim().slice(0, 300) } : {}),
            ...(typeof bio === 'string' ? { bio: bio.trim().slice(0, 1000) } : {}),
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, targetId))
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_update_user_credentials',
          'profile',
          String(targetId),
          `Email=${updated.email}, PasswordUpdated=${passwordChanged}, Role=${updated.role}`
        );

        res.json({ user: sanitizeProfile(updated) });
      } catch (error) {
        console.error('Admin credential update failed:', error);
        res.status(500).json({ error: 'Unable to update user email/password details.' });
      }
    }
  );

  app.patch(
    '/api/admin/requests/:id',
    requireAuth,
    requirePermission('manageRequests'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const { status, adminNotes, assignedOperatorUid, paymentStatus } = req.body;
        const allowedStatuses = new Set([
          'submitted',
          'under_review',
          'more_info_required',
          'in_progress',
          'completed',
          'cancelled',
        ]);

        const [existing] = await db
          .select()
          .from(serviceRequests)
          .where(eq(serviceRequests.id, id))
          .limit(1);
        if (!existing) return res.status(404).json({ error: 'Request not found.' });

        const nextStatus =
          status && allowedStatuses.has(String(status)) ? String(status) : existing.status;

        const [updated] = await db
          .update(serviceRequests)
          .set({
            status: nextStatus,
            adminNotes: typeof adminNotes === 'string' ? adminNotes.slice(0, 2000) : existing.adminNotes,
            assignedOperatorUid:
              typeof assignedOperatorUid === 'string' &&
              (req.profile!.role === 'super_admin' || req.profile!.role === 'admin')
                ? assignedOperatorUid
                : existing.assignedOperatorUid,
            paymentStatus:
              typeof paymentStatus === 'string' &&
              (req.profile!.role === 'super_admin' || req.profile!.role === 'admin')
                ? paymentStatus
                : existing.paymentStatus,
            updatedAt: new Date(),
          })
          .where(eq(serviceRequests.id, id))
          .returning();

        if (existing.userUid) {
          await db.insert(notifications).values({
            userUid: existing.userUid,
            titleEn: `Request Updated (${existing.referenceNo})`,
            titleNe: `अनुरोध अद्यावधिक (${existing.referenceNo})`,
            messageEn: `Status changed to "${nextStatus.replace(/_/g, ' ')}".`,
            messageNe: `तपाईंको अनुरोधको स्थिति "${nextStatus.replace(/_/g, ' ')}" मा अद्यावधिक गरिएको छ।`,
            type: 'request_update',
            linkUrl: `/track-request?ref=${existing.referenceNo}`,
          });
        }

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_service_request',
          'service_request',
          existing.referenceNo,
          `Status -> ${nextStatus}`
        );

        res.json({ request: updated });
      } catch (error) {
        console.error('Admin request update failed:', error);
        res.status(500).json({ error: 'Unable to update request.' });
      }
    }
  );

  app.patch(
    '/api/admin/reports/:id',
    requireAuth,
    requirePermission('manageRequests'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const { status, adminResponse } = req.body;
        const [updated] = await db
          .update(reports)
          .set({
            ...(status ? { status: String(status) } : {}),
            ...(typeof adminResponse === 'string'
              ? { adminResponse: adminResponse.slice(0, 2000) }
              : {}),
            updatedAt: new Date(),
          })
          .where(eq(reports.id, id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Report not found.' });

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_report',
          'report',
          updated.referenceNo,
          `Status -> ${updated.status}`
        );

        res.json({ report: updated });
      } catch (error) {
        console.error('Report update failed:', error);
        res.status(500).json({ error: 'Unable to update report.' });
      }
    }
  );

  app.post(
    '/api/admin/media',
    requireAuth,
    requirePermission('manageServices'),
    mediaUpload.single('file'),
    async (req: AuthRequest, res) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'Please select an image or video file to upload.' });
        }
        const mediaUrl = `/api/media/${req.file.filename}`;
        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'upload_step_media',
          'media',
          req.file.filename,
          `${req.file.mimetype} (${req.file.size} bytes)`
        );
        res.status(201).json({
          url: mediaUrl,
          fileName: req.file.originalname,
          mimeType: req.file.mimetype,
        });
      } catch (error) {
        console.error('Media upload failed:', error);
        res.status(500).json({ error: 'Unable to upload media.' });
      }
    }
  );

  app.patch(
    '/api/admin/settings',
    requireAuth,
    requirePermission('editSiteSettings'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const [current] = await db.select().from(siteSettings).limit(1);
        if (!current) {
          return res.status(500).json({ error: 'Site settings record missing.' });
        }
        const b = req.body || {};

        let nextPermissionsJson = current.permissionsJson;
        if (b.permissionsJson !== undefined) {
          if (req.profile!.role !== 'super_admin' && req.profile!.role !== 'admin') {
            return res.status(403).json({
              error: 'Only Super Admin or Admin can modify role permissions.',
            });
          }
          nextPermissionsJson =
            typeof b.permissionsJson === 'string'
              ? b.permissionsJson
              : JSON.stringify(b.permissionsJson);
        }

        const pickStr = (val: unknown, fallback: string, max = 2000) =>
          typeof val === 'string' ? val.trim().slice(0, max) : fallback;

        const nextSocialLinksJson =
          b.socialLinksJson !== undefined
            ? sanitizeSocialLinksJson(b.socialLinksJson, current.socialLinksJson || '')
            : current.socialLinksJson || '';

        let nextDefaultYoutubeUrl =
          b.defaultYoutubeUrl !== undefined
            ? sanitizeSafeUrl(b.defaultYoutubeUrl)
            : current.defaultYoutubeUrl;

        if (b.socialLinksJson !== undefined && b.defaultYoutubeUrl === undefined) {
          try {
            const list = JSON.parse(nextSocialLinksJson || '[]');
            if (Array.isArray(list)) {
              const yt = list.find(
                (it: { platform?: string; isActive?: boolean; url?: string }) =>
                  it?.platform === 'youtube' && it?.isActive !== false && it?.url
              );
              if (yt?.url) nextDefaultYoutubeUrl = sanitizeSafeUrl(yt.url) || nextDefaultYoutubeUrl;
            }
          } catch {
            // preserve existing defaultYoutubeUrl
          }
        }

        const [updated] = await db
          .update(siteSettings)
          .set({
            brandNameEn: pickStr(b.brandNameEn, current.brandNameEn, 120),
            brandNameNe: pickStr(b.brandNameNe, current.brandNameNe, 120),
            domainName: pickStr(b.domainName, current.domainName, 120),
            taglineEn: pickStr(b.taglineEn, current.taglineEn, 240),
            taglineNe: pickStr(b.taglineNe, current.taglineNe, 240),
            phone: pickStr(b.phone, current.phone, 80),
            phoneLabelEn: pickStr(b.phoneLabelEn, current.phoneLabelEn, 80),
            email: pickStr(b.email, current.email, 160),
            workingHoursEn: pickStr(b.workingHoursEn, current.workingHoursEn, 160),
            workingHoursNe: pickStr(b.workingHoursNe, current.workingHoursNe, 160),
            officeAddressEn: pickStr(b.officeAddressEn, current.officeAddressEn, 200),
            officeAddressNe: pickStr(b.officeAddressNe, current.officeAddressNe, 200),
            headerTopBarBgColor: sanitizeHexColor(b.headerTopBarBgColor, current.headerTopBarBgColor),
            headerBgColor: sanitizeHexColor(b.headerBgColor, current.headerBgColor),
            headerTextColor: sanitizeHexColor(b.headerTextColor, current.headerTextColor),
            footerBgColor: sanitizeHexColor(b.footerBgColor, current.footerBgColor),
            footerBottomBgColor: sanitizeHexColor(b.footerBottomBgColor, current.footerBottomBgColor),
            footerTextColor: sanitizeHexColor(b.footerTextColor, current.footerTextColor),
            logoBgColor: sanitizeHexColor(b.logoBgColor, current.logoBgColor),
            logoAccentColor: sanitizeHexColor(b.logoAccentColor, current.logoAccentColor),
            logoHighlightColor: sanitizeHexColor(b.logoHighlightColor, current.logoHighlightColor),
            primaryColor: sanitizeHexColor(b.primaryColor, current.primaryColor),
            secondaryColor: sanitizeHexColor(b.secondaryColor, current.secondaryColor),
            heroHeadlineEn: pickStr(b.heroHeadlineEn, current.heroHeadlineEn, 300),
            heroHeadlineNe: pickStr(b.heroHeadlineNe, current.heroHeadlineNe, 300),
            heroSubheadlineEn: pickStr(b.heroSubheadlineEn, current.heroSubheadlineEn, 800),
            heroSubheadlineNe: pickStr(b.heroSubheadlineNe, current.heroSubheadlineNe, 800),
            disclaimerBannerEn: pickStr(b.disclaimerBannerEn, current.disclaimerBannerEn, 1000),
            disclaimerBannerNe: pickStr(b.disclaimerBannerNe, current.disclaimerBannerNe, 1000),
            aboutSummaryEn: pickStr(b.aboutSummaryEn, current.aboutSummaryEn, 2000),
            aboutSummaryNe: pickStr(b.aboutSummaryNe, current.aboutSummaryNe, 2000),
            footerDescriptionEn: pickStr(b.footerDescriptionEn, current.footerDescriptionEn, 500),
            footerDescriptionNe: pickStr(b.footerDescriptionNe, current.footerDescriptionNe, 500),
            defaultYoutubeUrl: nextDefaultYoutubeUrl,
            youtubeButtonLabelEn: pickStr(b.youtubeButtonLabelEn, current.youtubeButtonLabelEn, 80),
            youtubeButtonLabelNe: pickStr(b.youtubeButtonLabelNe, current.youtubeButtonLabelNe, 80),
            socialLinksJson: nextSocialLinksJson,
            facebookBotEnabled:
              typeof b.facebookBotEnabled === 'boolean'
                ? b.facebookBotEnabled
                : current.facebookBotEnabled,
            facebookBotPageUrl:
              b.facebookBotPageUrl !== undefined
                ? sanitizeSafeUrl(b.facebookBotPageUrl) || current.facebookBotPageUrl
                : current.facebookBotPageUrl,
            facebookBotLastSyncedAt:
              typeof b.facebookBotLastSyncedAt === 'string'
                ? b.facebookBotLastSyncedAt.slice(0, 64)
                : current.facebookBotLastSyncedAt,
            permissionsJson: nextPermissionsJson,
            updatedAt: new Date(),
          })
          .where(eq(siteSettings.id, current.id))
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_site_settings',
          'site_settings',
          String(updated.id),
          `Updated branding, contact, colors & permissions`
        );

        res.json({ siteSettings: updated });
      } catch (error) {
        console.error('Update site settings failed:', error);
        res.status(500).json({ error: 'Unable to save site settings.' });
      }
    }
  );

  app.post(
    '/api/admin/services',
    requireAuth,
    requirePermission('manageServices'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const {
          slug,
          categoryId,
          titleEn,
          titleNe,
          summaryEn,
          summaryNe,
          descriptionEn,
          descriptionNe,
          authorityEn,
          authorityNe,
          eligibilityEn,
          eligibilityNe,
          officialUrl,
          imageUrl,
          youtubeUrl,
          stepsJson,
          faqJson,
          contactInfo,
          govFeeEn,
          govFeeNe,
          assistanceFeeNpr,
          processingTimeEn,
          processingTimeNe,
          verificationStatus,
          isPopular,
        } = req.body || {};

        const cleanTitleEn = String(titleEn || '').trim();
        const cleanTitleNe = String(titleNe || cleanTitleEn).trim();
        const catId = Number(categoryId);

        if (!cleanTitleEn || !cleanTitleNe || !Number.isInteger(catId) || catId <= 0) {
          return res.status(400).json({ error: 'Category and bilingual titles are required.' });
        }

        const [catExists] = await db
          .select({ id: serviceCategories.id })
          .from(serviceCategories)
          .where(eq(serviceCategories.id, catId))
          .limit(1);
        if (!catExists) {
          return res.status(400).json({ error: 'Selected service category does not exist.' });
        }

        let cleanSlug = String(slug || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 120);
        if (!cleanSlug) {
          cleanSlug = cleanTitleEn
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 100);
        }
        if (!cleanSlug) {
          cleanSlug = `service-${Date.now().toString(36)}`;
        }

        const [existingSlug] = await db
          .select({ id: services.id })
          .from(services)
          .where(eq(services.slug, cleanSlug))
          .limit(1);
        if (existingSlug) {
          return res.status(409).json({
            error: `A service with URL slug "${cleanSlug}" already exists. Please use a different URL slug.`,
          });
        }

        const rawFee = Number(assistanceFeeNpr);
        const safeFee = Number.isFinite(rawFee) ? Math.max(0, Math.round(rawFee)) : 0;

        const [created] = await db
          .insert(services)
          .values({
            slug: cleanSlug,
            categoryId: catId,
            titleEn: cleanTitleEn,
            titleNe: cleanTitleNe,
            summaryEn: String(summaryEn || cleanTitleEn).trim() || cleanTitleEn,
            summaryNe: String(summaryNe || cleanTitleNe).trim() || cleanTitleNe,
            descriptionEn: String(descriptionEn || summaryEn || cleanTitleEn).trim() || cleanTitleEn,
            descriptionNe: String(descriptionNe || summaryNe || cleanTitleNe).trim() || cleanTitleNe,
            authorityEn: String(authorityEn || 'Pending verification').trim() || 'Pending verification',
            authorityNe: String(authorityNe || 'प्रमाणीकरण बाँकी').trim() || 'प्रमाणीकरण बाँकी',
            eligibilityEn: String(eligibilityEn || 'Pending verification').trim() || 'Pending verification',
            eligibilityNe: String(eligibilityNe || 'प्रमाणीकरण बाँकी').trim() || 'प्रमाणीकरण बाँकी',
            stepsJson: stepsJson ? sanitizeStepsJson(stepsJson) : '[]',
            faqJson: typeof faqJson === 'string' ? faqJson : JSON.stringify(Array.isArray(faqJson) ? faqJson : []),
            officialUrl: sanitizeSafeUrl(officialUrl),
            imageUrl: sanitizeSafeUrl(imageUrl),
            youtubeUrl: sanitizeSafeUrl(youtubeUrl),
            contactInfo: String(contactInfo || '').trim(),
            govFeeEn: String(govFeeEn || 'Pending verification').trim() || 'Pending verification',
            govFeeNe: String(govFeeNe || 'प्रमाणीकरण बाँकी').trim() || 'प्रमाणीकरण बाँकी',
            assistanceFeeNpr: safeFee,
            processingTimeEn: String(processingTimeEn || 'Pending verification').trim() || 'Pending verification',
            processingTimeNe: String(processingTimeNe || 'प्रमाणीकरण बाँकी').trim() || 'प्रमाणीकरण बाँकी',
            verificationStatus: verificationStatus === 'verified' ? 'verified' : 'pending_verification',
            isPopular: Boolean(isPopular),
            lastVerifiedDate: new Date().toISOString().slice(0, 10),
          })
          .returning();

        await db.insert(verificationRecords).values({
          entityType: 'service',
          entityId: created.id,
          status: created.verificationStatus,
          verifiedByUid: req.profile!.uid,
          sourceUrl: created.officialUrl,
          notes: 'Created in admin console',
        });

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'create_service',
          'service',
          created.slug,
          created.titleEn
        );

        res.status(201).json({ service: created });
      } catch (error: unknown) {
        console.error('Create service failed:', error);
        const pgErr = error as { code?: string; message?: string };
        if (pgErr?.code === '23505') {
          return res.status(409).json({
            error: 'A service with this URL slug already exists. Please use a unique URL slug.',
          });
        }
        if (pgErr?.code === '23503') {
          return res.status(400).json({ error: 'Selected service category does not exist.' });
        }
        res.status(500).json({ error: 'Unable to create service.' });
      }
    }
  );

  app.post(
    '/api/admin/offices',
    requireAuth,
    requirePermission('manageOffices'),
    async (req: AuthRequest, res) => {
      try {
        const {
          slug,
          nameEn,
          nameNe,
          officeType,
          provinceId,
          districtId,
          addressEn,
          addressNe,
          phone,
          email,
          website,
          verificationStatus,
        } = req.body;

        if (!slug || !nameEn || !nameNe || !addressEn) {
          return res.status(400).json({ error: 'Slug, bilingual names, and address are required.' });
        }

        const [created] = await db
          .insert(offices)
          .values({
            slug: String(slug).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
            nameEn: String(nameEn),
            nameNe: String(nameNe),
            officeType: String(officeType || 'Local Office'),
            provinceId: provinceId ? Number(provinceId) : null,
            districtId: districtId ? Number(districtId) : null,
            addressEn: String(addressEn),
            addressNe: String(addressNe || addressEn),
            phone: String(phone || 'Pending verification'),
            email: String(email || 'Pending verification'),
            website: sanitizeSafeUrl(website),
            verificationStatus: verificationStatus === 'verified' ? 'verified' : 'pending_verification',
            isSample: verificationStatus === 'sample_record',
          })
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'create_office',
          'office',
          created.slug,
          created.nameEn
        );
        res.status(201).json({ office: created });
      } catch (error) {
        console.error('Create office failed:', error);
        res.status(500).json({ error: 'Unable to create office.' });
      }
    }
  );

  app.post(
    '/api/admin/news',
    requireAuth,
    requirePermission('manageContent'),
    async (req: AuthRequest, res) => {
      try {
        const {
          slug,
          titleEn,
          titleNe,
          summaryEn,
          summaryNe,
          bodyEn,
          bodyNe,
          category,
          sourceName,
          sourceUrl,
          imageUrl,
          videoUrl,
          publishedDate,
          nepaliDate,
          verificationStatus,
          isHighlight,
        } = req.body;

        if (!slug || !titleEn || !titleNe || !sourceName) {
          return res.status(400).json({ error: 'Slug, bilingual titles, and source name are required.' });
        }

        const [created] = await db
          .insert(news)
          .values({
            slug: String(slug).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
            titleEn: String(titleEn),
            titleNe: String(titleNe),
            summaryEn: String(summaryEn || titleEn),
            summaryNe: String(summaryNe || titleNe),
            bodyEn: String(bodyEn || summaryEn || titleEn),
            bodyNe: String(bodyNe || summaryNe || titleNe),
            category: String(category || 'Official Notice'),
            sourceName: String(sourceName),
            sourceUrl: sanitizeSafeUrl(sourceUrl),
            imageUrl: sanitizeSafeUrl(imageUrl),
            videoUrl: sanitizeSafeUrl(videoUrl),
            publishedDate: String(publishedDate || new Date().toISOString().slice(0, 10)),
            nepaliDate: String(nepaliDate || ''),
            verificationStatus: verificationStatus === 'verified' ? 'verified' : 'pending_verification',
            isHighlight: Boolean(isHighlight),
          })
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'publish_news',
          'news',
          created.slug,
          created.titleEn
        );
        res.status(201).json({ news: created });
      } catch (error) {
        console.error('Create news failed:', error);
        res.status(500).json({ error: 'Unable to publish notice.' });
      }
    }
  );

  // Admin AI Assistant: Fetch & prepare Facebook Page (@SarlahiMalangwa) post as bilingual News/Notice draft
  app.post(
    '/api/admin/facebook-bot/refresh',
    requireAuth,
    requirePermission('manageContent'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const [settings] = await db.select().from(siteSettings).limit(1);
        if (settings && !settings.facebookBotEnabled && req.body?.force !== true) {
          return res.status(400).json({
            error: 'Facebook AI Bot flag is currently turned OFF. Turn on the Bot Flag first.',
          });
        }

        const defaultProfileUrl =
          settings?.facebookBotPageUrl || 'https://www.facebook.com/SarlahiMalangwa';
        const targetUrl =
          sanitizeSafeUrl(req.body?.pageUrl) ||
          sanitizeSafeUrl(defaultProfileUrl) ||
          'https://www.facebook.com/SarlahiMalangwa';
        const pastedPostText =
          typeof req.body?.pastedPostText === 'string' ? req.body.pastedPostText.trim() : '';
        const pastedImageUrl = sanitizeSafeUrl(req.body?.postImageUrl);

        let extractedTitle = '';
        let extractedDesc = '';
        let extractedImage = '';
        let fetchWarning = '';

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);
          const response = await fetch(targetUrl, {
            signal: controller.signal,
            headers: {
              'User-Agent':
                'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
              Accept: 'text/html,application/xhtml+xml',
              'Accept-Language': 'ne-NP,ne;q=0.9,en-US;q=0.8,en;q=0.7',
            },
          });
          clearTimeout(timeoutId);

          if (response.ok) {
            const html = await response.text();
            const decodeEntities = (raw: string) =>
              raw
                .replace(/&amp;/g, '&')
                .replace(/&quot;/g, '"')
                .replace(/&#039;/g, "'")
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&#x([0-9a-f]+);/gi, (_m, hex) =>
                  String.fromCodePoint(parseInt(hex, 16))
                )
                .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
                .trim();

            const extractMeta = (prop: string) => {
              const regex1 = new RegExp(
                `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
                'i'
              );
              const regex2 = new RegExp(
                `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`,
                'i'
              );
              const m = html.match(regex1) || html.match(regex2);
              return m?.[1] ? decodeEntities(m[1]) : '';
            };

            const ogTitle = extractMeta('og:title');
            const ogDesc = extractMeta('og:description') || extractMeta('description');
            const ogImg = extractMeta('og:image');

            const isLoginGate = (txt: string) =>
              !txt ||
              /log\s*into\s*facebook|log\s*in\s*or\s*sign\s*up|you\s*must\s*log\s*in/i.test(txt);

            if (!isLoginGate(ogTitle)) extractedTitle = ogTitle;
            if (!isLoginGate(ogDesc)) extractedDesc = ogDesc;
            if (ogImg && !/facebook\.com\/images\/fb_icon/i.test(ogImg)) {
              extractedImage = sanitizeSafeUrl(ogImg);
            }
          } else {
            fetchWarning = `Facebook returned HTTP ${response.status} for automated public fetch.`;
          }
        } catch (fetchErr: unknown) {
          fetchWarning =
            fetchErr instanceof Error
              ? fetchErr.message
              : 'Unable to fetch Facebook public HTML directly.';
        }

        const combinedSourceText = [
          extractedTitle ? `Page/Post Heading: ${extractedTitle}` : '',
          extractedDesc ? `Public Post Summary: ${extractedDesc}` : '',
          pastedPostText ? `Admin Provided Facebook Post Content:\n${pastedPostText}` : '',
        ]
          .filter(Boolean)
          .join('\n\n')
          .trim();

        if (!combinedSourceText) {
          return res.status(422).json({
            requiresManualPaste: true,
            error:
              fetchWarning ||
              'Facebook blocked direct unauthenticated post reading. Copy & paste the post text or public post link into the Facebook AI Assistant box and click Refresh again.',
            targetUrl,
          });
        }

        const ai = getGeminiClient();
        const prompt = `You are the official bilingual (English + Nepali) news & citizen notice editor for NagrikSewa.com (Sarlahi / Malangwa & Nationwide Nepal Civic Portal).
Convert the following Facebook post/profile content from ${targetUrl} into an accurate, clean, ready-to-publish News & Official Notice entry AND a short top notice marquee ticker line.
Keep all facts, dates, locations, phone numbers, and meanings strictly faithful to the source text without inventing numbers or claims.

SOURCE CONTENT:
${combinedSourceText}`;

        const aiRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                slugSuggestion: { type: Type.STRING },
                category: { type: Type.STRING },
                titleEn: { type: Type.STRING },
                titleNe: { type: Type.STRING },
                summaryEn: { type: Type.STRING },
                summaryNe: { type: Type.STRING },
                bodyEn: { type: Type.STRING },
                bodyNe: { type: Type.STRING },
                marqueeTextEn: { type: Type.STRING },
                marqueeTextNe: { type: Type.STRING },
              },
              required: [
                'slugSuggestion',
                'category',
                'titleEn',
                'titleNe',
                'summaryEn',
                'summaryNe',
                'bodyEn',
                'bodyNe',
                'marqueeTextEn',
                'marqueeTextNe',
              ],
            },
          },
        });

        const parsed = JSON.parse(aiRes.text || '{}') as Record<string, string>;
        const syncedAt = new Date().toISOString();

        if (settings) {
          await db
            .update(siteSettings)
            .set({ facebookBotLastSyncedAt: syncedAt, updatedAt: new Date() })
            .where(eq(siteSettings.id, settings.id));
        }

        const cleanSlug =
          String(parsed.slugSuggestion || 'sarlahi-malangwa-update')
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 48) +
          '-' +
          new Date().toISOString().slice(5, 10).replace(/-/g, '');

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'facebook_bot_refresh',
          'news',
          cleanSlug,
          `Prepared Facebook post draft from ${targetUrl}`
        );

        res.json({
          syncedAt,
          targetUrl,
          extractedSourceInfo: {
            hadPublicMeta: Boolean(extractedTitle || extractedDesc),
            usedManualText: Boolean(pastedPostText),
            fetchWarning,
          },
          draft: {
            slug: cleanSlug,
            category: parsed.category || 'Local & Civic Notice',
            sourceName: 'Sarlahi Malangwa Official Update (Facebook)',
            sourceUrl: targetUrl,
            imageUrl: pastedImageUrl || extractedImage || '',
            videoUrl: '',
            titleEn: parsed.titleEn || '',
            titleNe: parsed.titleNe || '',
            summaryEn: parsed.summaryEn || '',
            summaryNe: parsed.summaryNe || '',
            bodyEn: parsed.bodyEn || '',
            bodyNe: parsed.bodyNe || '',
            marqueeTextEn: parsed.marqueeTextEn || parsed.titleEn || '',
            marqueeTextNe: parsed.marqueeTextNe || parsed.titleNe || '',
            publishedDate: new Date().toISOString().slice(0, 10),
            nepaliDate: '',
            verificationStatus: 'verified',
            isHighlight: true,
          },
        });
      } catch (error: unknown) {
        console.error('Facebook AI Bot refresh failed:', error);
        const msg =
          error instanceof Error ? error.message : 'Unable to prepare Facebook post with AI.';
        res.status(500).json({ error: msg });
      }
    }
  );


  app.patch(
    '/api/admin/services/:id',
    requireAuth,
    requirePermission('manageServices'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid service ID.' });
        }
        const {
          categoryId,
          titleEn,
          titleNe,
          summaryEn,
          summaryNe,
          descriptionEn,
          descriptionNe,
          authorityEn,
          authorityNe,
          eligibilityEn,
          eligibilityNe,
          officialUrl,
          imageUrl,
          youtubeUrl,
          stepsJson,
          faqJson,
          contactInfo,
          govFeeEn,
          govFeeNe,
          assistanceFeeNpr,
          processingTimeEn,
          processingTimeNe,
          verificationStatus,
          isPopular,
          isFeatured,
        } = req.body;

        const updates: Record<string, unknown> = {
          lastVerifiedDate: new Date().toISOString().slice(0, 10),
        };
        if (categoryId !== undefined && Number(categoryId) > 0) updates.categoryId = Number(categoryId);
        if (typeof titleEn === 'string' && titleEn.trim()) updates.titleEn = titleEn.trim();
        if (typeof titleNe === 'string' && titleNe.trim()) updates.titleNe = titleNe.trim();
        if (typeof summaryEn === 'string') updates.summaryEn = summaryEn;
        if (typeof summaryNe === 'string') updates.summaryNe = summaryNe;
        if (typeof descriptionEn === 'string') updates.descriptionEn = descriptionEn;
        if (typeof descriptionNe === 'string') updates.descriptionNe = descriptionNe;
        if (typeof authorityEn === 'string') updates.authorityEn = authorityEn;
        if (typeof authorityNe === 'string') updates.authorityNe = authorityNe;
        if (typeof eligibilityEn === 'string') updates.eligibilityEn = eligibilityEn;
        if (typeof eligibilityNe === 'string') updates.eligibilityNe = eligibilityNe;
        if (officialUrl !== undefined) updates.officialUrl = sanitizeSafeUrl(officialUrl);
        if (imageUrl !== undefined) updates.imageUrl = sanitizeSafeUrl(imageUrl);
        if (youtubeUrl !== undefined) updates.youtubeUrl = sanitizeSafeUrl(youtubeUrl);
        if (stepsJson !== undefined) updates.stepsJson = sanitizeStepsJson(stepsJson);
        if (faqJson !== undefined) {
          updates.faqJson = typeof faqJson === 'string' ? faqJson : JSON.stringify(faqJson);
        }
        if (typeof contactInfo === 'string') updates.contactInfo = contactInfo;
        if (typeof govFeeEn === 'string') updates.govFeeEn = govFeeEn;
        if (typeof govFeeNe === 'string') updates.govFeeNe = govFeeNe;
        if (assistanceFeeNpr !== undefined && !Number.isNaN(Number(assistanceFeeNpr))) {
          updates.assistanceFeeNpr = Math.max(0, Math.round(Number(assistanceFeeNpr)));
        }
        if (typeof processingTimeEn === 'string') updates.processingTimeEn = processingTimeEn;
        if (typeof processingTimeNe === 'string') updates.processingTimeNe = processingTimeNe;
        if (verificationStatus === 'verified' || verificationStatus === 'pending_verification') {
          updates.verificationStatus = verificationStatus;
        }
        if (typeof isPopular === 'boolean') updates.isPopular = isPopular;
        if (typeof isFeatured === 'boolean') updates.isFeatured = isFeatured;

        const [updated] = await db
          .update(services)
          .set(updates)
          .where(eq(services.id, id))
          .returning();

        if (!updated) {
          return res.status(404).json({ error: 'Service not found.' });
        }

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_service',
          'service',
          updated.slug,
          `Fee NPR ${updated.assistanceFeeNpr} · ${updated.titleEn}`
        );

        res.json({ service: updated });
      } catch (error) {
        console.error('Update service failed:', error);
        res.status(500).json({ error: 'Unable to update service.' });
      }
    }
  );

  app.delete(
    '/api/admin/services/:id',
    requireAuth,
    requirePermission('manageServices'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid service ID.' });
        }

        const [existing] = await db.select().from(services).where(eq(services.id, id));
        if (!existing) {
          return res.status(404).json({ error: 'Service not found.' });
        }

        await db
          .update(serviceRequests)
          .set({ serviceId: null })
          .where(eq(serviceRequests.serviceId, id));
        await db.delete(serviceRequirements).where(eq(serviceRequirements.serviceId, id));
        await db.delete(serviceSources).where(eq(serviceSources.serviceId, id));
        await db.delete(services).where(eq(services.id, id));

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'delete_service',
          'service',
          existing.slug,
          existing.titleEn
        );

        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Delete service failed:', error);
        res.status(500).json({ error: 'Unable to delete service.' });
      }
    }
  );

  app.patch(
    '/api/admin/offices/:id',
    requireAuth,
    requirePermission('manageOffices'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid office ID.' });
        }
        const {
          nameEn,
          nameNe,
          officeType,
          provinceId,
          addressEn,
          addressNe,
          phone,
          email,
          website,
          verificationStatus,
        } = req.body;

        const updates: Record<string, unknown> = {
          lastVerifiedAt: new Date().toISOString().slice(0, 10),
        };
        if (typeof nameEn === 'string' && nameEn.trim()) updates.nameEn = nameEn.trim();
        if (typeof nameNe === 'string' && nameNe.trim()) updates.nameNe = nameNe.trim();
        if (typeof officeType === 'string') updates.officeType = officeType;
        if (provinceId !== undefined) updates.provinceId = provinceId ? Number(provinceId) : null;
        if (typeof addressEn === 'string' && addressEn.trim()) updates.addressEn = addressEn.trim();
        if (typeof addressNe === 'string' && addressNe.trim()) updates.addressNe = addressNe.trim();
        if (typeof phone === 'string') updates.phone = phone;
        if (typeof email === 'string') updates.email = email;
        if (website !== undefined) updates.website = sanitizeSafeUrl(website);
        if (verificationStatus === 'verified' || verificationStatus === 'pending_verification') {
          updates.verificationStatus = verificationStatus;
        }

        const [updated] = await db.update(offices).set(updates).where(eq(offices.id, id)).returning();
        if (!updated) return res.status(404).json({ error: 'Office not found.' });

        await logAudit(req.profile!.uid, req.profile!.email, 'update_office', 'office', updated.slug, updated.nameEn);
        res.json({ office: updated });
      } catch (error) {
        console.error('Update office failed:', error);
        res.status(500).json({ error: 'Unable to update office.' });
      }
    }
  );

  app.delete(
    '/api/admin/offices/:id',
    requireAuth,
    requirePermission('manageOffices'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid office ID.' });
        }
        const [existing] = await db.select().from(offices).where(eq(offices.id, id));
        if (!existing) return res.status(404).json({ error: 'Office not found.' });

        await db.delete(officeContacts).where(eq(officeContacts.officeId, id));
        await db.delete(offices).where(eq(offices.id, id));
        await logAudit(req.profile!.uid, req.profile!.email, 'delete_office', 'office', existing.slug, existing.nameEn);
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Delete office failed:', error);
        res.status(500).json({ error: 'Unable to delete office.' });
      }
    }
  );

  app.patch(
    '/api/admin/news/:id',
    requireAuth,
    requirePermission('manageContent'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const b = req.body || {};
        const updates: Record<string, unknown> = {};
        if (typeof b.titleEn === 'string' && b.titleEn.trim()) updates.titleEn = b.titleEn.trim();
        if (typeof b.titleNe === 'string' && b.titleNe.trim()) updates.titleNe = b.titleNe.trim();
        if (typeof b.summaryEn === 'string') updates.summaryEn = b.summaryEn;
        if (typeof b.summaryNe === 'string') updates.summaryNe = b.summaryNe;
        if (typeof b.bodyEn === 'string') updates.bodyEn = b.bodyEn;
        if (typeof b.bodyNe === 'string') updates.bodyNe = b.bodyNe;
        if (typeof b.category === 'string' && b.category.trim()) updates.category = b.category.trim();
        if (typeof b.sourceName === 'string') updates.sourceName = b.sourceName;
        if (b.sourceUrl !== undefined) updates.sourceUrl = sanitizeSafeUrl(b.sourceUrl);
        if (b.imageUrl !== undefined) updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
        if (b.videoUrl !== undefined) updates.videoUrl = sanitizeSafeUrl(b.videoUrl);
        if (typeof b.publishedDate === 'string' && b.publishedDate.trim()) updates.publishedDate = b.publishedDate.trim();
        if (typeof b.nepaliDate === 'string') updates.nepaliDate = b.nepaliDate;
        if (b.verificationStatus === 'verified' || b.verificationStatus === 'pending_verification') {
          updates.verificationStatus = b.verificationStatus;
        }
        if (typeof b.isHighlight === 'boolean') {
          updates.isHighlight = b.isHighlight;
        }
        const [updated] = await db.update(news).set(updates).where(eq(news.id, id)).returning();
        if (!updated) return res.status(404).json({ error: 'Notice not found.' });
        res.json({ news: updated });
      } catch (error) {
        console.error('Update news failed:', error);
        res.status(500).json({ error: 'Unable to update notice.' });
      }
    }
  );

  app.delete(
    '/api/admin/news/:id',
    requireAuth,
    requirePermission('manageContent'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid notice ID.' });
        }
        const [existing] = await db.select().from(news).where(eq(news.id, id));
        if (!existing) return res.status(404).json({ error: 'Notice not found.' });

        await db.delete(news).where(eq(news.id, id));
        await logAudit(req.profile!.uid, req.profile!.email, 'delete_news', 'news', existing.slug, existing.titleEn);
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Delete news failed:', error);
        res.status(500).json({ error: 'Unable to delete notice.' });
      }
    }
  );


  app.post(
    '/api/admin/institutions',
    requireAuth,
    requirePermission('manageContent'),
    async (req: AuthRequest, res) => {
      try {
        const b = req.body || {};
        if (!b.slug || !b.nameEn || !b.sector || !b.addressEn) {
          return res.status(400).json({ error: 'Slug, name, sector, and address are required.' });
        }
        const [created] = await db
          .insert(institutions)
          .values({
            slug: String(b.slug).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
            nameEn: String(b.nameEn),
            nameNe: String(b.nameNe || b.nameEn),
            sector: String(b.sector),
            descriptionEn: String(b.descriptionEn || b.nameEn),
            descriptionNe: String(b.descriptionNe || b.nameNe || b.nameEn),
            addressEn: String(b.addressEn),
            addressNe: String(b.addressNe || b.addressEn),
            website: sanitizeSafeUrl(b.website),
            contactPhone: String(b.contactPhone || ''),
            contactEmail: String(b.contactEmail || ''),
            availableServicesEn: String(b.availableServicesEn || ''),
            availableServicesNe: String(b.availableServicesNe || ''),
            applicationUrl: sanitizeSafeUrl(b.applicationUrl),
            openingHours: String(b.openingHours || 'Pending verification'),
            verificationStatus: b.verificationStatus === 'verified' ? 'verified' : 'pending_verification',
          })
          .returning();
        await logAudit(req.profile!.uid, req.profile!.email, 'create_institution', 'institution', created.slug, created.nameEn);
        res.status(201).json({ institution: created });
      } catch (error) {
        console.error('Create institution failed:', error);
        res.status(500).json({ error: 'Unable to add institution.' });
      }
    }
  );

  app.patch(
    '/api/admin/institutions/:id',
    requireAuth,
    requirePermission('manageContent'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const b = req.body || {};
        const updates: Record<string, unknown> = {};
        if (typeof b.nameEn === 'string' && b.nameEn.trim()) updates.nameEn = b.nameEn.trim();
        if (typeof b.nameNe === 'string' && b.nameNe.trim()) updates.nameNe = b.nameNe.trim();
        if (typeof b.sector === 'string') updates.sector = b.sector;
        if (typeof b.addressEn === 'string') updates.addressEn = b.addressEn;
        if (typeof b.contactPhone === 'string') updates.contactPhone = b.contactPhone;
        if (typeof b.contactEmail === 'string') updates.contactEmail = b.contactEmail;
        if (b.website !== undefined) updates.website = sanitizeSafeUrl(b.website);
        if (b.applicationUrl !== undefined) updates.applicationUrl = sanitizeSafeUrl(b.applicationUrl);
        if (typeof b.availableServicesEn === 'string') updates.availableServicesEn = b.availableServicesEn;
        const [updated] = await db.update(institutions).set(updates).where(eq(institutions.id, id)).returning();
        if (!updated) return res.status(404).json({ error: 'Institution not found.' });
        res.json({ institution: updated });
      } catch (error) {
        console.error('Update institution failed:', error);
        res.status(500).json({ error: 'Unable to update institution.' });
      }
    }
  );

  app.delete(
    '/api/admin/institutions/:id',
    requireAuth,
    requirePermission('manageContent'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const [existing] = await db.select().from(institutions).where(eq(institutions.id, id));
        if (!existing) return res.status(404).json({ error: 'Institution not found.' });
        await db.delete(institutions).where(eq(institutions.id, id));
        await logAudit(req.profile!.uid, req.profile!.email, 'delete_institution', 'institution', existing.slug, existing.nameEn);
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Delete institution failed:', error);
        res.status(500).json({ error: 'Unable to remove institution.' });
      }
    }
  );


  app.patch(
    '/api/admin/tickets/:id',
    requireAuth,
    requirePermission('manageRequests'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const { status, adminReply } = req.body;
        const [updated] = await db
          .update(supportTickets)
          .set({
            ...(status ? { status: String(status) } : {}),
            ...(typeof adminReply === 'string' ? { adminReply: adminReply.slice(0, 2000) } : {}),
          })
          .where(eq(supportTickets.id, id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Ticket not found.' });
        res.json({ ticket: updated });
      } catch (error) {
        console.error('Ticket update failed:', error);
        res.status(500).json({ error: 'Unable to update ticket.' });
      }
    }
  );

  // Admin Community & Mentor Post Moderation
  app.get(
    '/api/admin/community/posts',
    requireAuth,
    requirePermission('manageCommunity'),
    async (_req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const [postsRows, commentsRows, allProfiles, allBatches] = await Promise.all([
          db.select().from(communityPosts).orderBy(desc(communityPosts.isPinned), desc(communityPosts.createdAt)),
          db.select().from(postComments).orderBy(asc(postComments.createdAt)),
          db.select().from(profiles),
          db.select({ id: batchGroups.id, name: batchGroups.name }).from(batchGroups),
        ]);
        const pMap = new Map(allProfiles.map((p) => [p.uid, p]));
        const bMap = new Map(allBatches.map((bg) => [bg.id, bg.name]));
        const enriched = postsRows.map((p) => {
          const author = pMap.get(p.authorUid);
          const comments = commentsRows
            .filter((c) => c.postId === p.id)
            .map((c) => ({
              ...c,
              authorName: pMap.get(c.authorUid)?.fullName || 'Member',
            }));
          return {
            ...p,
            batchGroupName: p.batchGroupId ? bMap.get(p.batchGroupId) || '' : '',
            authorName: author?.fullName || 'NagrikSewa User',
            authorEmail: author?.email || '',
            comments,
          };
        });
        res.json({ posts: enriched });
      } catch (error) {
        console.error('Admin community fetch failed:', error);
        res.status(500).json({ error: 'Unable to load community posts.' });
      }
    }
  );

  app.post(
    '/api/admin/community/posts',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const b = req.body || {};
        const postType = String(b.postType || 'update').slice(0, 30);
        const title = String(b.title || '').trim().slice(0, 200);
        const content = String(b.content || '').trim().slice(0, 4000);
        const topic = String(b.topic || 'General').trim().slice(0, 80) || 'General';
        const imageUrl = sanitizeSafeUrl(b.imageUrl);
        const videoUrl = sanitizeSafeUrl(b.videoUrl);
        const isPinned = Boolean(b.isPinned);
        const publishAs = b.publishAs === 'self' ? 'self' : 'official';
        const batchGroupIdRaw = b.batchGroupId ? Number(b.batchGroupId) : null;
        const batchGroupId =
          batchGroupIdRaw && Number.isInteger(batchGroupIdRaw) && batchGroupIdRaw > 0 ? batchGroupIdRaw : null;

        if (!content && !imageUrl && !videoUrl) {
          return res.status(400).json({ error: 'Write content or attach a photo, reel, or video.' });
        }

        if (batchGroupId) {
          const [targetBatch] = await db
            .select({ id: batchGroups.id })
            .from(batchGroups)
            .where(eq(batchGroups.id, batchGroupId))
            .limit(1);
          if (!targetBatch) {
            return res.status(404).json({ error: 'Selected batch group was not found.' });
          }
        }

        let targetAuthorUid = req.profile!.uid;
        if (publishAs === 'official') {
          targetAuthorUid = 'partner:nagriksewa-official';
          const officialSeed = STARTER_PARTNERS.find((p) => p.uid === 'partner:nagriksewa-official');
          if (officialSeed) {
            await db.insert(profiles).values(officialSeed).onConflictDoNothing({ target: profiles.uid });
          }
        }

        const [created] = await db
          .insert(communityPosts)
          .values({
            authorUid: targetAuthorUid,
            postType,
            title,
            content: content || title || 'NagrikSewa Official Update',
            topic,
            batchGroupId,
            imageUrl,
            videoUrl,
            isPinned,
            isHidden: false,
          })
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_create_community_post',
          'community_post',
          String(created.id),
          `Author=${targetAuthorUid}, Type=${postType}, Topic=${topic}`
        );

        res.status(201).json({ post: created });
      } catch (error) {
        console.error('Admin create community post failed:', error);
        res.status(500).json({ error: 'Unable to publish official post.' });
      }
    }
  );

  app.patch(
    '/api/admin/community/posts/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid post ID.' });
        const b = req.body || {};
        const updates: Record<string, unknown> = { updatedAt: new Date() };
        if (typeof b.isPinned === 'boolean') updates.isPinned = b.isPinned;
        if (typeof b.isHidden === 'boolean') updates.isHidden = b.isHidden;
        if (typeof b.title === 'string') updates.title = b.title.trim().slice(0, 200);
        if (typeof b.content === 'string' && b.content.trim()) updates.content = b.content.trim().slice(0, 4000);
        if (typeof b.topic === 'string' && b.topic.trim()) updates.topic = b.topic.trim().slice(0, 80);
        if (b.imageUrl !== undefined) updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
        if (b.videoUrl !== undefined) updates.videoUrl = sanitizeSafeUrl(b.videoUrl);

        const [updated] = await db
          .update(communityPosts)
          .set(updates)
          .where(eq(communityPosts.id, id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Post not found.' });

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'moderate_community_post',
          'community_post',
          String(id),
          `Pinned=${updated.isPinned}, Hidden=${updated.isHidden}`
        );
        res.json({ post: updated });
      } catch (error) {
        console.error('Admin community post update failed:', error);
        res.status(500).json({ error: 'Unable to update community post.' });
      }
    }
  );

  app.delete(
    '/api/admin/community/posts/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid post ID.' });
        const [existing] = await db.select().from(communityPosts).where(eq(communityPosts.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Post not found.' });
        await db.delete(communityPosts).where(eq(communityPosts.id, id));
        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_delete_community_post',
          'community_post',
          String(id),
          existing.title || existing.content.slice(0, 60)
        );
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Admin delete community post failed:', error);
        res.status(500).json({ error: 'Unable to delete community post.' });
      }
    }
  );

  app.delete(
    '/api/admin/community/comments/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid reply ID.' });
        await db.delete(postComments).where(eq(postComments.id, id));
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Admin delete comment failed:', error);
        res.status(500).json({ error: 'Unable to delete reply.' });
      }
    }
  );

  // Admin Reported Posts Queue
  app.get(
    '/api/admin/community/reports',
    requireAuth,
    requirePermission('manageCommunity'),
    async (_req: AuthRequest, res) => {
      try {
        await ensureSocialSchema();
        const [reportRows, postsRows, allProfiles] = await Promise.all([
          db.select().from(postReports).orderBy(desc(postReports.createdAt)),
          db.select().from(communityPosts),
          db.select().from(profiles),
        ]);
        const pMap = new Map(allProfiles.map((p) => [p.uid, p]));
        const postMap = new Map(postsRows.map((p) => [p.id, p]));

        const enriched = reportRows.map((r) => {
          const post = postMap.get(r.postId);
          const reporter = pMap.get(r.reporterUid);
          const postAuthor = post ? pMap.get(post.authorUid) : null;
          return {
            ...r,
            reporterName: reporter?.fullName || r.reporterUid,
            reporterEmail: reporter?.email || '',
            postTitle: post?.title || '',
            postContent: post?.content || '',
            postTopic: post?.topic || '',
            postHidden: post?.isHidden ?? false,
            postAuthorName: postAuthor?.fullName || post?.authorUid || '',
          };
        });
        res.json({ reports: enriched });
      } catch (error) {
        console.error('Admin community reports fetch failed:', error);
        res.status(500).json({ error: 'Unable to load reported posts.' });
      }
    }
  );

  app.patch(
    '/api/admin/community/reports/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSocialSchema();
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid report ID.' });
        const [existing] = await db.select().from(postReports).where(eq(postReports.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Report not found.' });

        const action = String(req.body?.action || 'dismiss'); // dismiss | hide_post | delete_post
        const adminNote = String(req.body?.adminNote || '').trim().slice(0, 500);

        if (action === 'hide_post') {
          await db
            .update(communityPosts)
            .set({ isHidden: true, updatedAt: new Date() })
            .where(eq(communityPosts.id, existing.postId));
        } else if (action === 'delete_post') {
          await db.delete(communityPosts).where(eq(communityPosts.id, existing.postId));
        }

        const nextStatus = action === 'dismiss' ? 'dismissed' : 'action_taken';
        const [updated] = await db
          .update(postReports)
          .set({ status: nextStatus, adminNote, updatedAt: new Date() })
          .where(eq(postReports.id, id))
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'moderate_reported_post',
          'post_report',
          String(id),
          `Action=${action}, PostId=${existing.postId}`
        );

        res.json({ report: updated, action });
      } catch (error) {
        console.error('Admin moderate report failed:', error);
        res.status(500).json({ error: 'Unable to update report.' });
      }
    }
  );

  // Admin Direct Messages Moderation & Inbox Oversight
  app.get(
    '/api/admin/messages',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const q = String(req.query.q || '').trim().toLowerCase();
        const filter = String(req.query.hidden || 'all').trim();
        const allRows = await db
          .select()
          .from(directMessages)
          .orderBy(desc(directMessages.createdAt))
          .limit(400);

        const filtered = allRows.filter((m) => {
          if (filter === 'hidden' && !m.isHidden) return false;
          if (filter === 'visible' && m.isHidden) return false;
          if (!q) return true;
          return (
            m.senderName.toLowerCase().includes(q) ||
            m.receiverName.toLowerCase().includes(q) ||
            m.senderUid.toLowerCase().includes(q) ||
            m.receiverUid.toLowerCase().includes(q) ||
            m.body.toLowerCase().includes(q) ||
            m.subject.toLowerCase().includes(q)
          );
        });

        res.json({
          messages: filtered,
          stats: {
            total: allRows.length,
            unread: allRows.filter((m) => !m.isRead && !m.isHidden).length,
            hidden: allRows.filter((m) => m.isHidden).length,
          },
        });
      } catch (error) {
        console.error('Admin fetch messages failed:', error);
        res.status(500).json({ error: 'Unable to load direct messages.' });
      }
    }
  );

  app.patch(
    '/api/admin/messages/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid message ID.' });
        }
        const [existing] = await db
          .select()
          .from(directMessages)
          .where(eq(directMessages.id, id))
          .limit(1);
        if (!existing) return res.status(404).json({ error: 'Message not found.' });

        const updates: Partial<typeof directMessages.$inferInsert> = {
          updatedAt: new Date(),
        };
        if (typeof req.body?.isHidden === 'boolean') updates.isHidden = req.body.isHidden;
        if (typeof req.body?.adminNote === 'string') updates.adminNote = req.body.adminNote.trim().slice(0, 500);

        const [updated] = await db
          .update(directMessages)
          .set(updates)
          .where(eq(directMessages.id, id))
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'moderate_direct_message',
          'direct_message',
          String(id),
          `Hidden=${updated.isHidden}`
        );

        res.json({ message: updated });
      } catch (error) {
        console.error('Admin update message failed:', error);
        res.status(500).json({ error: 'Unable to update message.' });
      }
    }
  );

  app.delete(
    '/api/admin/messages/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid message ID.' });
        }
        const [deleted] = await db
          .delete(directMessages)
          .where(eq(directMessages.id, id))
          .returning();
        if (!deleted) return res.status(404).json({ error: 'Message not found.' });

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'delete_direct_message',
          'direct_message',
          String(id),
          `Deleted message from ${deleted.senderName}`
        );

        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Admin delete message failed:', error);
        res.status(500).json({ error: 'Unable to delete message.' });
      }
    }
  );

  // Admin Our Partner CRUD & Progress Management
  app.get(
    '/api/admin/partners',
    requireAuth,
    requirePermission('manageCommunity'),
    async (_req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const [allUsers, allFollows, allPosts, allComments] = await Promise.all([
          db.select().from(profiles).orderBy(desc(profiles.isPartnerFeatured), desc(profiles.workDoneCount), desc(profiles.createdAt)),
          db.select().from(userFollows),
          db.select({ authorUid: communityPosts.authorUid }).from(communityPosts),
          db.select({ authorUid: postComments.authorUid }).from(postComments),
        ]);

        const followerCounts = new Map<string, number>();
        for (const f of allFollows) {
          followerCounts.set(f.followingUid, (followerCounts.get(f.followingUid) || 0) + 1);
        }
        const postCounts = new Map<string, number>();
        for (const p of allPosts) {
          postCounts.set(p.authorUid, (postCounts.get(p.authorUid) || 0) + 1);
        }
        const replyCounts = new Map<string, number>();
        for (const c of allComments) {
          replyCounts.set(c.authorUid, (replyCounts.get(c.authorUid) || 0) + 1);
        }

        const partners = allUsers
          .filter((u) => !u.uid.startsWith('pending:'))
          .map((u) => ({
            ...sanitizeProfile(u),
            followersCount: followerCounts.get(u.uid) || 0,
            postsCount: postCounts.get(u.uid) || 0,
            repliesCount: replyCounts.get(u.uid) || 0,
          }));

        res.json({ partners });
      } catch (error) {
        console.error('Admin partner fetch failed:', error);
        res.status(500).json({ error: 'Unable to load partners.' });
      }
    }
  );

  app.post(
    '/api/admin/partners',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const b = req.body || {};
        const fullName = String(b.fullName || '').trim().slice(0, 120);
        if (!fullName) {
          return res.status(400).json({ error: 'Partner full name is required.' });
        }

        const uid = `partner:${crypto.randomBytes(6).toString('hex')}`;
        const email =
          String(b.email || '').trim().slice(0, 160) ||
          `${uid.replace(':', '.')}@nagriksewa.com`;
        const clientsFound = Math.max(0, Math.min(1_000_000, Math.floor(Number(b.clientsFound) || 0)));
        const commissionFeeNpr = Math.max(0, Math.min(100_000_000, Math.floor(Number(b.commissionFeeNpr) || 0)));
        const workDoneCount = Math.max(0, Math.min(1_000_000, Math.floor(Number(b.workDoneCount) || 0)));

        const [created] = await db
          .insert(profiles)
          .values({
            uid,
            email,
            fullName,
            phone: String(b.phone || '').trim().slice(0, 40),
            address: String(b.address || '').trim().slice(0, 240),
            officeName: String(b.officeName || '').trim().slice(0, 160),
            officeAddress: String(b.officeAddress || '').trim().slice(0, 240),
            partnerPosition: String(b.partnerPosition || '').trim().slice(0, 140),
            headline: String(b.headline || '').trim().slice(0, 180),
            bio: String(b.bio || '').trim().slice(0, 1000),
            expertise: String(b.expertise || '').trim().slice(0, 300),
            avatarUrl: sanitizeSafeUrl(b.avatarUrl || ''),
            clientsFound,
            commissionFeeNpr,
            workDoneCount,
            isPartnerFeatured: Boolean(b.isPartnerFeatured),
            isMentor: b.isMentor === undefined ? true : Boolean(b.isMentor),
            isActive: b.isActive === undefined ? true : Boolean(b.isActive),
            occupationType: 'businessman',
            occupationDetailsJson: JSON.stringify({
              position: String(b.partnerPosition || '').trim().slice(0, 140),
              officeName: String(b.officeName || '').trim().slice(0, 160),
              officeAddress: String(b.officeAddress || '').trim().slice(0, 240),
            }),
            role: 'customer',
          })
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_create_partner',
          'profile',
          String(created.id),
          `${created.fullName} (${created.officeName || 'No Office'})`
        );

        res.status(201).json({ partner: sanitizeProfile(created) });
      } catch (error) {
        console.error('Admin create partner failed:', error);
        res.status(500).json({ error: 'Unable to create partner profile.' });
      }
    }
  );

  app.patch(
    '/api/admin/partners/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid partner ID.' });
        }
        const [existing] = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
        if (!existing) {
          return res.status(404).json({ error: 'Partner profile not found.' });
        }

        const b = req.body || {};
        const updates: Record<string, unknown> = { updatedAt: new Date() };

        if (typeof b.fullName === 'string' && b.fullName.trim()) {
          updates.fullName = b.fullName.trim().slice(0, 120);
        }
        if (typeof b.email === 'string' && b.email.trim()) {
          updates.email = b.email.trim().slice(0, 160);
        }
        if (typeof b.phone === 'string') updates.phone = b.phone.trim().slice(0, 40);
        if (typeof b.address === 'string') updates.address = b.address.trim().slice(0, 240);
        if (typeof b.officeName === 'string') updates.officeName = b.officeName.trim().slice(0, 160);
        if (typeof b.officeAddress === 'string') updates.officeAddress = b.officeAddress.trim().slice(0, 240);
        if (typeof b.partnerPosition === 'string') updates.partnerPosition = b.partnerPosition.trim().slice(0, 140);
        if (typeof b.headline === 'string') updates.headline = b.headline.trim().slice(0, 180);
        if (typeof b.bio === 'string') updates.bio = b.bio.trim().slice(0, 1000);
        if (typeof b.expertise === 'string') updates.expertise = b.expertise.trim().slice(0, 300);
        if (b.avatarUrl !== undefined) updates.avatarUrl = sanitizeSafeUrl(b.avatarUrl);
        if (typeof b.isMentor === 'boolean') updates.isMentor = b.isMentor;
        if (typeof b.isActive === 'boolean') updates.isActive = b.isActive;
        if (typeof b.isPartnerFeatured === 'boolean') updates.isPartnerFeatured = b.isPartnerFeatured;

        if (b.clientsFound !== undefined) {
          updates.clientsFound = Math.max(0, Math.min(1_000_000, Math.floor(Number(b.clientsFound) || 0)));
        }
        if (b.commissionFeeNpr !== undefined) {
          updates.commissionFeeNpr = Math.max(0, Math.min(100_000_000, Math.floor(Number(b.commissionFeeNpr) || 0)));
        }
        if (b.workDoneCount !== undefined) {
          updates.workDoneCount = Math.max(0, Math.min(1_000_000, Math.floor(Number(b.workDoneCount) || 0)));
        }

        const [updated] = await db
          .update(profiles)
          .set(updates)
          .where(eq(profiles.id, id))
          .returning();

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_update_partner',
          'profile',
          String(id),
          `${updated.fullName} · Clients=${updated.clientsFound}, Work=${updated.workDoneCount}, Commission=NPR ${updated.commissionFeeNpr}, Featured=${updated.isPartnerFeatured}`
        );

        res.json({ partner: sanitizeProfile(updated) });
      } catch (error) {
        console.error('Admin update partner failed:', error);
        res.status(500).json({ error: 'Unable to update partner profile.' });
      }
    }
  );

  app.delete(
    '/api/admin/partners/:id/progress',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid partner ID.' });
        }
        const [updated] = await db
          .update(profiles)
          .set({
            clientsFound: 0,
            commissionFeeNpr: 0,
            workDoneCount: 0,
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Partner not found.' });

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_reset_partner_progress',
          'profile',
          String(id),
          `Cleared progress metrics for ${updated.fullName}`
        );
        res.json({ partner: sanitizeProfile(updated) });
      } catch (error) {
        console.error('Admin reset partner progress failed:', error);
        res.status(500).json({ error: 'Unable to reset partner progress.' });
      }
    }
  );

  app.delete(
    '/api/admin/partners/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'Invalid partner ID.' });
        }
        const [existing] = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
        if (!existing) {
          return res.status(404).json({ error: 'Partner not found.' });
        }
        if (existing.uid === req.profile!.uid) {
          return res.status(400).json({ error: 'You cannot delete your own admin account.' });
        }

        const isDedicatedPartnerProfile =
          existing.uid.startsWith('partner:') || existing.uid.startsWith('mentor:');

        // Lifetime user record retention: never hard-delete rows from profiles; archive instead
        await db
          .update(profiles)
          .set({
            isMentor: false,
            isPartnerFeatured: false,
            ...(isDedicatedPartnerProfile ? { isActive: false } : {}),
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, id));

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_archive_partner',
          'profile',
          String(id),
          `Archived partner listing for ${existing.fullName} while retaining lifetime user record`
        );
        res.json({ deleted: true, archived: true, id, hardDeleted: false });
      } catch (error) {
        console.error('Admin delete partner failed:', error);
        res.status(500).json({ error: 'Unable to remove partner.' });
      }
    }
  );

  // Admin Batch Groups & Societies CRUD
  app.get(
    '/api/admin/batch-groups',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const q = String(req.query.q || '');
        const [groups, allUsers] = await Promise.all([
          buildBatchGroupsResponse({
            viewerUid: req.profile!.uid,
            includeInactive: true,
            q,
          }),
          db
            .select({
              uid: profiles.uid,
              fullName: profiles.fullName,
              email: profiles.email,
              officeName: profiles.officeName,
              address: profiles.address,
              avatarUrl: profiles.avatarUrl,
              isPartnerFeatured: profiles.isPartnerFeatured,
              isActive: profiles.isActive,
            })
            .from(profiles)
            .where(eq(profiles.isActive, true))
            .orderBy(asc(profiles.fullName)),
        ]);
        res.json({
          groups,
          users: allUsers.filter((u) => !u.uid.startsWith('pending:')),
        });
      } catch (error) {
        console.error('Admin batch groups fetch failed:', error);
        res.status(500).json({ error: 'Unable to load batch groups.' });
      }
    }
  );

  app.post(
    '/api/admin/batch-groups',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const b = req.body || {};
        const name = String(b.name || '').trim().slice(0, 120);
        if (name.length < 2) {
          return res.status(400).json({ error: 'Batch group name is required.' });
        }

        const creatorUid = String(b.creatorUid || req.profile!.uid).trim();
        const [created] = await db
          .insert(batchGroups)
          .values({
            slug: slugifyBatchName(name),
            name,
            batchYear: String(b.batchYear || '').trim().slice(0, 40),
            organizationOrSchool: String(b.organizationOrSchool || '').trim().slice(0, 160),
            category: String(b.category || 'Batch & Society').trim().slice(0, 80) || 'Batch & Society',
            address: String(b.address || '').trim().slice(0, 160),
            description: String(b.description || '').trim().slice(0, 600),
            creatorUid,
            privacy: b.privacy === 'friends' ? 'friends' : 'public',
            isFeatured: Boolean(b.isFeatured),
            isActive: b.isActive === undefined ? true : Boolean(b.isActive),
          })
          .returning();

        const memberUidsRaw: string[] = Array.isArray(b.memberUids)
          ? b.memberUids.map((u: unknown) => String(u || '').trim()).filter(Boolean)
          : [];
        const uniqueUids = Array.from(new Set([creatorUid, ...memberUidsRaw]));
        const validUsers =
          uniqueUids.length > 0
            ? await db
                .select({ uid: profiles.uid })
                .from(profiles)
                .where(inArray(profiles.uid, uniqueUids))
            : [];

        if (validUsers.length > 0) {
          await db.insert(batchGroupMembers).values(
            validUsers.map((u) => ({
              groupId: created.id,
              userUid: u.uid,
              role: u.uid === creatorUid ? 'owner' : 'member',
              addedByUid: req.profile!.uid,
            }))
          );
        }

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_create_batch_group',
          'batch_group',
          String(created.id),
          `Created batch group "${name}"`
        );

        const groups = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: true });
        res.status(201).json({ group: groups.find((g) => g.id === created.id) });
      } catch (error) {
        console.error('Admin create batch group failed:', error);
        res.status(500).json({ error: 'Unable to create batch group.' });
      }
    }
  );

  app.patch(
    '/api/admin/batch-groups/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });

        const [existing] = await db.select().from(batchGroups).where(eq(batchGroups.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Batch group not found.' });

        const b = req.body || {};
        const nextName = b.name !== undefined ? String(b.name || '').trim().slice(0, 120) : existing.name;
        if (nextName.length < 2) {
          return res.status(400).json({ error: 'Batch group name must be at least 2 characters.' });
        }

        await db
          .update(batchGroups)
          .set({
            name: nextName,
            batchYear: b.batchYear !== undefined ? String(b.batchYear || '').trim().slice(0, 40) : existing.batchYear,
            organizationOrSchool:
              b.organizationOrSchool !== undefined
                ? String(b.organizationOrSchool || '').trim().slice(0, 160)
                : existing.organizationOrSchool,
            category: b.category !== undefined ? String(b.category || '').trim().slice(0, 80) : existing.category,
            address: b.address !== undefined ? String(b.address || '').trim().slice(0, 160) : existing.address,
            description:
              b.description !== undefined ? String(b.description || '').trim().slice(0, 600) : existing.description,
            privacy: b.privacy === 'friends' ? 'friends' : b.privacy === 'public' ? 'public' : existing.privacy,
            isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : existing.isFeatured,
            isActive: b.isActive !== undefined ? Boolean(b.isActive) : existing.isActive,
            updatedAt: new Date(),
          })
          .where(eq(batchGroups.id, id));

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_update_batch_group',
          'batch_group',
          String(id),
          `Updated batch group "${nextName}"`
        );

        const groups = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: true });
        res.json({ group: groups.find((g) => g.id === id) });
      } catch (error) {
        console.error('Admin update batch group failed:', error);
        res.status(500).json({ error: 'Unable to update batch group.' });
      }
    }
  );

  app.post(
    '/api/admin/batch-groups/:id/members',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });

        const [group] = await db.select().from(batchGroups).where(eq(batchGroups.id, id)).limit(1);
        if (!group) return res.status(404).json({ error: 'Batch group not found.' });

        const rawList: string[] = Array.isArray(req.body?.memberUids)
          ? req.body.memberUids.map((u: unknown) => String(u || '').trim()).filter(Boolean)
          : req.body?.memberUid
          ? [String(req.body.memberUid).trim()]
          : [];
        if (rawList.length === 0) return res.status(400).json({ error: 'Select at least one member.' });

        const existingMembers = await db
          .select()
          .from(batchGroupMembers)
          .where(eq(batchGroupMembers.groupId, id));
        const existingSet = new Set(existingMembers.map((m) => m.userUid));
        const toAdd = Array.from(new Set(rawList)).filter((u) => !existingSet.has(u));

        if (toAdd.length > 0) {
          const valid = await db
            .select({ uid: profiles.uid })
            .from(profiles)
            .where(inArray(profiles.uid, toAdd));
          if (valid.length > 0) {
            await db.insert(batchGroupMembers).values(
              valid.map((u) => ({
                groupId: id,
                userUid: u.uid,
                role: req.body?.role === 'admin' ? 'admin' : 'member',
                addedByUid: req.profile!.uid,
              }))
            );
            await db.update(batchGroups).set({ updatedAt: new Date() }).where(eq(batchGroups.id, id));
          }
        }

        const groups = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: true });
        res.json({ group: groups.find((g) => g.id === id) });
      } catch (error) {
        console.error('Admin add batch group member failed:', error);
        res.status(500).json({ error: 'Unable to add members.' });
      }
    }
  );

  app.delete(
    '/api/admin/batch-groups/:id/members/:memberUid',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const memberUid = decodeURIComponent(String(req.params.memberUid || '').trim());
        if (!Number.isInteger(id) || id <= 0 || !memberUid) {
          return res.status(400).json({ error: 'Invalid request.' });
        }
        await db
          .delete(batchGroupMembers)
          .where(and(eq(batchGroupMembers.groupId, id), eq(batchGroupMembers.userUid, memberUid)));

        const groups = await buildBatchGroupsResponse({ viewerUid: req.profile!.uid, includeInactive: true });
        res.json({ group: groups.find((g) => g.id === id) || null, removedUid: memberUid });
      } catch (error) {
        console.error('Admin remove batch member failed:', error);
        res.status(500).json({ error: 'Unable to remove member.' });
      }
    }
  );

  app.delete(
    '/api/admin/batch-groups/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });

        const [existing] = await db.select().from(batchGroups).where(eq(batchGroups.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Batch group not found.' });

        await db.delete(batchGroups).where(eq(batchGroups.id, id));
        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'admin_delete_batch_group',
          'batch_group',
          String(id),
          `Deleted batch group "${existing.name}"`
        );
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Admin delete batch group failed:', error);
        res.status(500).json({ error: 'Unable to delete batch group.' });
      }
    }
  );

  // Public Community Topics
  app.get('/api/community/topics', async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(communityTopics)
        .where(eq(communityTopics.isActive, true))
        .orderBy(asc(communityTopics.sortOrder), asc(communityTopics.id));
      res.json({ topics: rows });
    } catch (error) {
      console.error('Community topics fetch failed:', error);
      res.status(500).json({ error: 'Unable to load community topics.' });
    }
  });

  // Admin Community Topics CRUD
  app.get(
    '/api/admin/community/topics',
    requireAuth,
    requirePermission('manageCommunity'),
    async (_req, res) => {
      try {
        await ensureSeeded();
        const rows = await db
          .select()
          .from(communityTopics)
          .orderBy(asc(communityTopics.sortOrder), asc(communityTopics.id));
        res.json({ topics: rows });
      } catch (error) {
        console.error('Admin topics fetch failed:', error);
        res.status(500).json({ error: 'Unable to load topics.' });
      }
    }
  );

  app.post(
    '/api/admin/community/topics',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const b = req.body || {};
        const nameEn = String(b.nameEn || '').trim().slice(0, 80);
        const nameNe = String(b.nameNe || nameEn).trim().slice(0, 80);
        const slug = String(b.slug || nameEn)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 80);
        if (!nameEn || !slug) {
          return res.status(400).json({ error: 'Topic name is required.' });
        }
        const [created] = await db
          .insert(communityTopics)
          .values({
            slug,
            nameEn,
            nameNe: nameNe || nameEn,
            sortOrder: Number(b.sortOrder || 20),
            isActive: b.isActive === undefined ? true : Boolean(b.isActive),
          })
          .returning();
        await logAudit(req.profile!.uid, req.profile!.email, 'create_community_topic', 'community_topic', created.slug, created.nameEn);
        res.status(201).json({ topic: created });
      } catch (error) {
        console.error('Create community topic failed:', error);
        res.status(500).json({ error: 'Unable to create topic (name/slug may already exist).' });
      }
    }
  );

  app.patch(
    '/api/admin/community/topics/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid topic ID.' });
        const [existing] = await db.select().from(communityTopics).where(eq(communityTopics.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Topic not found.' });

        const b = req.body || {};
        const nextNameEn = typeof b.nameEn === 'string' && b.nameEn.trim() ? b.nameEn.trim().slice(0, 80) : existing.nameEn;
        const [updated] = await db
          .update(communityTopics)
          .set({
            nameEn: nextNameEn,
            nameNe: typeof b.nameNe === 'string' && b.nameNe.trim() ? b.nameNe.trim().slice(0, 80) : existing.nameNe,
            sortOrder: b.sortOrder !== undefined && !Number.isNaN(Number(b.sortOrder)) ? Number(b.sortOrder) : existing.sortOrder,
            isActive: typeof b.isActive === 'boolean' ? b.isActive : existing.isActive,
          })
          .where(eq(communityTopics.id, id))
          .returning();

        // Keep existing posts referencing the old topic synced if topic name changed
        if (nextNameEn !== existing.nameEn) {
          await db
            .update(communityPosts)
            .set({ topic: nextNameEn })
            .where(eq(communityPosts.topic, existing.nameEn));
        }

        await logAudit(req.profile!.uid, req.profile!.email, 'update_community_topic', 'community_topic', updated.slug, updated.nameEn);
        res.json({ topic: updated });
      } catch (error) {
        console.error('Update community topic failed:', error);
        res.status(500).json({ error: 'Unable to update topic.' });
      }
    }
  );

  app.delete(
    '/api/admin/community/topics/:id',
    requireAuth,
    requirePermission('manageCommunity'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid topic ID.' });
        const [existing] = await db.select().from(communityTopics).where(eq(communityTopics.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Topic not found.' });
        await db.delete(communityTopics).where(eq(communityTopics.id, id));
        await logAudit(req.profile!.uid, req.profile!.email, 'delete_community_topic', 'community_topic', existing.slug, existing.nameEn);
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Delete community topic failed:', error);
        res.status(500).json({ error: 'Unable to delete topic.' });
      }
    }
  );

  // Public Booking Offerings (Flight, Bus/EV, Digital Marketing, Study Abroad, Gov eSewa Billing)
  app.get('/api/bookings/offerings', async (req, res) => {
    try {
      await ensureSeeded();
      const division = String(req.query.division || '').trim();
      const rows = await db
        .select()
        .from(bookingOfferings)
        .where(
          division
            ? and(eq(bookingOfferings.isActive, true), eq(bookingOfferings.division, division))
            : eq(bookingOfferings.isActive, true)
        )
        .orderBy(asc(bookingOfferings.sortOrder), asc(bookingOfferings.id));
      res.json({ offerings: rows });
    } catch (error) {
      console.error('Booking offerings load failed:', error);
      res.status(500).json({ error: 'Unable to load booking offerings.' });
    }
  });

  // Submit Multi-Service Booking / Vehicle Reservation / eSewa Gov Billing
  app.post('/api/bookings', rateLimit(25, 60_000), optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const b = req.body || {};
      const validDivisions = new Set(['flight', 'transport_ev', 'marketing', 'education', 'gov_billing']);
      const division = validDivisions.has(String(b.division)) ? String(b.division) : '';
      const serviceTitle = String(b.serviceTitle || '').trim().slice(0, 200);
      const offeringSlug = String(b.offeringSlug || '').trim().slice(0, 120);
      const applicantName = String(b.applicantName || '').trim().slice(0, 120);
      const applicantPhone = String(b.applicantPhone || '').trim().slice(0, 40);
      const applicantEmail = String(b.applicantEmail || '').trim().slice(0, 160);
      const amountNpr = Math.max(0, Math.round(Number(b.amountNpr || 0)));
      const allowedProviders = new Set(['esewa', 'khalti', 'fonepay', 'bank_transfer', 'pay_later']);
      const paymentProvider = allowedProviders.has(String(b.paymentProvider)) ? String(b.paymentProvider) : 'esewa';

      if (!division || !serviceTitle || !applicantName || !applicantPhone || !applicantEmail) {
        return res.status(400).json({
          error: 'Service category, title, full name, mobile number, and email address are required.',
        });
      }

      const rawPayload =
        typeof b.formPayloadJson === 'string'
          ? b.formPayloadJson
          : JSON.stringify(b.formPayload && typeof b.formPayload === 'object' ? b.formPayload : {});

      const referenceNo = generateRefNo('NS-BKG');
      const esewaRef =
        paymentProvider === 'esewa'
          ? `ESW-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
          : '';
      const paymentStatus =
        paymentProvider === 'esewa' && amountNpr > 0 ? 'esewa_initiated' : 'unpaid';
      const userUid = req.profile?.uid || '';

      const [created] = await db
        .insert(bookingOrders)
        .values({
          referenceNo,
          userUid,
          division,
          offeringSlug,
          serviceTitle,
          applicantName,
          applicantPhone,
          applicantEmail,
          amountNpr,
          paymentProvider,
          paymentStatus,
          esewaRef,
          status: 'submitted',
          formPayloadJson: rawPayload.slice(0, 12000),
          adminNotes: '',
        })
        .returning();

      if (userUid) {
        await db.insert(notifications).values({
          userUid,
          titleEn: `Booking Recorded (${referenceNo})`,
          titleNe: `बुकिङ/बिलिङ दर्ता भयो (${referenceNo})`,
          messageEn: `Your ${serviceTitle} booking (NPR ${amountNpr}) has been saved to your dashboard.`,
          messageNe: `तपाईंको ${serviceTitle} बुकिङ (रु. ${amountNpr}) ड्यासबोर्डमा सुरक्षित गरिएको छ।`,
          type: 'booking_update',
          linkUrl: `/track-request?ref=${referenceNo}`,
        });
      }

      await logAudit(
        userUid || 'guest',
        req.profile?.email || applicantEmail,
        'create_booking_order',
        'booking_order',
        referenceNo,
        `${division}: ${serviceTitle} (NPR ${amountNpr}, ${paymentProvider})`
      );

      res.status(201).json({ booking: created, referenceNo });
    } catch (error) {
      console.error('Create booking failed:', error);
      res.status(500).json({ error: 'Unable to submit booking.' });
    }
  });

  app.post('/api/bookings/:id/esewa-pay', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid booking ID.' });

      const [existing] = await db.select().from(bookingOrders).where(eq(bookingOrders.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Booking not found.' });
      if (existing.userUid !== req.profile!.uid && existing.applicantEmail.toLowerCase() !== req.profile!.email.toLowerCase()) {
        return res.status(403).json({ error: 'You are not authorized to pay for this booking.' });
      }

      const esewaRef = existing.esewaRef || `ESW-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const [updated] = await db
        .update(bookingOrders)
        .set({
          paymentProvider: 'esewa',
          paymentStatus: 'esewa_initiated',
          esewaRef,
          updatedAt: new Date(),
        })
        .where(eq(bookingOrders.id, id))
        .returning();

      res.json({ booking: updated, esewaRef });
    } catch (error) {
      console.error('eSewa booking intent failed:', error);
      res.status(500).json({ error: 'Unable to initiate eSewa billing.' });
    }
  });

  // Admin Booking Catalog CRUD (Flight, EV/Bus, Digital Marketing, Education, Gov Billing)
  app.get(
    '/api/admin/booking-offerings',
    requireAuth,
    requirePermission('manageServices'),
    async (_req, res) => {
      try {
        await ensureSeeded();
        const rows = await db
          .select()
          .from(bookingOfferings)
          .orderBy(asc(bookingOfferings.sortOrder), asc(bookingOfferings.id));
        res.json({ offerings: rows });
      } catch (error) {
        console.error('Admin offerings load failed:', error);
        res.status(500).json({ error: 'Unable to load service offerings.' });
      }
    }
  );

  app.post(
    '/api/admin/booking-offerings',
    requireAuth,
    requirePermission('manageServices'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const b = req.body || {};
        const validDivisions = new Set(['flight', 'transport_ev', 'marketing', 'education', 'gov_billing']);
        const division = validDivisions.has(String(b.division)) ? String(b.division) : '';
        const titleEn = String(b.titleEn || '').trim().slice(0, 180);
        const titleNe = String(b.titleNe || titleEn).trim().slice(0, 180);
        let slug = String(b.slug || titleEn)
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 100);
        if (!slug && titleEn) {
          slug = `offering-${Date.now().toString(36)}`;
        }

        if (!division || !titleEn || !slug) {
          return res.status(400).json({ error: 'Division, title, and slug are required.' });
        }

        const [existingSlug] = await db
          .select({ id: bookingOfferings.id })
          .from(bookingOfferings)
          .where(eq(bookingOfferings.slug, slug))
          .limit(1);
        if (existingSlug) {
          return res.status(409).json({
            error: `A booking service with URL slug "${slug}" already exists. Please use a different slug.`,
          });
        }

        const highlights = Array.isArray(b.highlights)
          ? b.highlights.map((x: unknown) => String(x).trim()).filter(Boolean)
          : typeof b.highlightsJson === 'string'
          ? (() => {
              try {
                const parsed = JSON.parse(b.highlightsJson);
                return Array.isArray(parsed) ? parsed : [];
              } catch {
                return [];
              }
            })()
          : [];

        const rawFee = Number(b.baseFeeNpr);
        const safeFee = Number.isFinite(rawFee) ? Math.max(0, Math.round(rawFee)) : 0;
        const rawSort = Number(b.sortOrder);
        const safeSort = Number.isFinite(rawSort) ? Math.trunc(rawSort) : 10;

        const [created] = await db
          .insert(bookingOfferings)
          .values({
            slug,
            division,
            titleEn,
            titleNe,
            summaryEn: String(b.summaryEn || titleEn).slice(0, 500),
            summaryNe: String(b.summaryNe || b.summaryEn || titleNe).slice(0, 500),
            descriptionEn: String(b.descriptionEn || b.summaryEn || titleEn).slice(0, 2000),
            descriptionNe: String(b.descriptionNe || b.descriptionEn || titleNe).slice(0, 2000),
            priceLabelEn: String(b.priceLabelEn || '').slice(0, 80),
            priceLabelNe: String(b.priceLabelNe || b.priceLabelEn || '').slice(0, 80),
            baseFeeNpr: safeFee,
            imageUrl: sanitizeSafeUrl(b.imageUrl),
            videoUrl: sanitizeSafeUrl(b.videoUrl),
            esewaCode: String(b.esewaCode || '').slice(0, 60),
            highlightsJson: JSON.stringify(highlights.slice(0, 8)),
            sortOrder: safeSort,
            isFeaturedOnHome: b.isFeaturedOnHome === undefined ? true : Boolean(b.isFeaturedOnHome),
            isActive: b.isActive === undefined ? true : Boolean(b.isActive),
          })
          .returning();

        await logAudit(req.profile!.uid, req.profile!.email, 'create_booking_offering', 'booking_offering', created.slug, created.titleEn);
        res.status(201).json({ offering: created });
      } catch (error: unknown) {
        console.error('Create booking offering failed:', error);
        const pgErr = error as { code?: string };
        if (pgErr?.code === '23505') {
          return res.status(409).json({ error: 'A booking service with this URL slug already exists.' });
        }
        res.status(500).json({ error: 'Unable to create booking offering.' });
      }
    }
  );

  app.patch(
    '/api/admin/booking-offerings/:id',
    requireAuth,
    requirePermission('manageServices'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid offering ID.' });
        const b = req.body || {};
        const validDivisions = new Set(['flight', 'transport_ev', 'marketing', 'education', 'gov_billing']);
        const updates: Record<string, unknown> = { updatedAt: new Date() };
        if (typeof b.division === 'string' && validDivisions.has(b.division)) updates.division = b.division;
        if (typeof b.titleEn === 'string' && b.titleEn.trim()) updates.titleEn = b.titleEn.trim().slice(0, 180);
        if (typeof b.titleNe === 'string' && b.titleNe.trim()) updates.titleNe = b.titleNe.trim().slice(0, 180);
        if (typeof b.summaryEn === 'string') updates.summaryEn = b.summaryEn.slice(0, 500);
        if (typeof b.summaryNe === 'string') updates.summaryNe = b.summaryNe.slice(0, 500);
        if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.slice(0, 2000);
        if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.slice(0, 2000);
        if (typeof b.priceLabelEn === 'string') updates.priceLabelEn = b.priceLabelEn.slice(0, 80);
        if (typeof b.priceLabelNe === 'string') updates.priceLabelNe = b.priceLabelNe.slice(0, 80);
        if (b.baseFeeNpr !== undefined && !Number.isNaN(Number(b.baseFeeNpr))) {
          updates.baseFeeNpr = Math.max(0, Math.round(Number(b.baseFeeNpr)));
        }
        if (b.imageUrl !== undefined) updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
        if (b.videoUrl !== undefined) updates.videoUrl = sanitizeSafeUrl(b.videoUrl);
        if (typeof b.esewaCode === 'string') updates.esewaCode = b.esewaCode.slice(0, 60);
        if (Array.isArray(b.highlights)) updates.highlightsJson = JSON.stringify(b.highlights.slice(0, 8));
        if (typeof b.highlightsJson === 'string') updates.highlightsJson = b.highlightsJson;
        if (b.sortOrder !== undefined && !Number.isNaN(Number(b.sortOrder))) updates.sortOrder = Number(b.sortOrder);
        if (typeof b.isFeaturedOnHome === 'boolean') updates.isFeaturedOnHome = b.isFeaturedOnHome;
        if (typeof b.isActive === 'boolean') updates.isActive = b.isActive;

        const [updated] = await db
          .update(bookingOfferings)
          .set(updates)
          .where(eq(bookingOfferings.id, id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Offering not found.' });

        await logAudit(req.profile!.uid, req.profile!.email, 'update_booking_offering', 'booking_offering', updated.slug, updated.titleEn);
        res.json({ offering: updated });
      } catch (error) {
        console.error('Update booking offering failed:', error);
        res.status(500).json({ error: 'Unable to update booking offering.' });
      }
    }
  );

  app.delete(
    '/api/admin/booking-offerings/:id',
    requireAuth,
    requirePermission('manageServices'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid offering ID.' });
        const [existing] = await db.select().from(bookingOfferings).where(eq(bookingOfferings.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Offering not found.' });
        await db.delete(bookingOfferings).where(eq(bookingOfferings.id, id));
        await logAudit(req.profile!.uid, req.profile!.email, 'delete_booking_offering', 'booking_offering', existing.slug, existing.titleEn);
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Delete booking offering failed:', error);
        res.status(500).json({ error: 'Unable to delete booking offering.' });
      }
    }
  );

  // Admin Bookings & eSewa Gov Billing Control (Edit & Delete)
  app.get(
    '/api/admin/bookings',
    requireAuth,
    requirePermission('manageRequests'),
    async (_req, res) => {
      try {
        const rows = await db.select().from(bookingOrders).orderBy(desc(bookingOrders.createdAt));
        res.json({ bookings: rows });
      } catch (error) {
        console.error('Admin bookings fetch failed:', error);
        res.status(500).json({ error: 'Unable to load bookings.' });
      }
    }
  );

  app.patch(
    '/api/admin/bookings/:id',
    requireAuth,
    requirePermission('manageRequests'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid booking ID.' });
        const [existing] = await db.select().from(bookingOrders).where(eq(bookingOrders.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Booking not found.' });

        const b = req.body || {};
        const allowedStatuses = new Set(['submitted', 'processing', 'confirmed', 'completed', 'cancelled']);
        const allowedPayStatuses = new Set(['unpaid', 'esewa_initiated', 'paid', 'refunded']);

        const updates: Record<string, unknown> = { updatedAt: new Date() };
        if (typeof b.status === 'string' && allowedStatuses.has(b.status)) updates.status = b.status;
        if (typeof b.paymentStatus === 'string' && allowedPayStatuses.has(b.paymentStatus)) {
          updates.paymentStatus = b.paymentStatus;
        }
        if (typeof b.serviceTitle === 'string' && b.serviceTitle.trim()) updates.serviceTitle = b.serviceTitle.trim().slice(0, 200);
        if (b.amountNpr !== undefined && !Number.isNaN(Number(b.amountNpr))) {
          updates.amountNpr = Math.max(0, Math.round(Number(b.amountNpr)));
        }
        if (typeof b.esewaRef === 'string') updates.esewaRef = b.esewaRef.trim().slice(0, 80);
        if (typeof b.adminNotes === 'string') updates.adminNotes = b.adminNotes.slice(0, 2000);

        const [updated] = await db
          .update(bookingOrders)
          .set(updates)
          .where(eq(bookingOrders.id, id))
          .returning();

        if (existing.userUid && (b.status || b.paymentStatus)) {
          await db.insert(notifications).values({
            userUid: existing.userUid,
            titleEn: `Booking Updated (${existing.referenceNo})`,
            titleNe: `बुकिङ अद्यावधिक (${existing.referenceNo})`,
            messageEn: `${updated.serviceTitle} status is now "${updated.status}" (${updated.paymentStatus.replace(/_/g, ' ')}).`,
            messageNe: `${updated.serviceTitle} को स्थिति "${updated.status}" मा अद्यावधिक भयो।`,
            type: 'booking_update',
            linkUrl: `/track-request?ref=${existing.referenceNo}`,
          });
        }

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_booking_order',
          'booking_order',
          existing.referenceNo,
          `Status=${updated.status}, Pay=${updated.paymentStatus}`
        );
        res.json({ booking: updated });
      } catch (error) {
        console.error('Admin booking update failed:', error);
        res.status(500).json({ error: 'Unable to update booking.' });
      }
    }
  );

  app.delete(
    '/api/admin/bookings/:id',
    requireAuth,
    requirePermission('manageRequests'),
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid booking ID.' });
        const [existing] = await db.select().from(bookingOrders).where(eq(bookingOrders.id, id)).limit(1);
        if (!existing) return res.status(404).json({ error: 'Booking not found.' });
        await db.delete(bookingOrders).where(eq(bookingOrders.id, id));
        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'delete_booking_order',
          'booking_order',
          existing.referenceNo,
          existing.serviceTitle
        );
        res.json({ deleted: true, id });
      } catch (error) {
        console.error('Admin delete booking failed:', error);
        res.status(500).json({ error: 'Unable to delete booking.' });
      }
    }
  );

  // =====================================================
  // E-COMMERCE SHOP ROUTES (Categories, Products, Orders)
  // =====================================================

  app.get('/api/shop/catalog', async (req, res) => {
    try {
      await ensureSeeded();
      const catSlug = String(req.query.category || '').trim();
      const q = String(req.query.q || '').trim().toLowerCase();
      const sort = String(req.query.sort || 'featured').trim();

      const [cats, prods] = await Promise.all([
        db
          .select()
          .from(shopCategories)
          .where(eq(shopCategories.isActive, true))
          .orderBy(asc(shopCategories.sortOrder), asc(shopCategories.id)),
        db
          .select()
          .from(shopProducts)
          .where(
            catSlug
              ? and(eq(shopProducts.isActive, true), eq(shopProducts.categorySlug, catSlug))
              : eq(shopProducts.isActive, true)
          )
          .orderBy(desc(shopProducts.isFeatured), asc(shopProducts.sortOrder), asc(shopProducts.id)),
      ]);

      let filtered = q
        ? prods.filter((p) => {
            const hay = `${p.titleEn} ${p.titleNe} ${p.summaryEn} ${p.brand} ${p.sku} ${p.categorySlug}`.toLowerCase();
            return hay.includes(q);
          })
        : prods;

      if (sort === 'price_asc') {
        filtered = [...filtered].sort((a, b) => a.priceNpr - b.priceNpr);
      } else if (sort === 'price_desc') {
        filtered = [...filtered].sort((a, b) => b.priceNpr - a.priceNpr);
      } else if (sort === 'newest') {
        filtered = [...filtered].sort((a, b) => b.id - a.id);
      }

      res.json({ categories: cats, products: filtered.map(stripSourceRefUrl) });
    } catch (error) {
      console.error('Shop catalog failed:', error);
      res.status(500).json({ error: 'Unable to load shop catalog.' });
    }
  });

  app.get('/api/shop/products/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const slug = String(req.params.slug || '').trim();
      const [product] = await db
        .select()
        .from(shopProducts)
        .where(eq(shopProducts.slug, slug))
        .limit(1);
      if (!product) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      res.json({ product: stripSourceRefUrl(product) });
    } catch (error) {
      console.error('Product fetch failed:', error);
      res.status(500).json({ error: 'Unable to load product.' });
    }
  });

  app.post('/api/shop/orders', rateLimit(25, 60_000), optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const b = req.body || {};
      const customerName = String(b.customerName || req.profile?.fullName || '').trim().slice(0, 120);
      const customerPhone = String(b.customerPhone || req.profile?.phone || '').trim().slice(0, 40);
      const customerEmail = String(b.customerEmail || req.profile?.email || '').trim().slice(0, 120);
      const province = String(b.province || '').trim().slice(0, 80);
      const district = String(b.district || '').trim().slice(0, 80);
      const shippingAddress = String(b.shippingAddress || req.profile?.address || '').trim().slice(0, 400);
      const customerNote = String(b.customerNote || '').trim().slice(0, 500);
      const rawMethod = String(b.paymentMethod || 'cod');
      const allowedMethods = new Set(['cod', 'esewa', 'khalti', 'bank_transfer']);
      const paymentMethod = allowedMethods.has(rawMethod) ? rawMethod : 'cod';

      if (!customerName || !customerPhone || !customerEmail || !shippingAddress) {
        return res.status(400).json({
          error: 'Please enter full name, mobile number, email address, and delivery address.',
        });
      }

      const rawItems = Array.isArray(b.items) ? b.items : [];
      if (rawItems.length === 0) {
        return res.status(400).json({ error: 'Your shopping bag is empty.' });
      }

      const productIds = rawItems
        .map((it: Record<string, unknown>) => Number(it?.productId))
        .filter((id: number) => Number.isInteger(id) && id > 0);

      if (productIds.length === 0) {
        return res.status(400).json({ error: 'Invalid cart items.' });
      }

      const dbProducts = await db
        .select()
        .from(shopProducts)
        .where(and(inArray(shopProducts.id, productIds), eq(shopProducts.isActive, true)));

      const prodMap = new Map(dbProducts.map((p) => [p.id, p]));
      const verifiedItems: Array<{
        productId: number;
        slug: string;
        sku: string;
        titleEn: string;
        titleNe: string;
        imageUrl: string;
        variant: string;
        quantity: number;
        unitPriceNpr: number;
        lineTotalNpr: number;
      }> = [];

      let subtotalNpr = 0;
      for (const raw of rawItems.slice(0, 30)) {
        const pid = Number((raw as Record<string, unknown>)?.productId);
        const qty = Math.max(1, Math.min(20, Math.round(Number((raw as Record<string, unknown>)?.quantity || 1))));
        const variant = String((raw as Record<string, unknown>)?.variant || '').trim().slice(0, 80);
        const prod = prodMap.get(pid);
        if (!prod) continue;
        const lineTotalNpr = prod.priceNpr * qty;
        subtotalNpr += lineTotalNpr;
        verifiedItems.push({
          productId: prod.id,
          slug: prod.slug,
          sku: prod.sku,
          titleEn: prod.titleEn,
          titleNe: prod.titleNe,
          imageUrl: prod.imageUrl,
          variant,
          quantity: qty,
          unitPriceNpr: prod.priceNpr,
          lineTotalNpr,
        });
      }

      if (verifiedItems.length === 0) {
        return res.status(400).json({ error: 'None of the selected products are currently available.' });
      }

      const deliveryFeeNpr = subtotalNpr >= 2500 ? 0 : 120;
      const totalNpr = subtotalNpr + deliveryFeeNpr;
      const orderNo = generateRefNo('NS-ORD');
      const paymentStatus = paymentMethod === 'esewa' ? 'esewa_initiated' : 'unpaid';
      const paymentRef =
        paymentMethod === 'esewa' ? `ESW-ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}` : '';

      const [created] = await db
        .insert(shopOrders)
        .values({
          orderNo,
          userUid: req.profile?.uid || '',
          customerName,
          customerPhone,
          customerEmail,
          province,
          district,
          shippingAddress,
          itemsJson: JSON.stringify(verifiedItems),
          subtotalNpr,
          deliveryFeeNpr,
          totalNpr,
          paymentMethod,
          paymentStatus,
          paymentRef,
          orderStatus: 'placed',
          customerNote,
        })
        .returning();

      // Update product stock safely
      for (const item of verifiedItems) {
        const p = prodMap.get(item.productId);
        if (p) {
          await db
            .update(shopProducts)
            .set({ stockQty: Math.max(0, p.stockQty - item.quantity), updatedAt: new Date() })
            .where(eq(shopProducts.id, p.id));
        }
      }

      if (req.profile?.uid) {
        await db.insert(notifications).values({
          userUid: req.profile.uid,
          titleEn: `Shop Order Placed (${orderNo})`,
          titleNe: `अर्डर दर्ता भयो (${orderNo})`,
          messageEn: `Your NagrikSewa Shop order of ${verifiedItems.length} item(s) totaling NPR ${totalNpr.toLocaleString()} is confirmed.`,
          messageNe: `तपाईंको जम्मा रु. ${totalNpr.toLocaleString()} को सपिङ अर्डर सफलतापूर्वक दर्ता भएको छ।`,
          type: 'shop_order',
          linkUrl: '/dashboard/orders',
        });
      }

      await logAudit(
        req.profile?.uid || '',
        customerEmail,
        'create_shop_order',
        'shop_order',
        orderNo,
        `Total=NPR ${totalNpr}, Method=${paymentMethod}`
      );

      res.status(201).json({ order: created, orderNo });
    } catch (error) {
      console.error('Create shop order failed:', error);
      res.status(500).json({ error: 'Unable to place shop order.' });
    }
  });

  app.post('/api/shop/orders/:id/esewa-pay', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid order ID.' });

      const [existing] = await db.select().from(shopOrders).where(eq(shopOrders.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Shop order not found.' });

      const isOwner =
        existing.userUid === req.profile!.uid ||
        existing.customerEmail.toLowerCase() === req.profile!.email.toLowerCase();
      if (!isOwner) {
        return res.status(403).json({ error: 'You are not authorized to pay for this order.' });
      }

      const paymentRef = existing.paymentRef || `ESW-ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const [updated] = await db
        .update(shopOrders)
        .set({
          paymentMethod: 'esewa',
          paymentStatus: 'paid',
          paymentRef,
          orderStatus: existing.orderStatus === 'placed' ? 'confirmed' : existing.orderStatus,
          updatedAt: new Date(),
        })
        .where(eq(shopOrders.id, id))
        .returning();

      res.json({ order: updated, paymentRef });
    } catch (error) {
      console.error('Shop order eSewa payment failed:', error);
      res.status(500).json({ error: 'Unable to complete eSewa payment.' });
    }
  });

  // Admin E-Commerce Categories CRUD
  app.get('/api/admin/shop/categories', requireAuth, requirePermission('manageServices'), async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(shopCategories)
        .orderBy(asc(shopCategories.sortOrder), asc(shopCategories.id));
      res.json({ categories: rows });
    } catch (error) {
      console.error('Admin shop categories load failed:', error);
      res.status(500).json({ error: 'Unable to load shop categories.' });
    }
  });

  app.post('/api/admin/shop/categories', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const nameEn = String(b.nameEn || '').trim().slice(0, 120);
      const nameNe = String(b.nameNe || nameEn).trim().slice(0, 120);
      const slug = String(b.slug || nameEn)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);

      if (!nameEn || !slug) {
        return res.status(400).json({ error: 'Category name and slug are required.' });
      }

      const [created] = await db
        .insert(shopCategories)
        .values({
          slug,
          nameEn,
          nameNe,
          descriptionEn: String(b.descriptionEn || '').slice(0, 500),
          descriptionNe: String(b.descriptionNe || b.descriptionEn || '').slice(0, 500),
          imageUrl: sanitizeSafeUrl(b.imageUrl),
          accentColor: sanitizeHexColor(b.accentColor, '#159447'),
          sortOrder: Number(b.sortOrder || 10),
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_shop_category', 'shop_category', created.slug, created.nameEn);
      res.status(201).json({ category: created });
    } catch (error) {
      console.error('Create shop category failed:', error);
      res.status(500).json({ error: 'Unable to create category (slug may already exist).' });
    }
  });

  app.patch('/api/admin/shop/categories/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID.' });
      const b = req.body || {};
      const updates: Record<string, unknown> = {};
      if (typeof b.nameEn === 'string' && b.nameEn.trim()) updates.nameEn = b.nameEn.trim().slice(0, 120);
      if (typeof b.nameNe === 'string' && b.nameNe.trim()) updates.nameNe = b.nameNe.trim().slice(0, 120);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.slice(0, 500);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.slice(0, 500);
      if (b.imageUrl !== undefined) updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (typeof b.accentColor === 'string') updates.accentColor = sanitizeHexColor(b.accentColor, '#159447');
      if (b.sortOrder !== undefined && !Number.isNaN(Number(b.sortOrder))) updates.sortOrder = Number(b.sortOrder);
      if (typeof b.isActive === 'boolean') updates.isActive = b.isActive;

      const [updated] = await db
        .update(shopCategories)
        .set(updates)
        .where(eq(shopCategories.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Category not found.' });

      await logAudit(req.profile!.uid, req.profile!.email, 'update_shop_category', 'shop_category', updated.slug, updated.nameEn);
      res.json({ category: updated });
    } catch (error) {
      console.error('Update shop category failed:', error);
      res.status(500).json({ error: 'Unable to update shop category.' });
    }
  });

  app.delete('/api/admin/shop/categories/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID.' });
      const [existing] = await db.select().from(shopCategories).where(eq(shopCategories.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Category not found.' });
      await db.delete(shopCategories).where(eq(shopCategories.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_shop_category', 'shop_category', existing.slug, existing.nameEn);
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete shop category failed:', error);
      res.status(500).json({ error: 'Unable to delete shop category.' });
    }
  });

  // Admin E-Commerce Products CRUD
  app.get('/api/admin/shop/products', requireAuth, requirePermission('manageServices'), async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(shopProducts)
        .orderBy(asc(shopProducts.sortOrder), asc(shopProducts.id));
      res.json({ products: rows });
    } catch (error) {
      console.error('Admin shop products load failed:', error);
      res.status(500).json({ error: 'Unable to load shop products.' });
    }
  });

  app.post('/api/admin/shop/products', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const titleEn = String(b.titleEn || '').trim().slice(0, 180);
      const titleNe = String(b.titleNe || titleEn).trim().slice(0, 180);
      const categorySlug = String(b.categorySlug || '').trim().slice(0, 80);
      const slug = String(b.slug || titleEn)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 100);

      if (!titleEn || !categorySlug || !slug) {
        return res.status(400).json({ error: 'Title, category, and slug are required.' });
      }

      const variants = Array.isArray(b.variants)
        ? b.variants.map((v: unknown) => String(v).trim()).filter(Boolean)
        : typeof b.variantsJson === 'string'
        ? (() => {
            try {
              const p = JSON.parse(b.variantsJson);
              return Array.isArray(p) ? p : [];
            } catch {
              return [];
            }
          })()
        : [];

      const highlights = Array.isArray(b.highlights)
        ? b.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
        : typeof b.highlightsJson === 'string'
        ? (() => {
            try {
              const p = JSON.parse(b.highlightsJson);
              return Array.isArray(p) ? p : [];
            } catch {
              return [];
            }
          })()
        : [];

      const [created] = await db
        .insert(shopProducts)
        .values({
          slug,
          categorySlug,
          sku: String(b.sku || `NS-SKU-${crypto.randomBytes(2).toString('hex').toUpperCase()}`).slice(0, 50),
          brand: String(b.brand || 'NagrikSewa Select').slice(0, 100),
          titleEn,
          titleNe,
          summaryEn: String(b.summaryEn || titleEn).slice(0, 400),
          summaryNe: String(b.summaryNe || b.summaryEn || titleNe).slice(0, 400),
          descriptionEn: String(b.descriptionEn || b.summaryEn || titleEn).slice(0, 2500),
          descriptionNe: String(b.descriptionNe || b.descriptionEn || titleNe).slice(0, 2500),
          priceNpr: Math.max(0, Math.round(Number(b.priceNpr || 0))),
          originalPriceNpr: Math.max(0, Math.round(Number(b.originalPriceNpr || 0))),
          stockQty: Math.max(0, Math.round(Number(b.stockQty ?? 25))),
          imageUrl: sanitizeSafeUrl(b.imageUrl),
          videoUrl: sanitizeSafeUrl(b.videoUrl),
          sourceRefUrl: sanitizeSafeUrl(b.sourceRefUrl),
          variantsJson: JSON.stringify(variants.slice(0, 12)),
          highlightsJson: JSON.stringify(highlights.slice(0, 10)),
          isFeatured: Boolean(b.isFeatured),
          showOnHome: b.showOnHome === undefined ? true : Boolean(b.showOnHome),
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
          sortOrder: Number(b.sortOrder || 20),
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_shop_product', 'shop_product', created.slug, created.titleEn);
      res.status(201).json({ product: created });
    } catch (error) {
      console.error('Create shop product failed:', error);
      res.status(500).json({ error: 'Unable to create product (slug may already exist).' });
    }
  });

  app.patch('/api/admin/shop/products/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid product ID.' });
      const b = req.body || {};
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (typeof b.categorySlug === 'string' && b.categorySlug.trim()) updates.categorySlug = b.categorySlug.trim().slice(0, 80);
      if (typeof b.sku === 'string') updates.sku = b.sku.trim().slice(0, 50);
      if (typeof b.brand === 'string') updates.brand = b.brand.trim().slice(0, 100);
      if (typeof b.titleEn === 'string' && b.titleEn.trim()) updates.titleEn = b.titleEn.trim().slice(0, 180);
      if (typeof b.titleNe === 'string' && b.titleNe.trim()) updates.titleNe = b.titleNe.trim().slice(0, 180);
      if (typeof b.summaryEn === 'string') updates.summaryEn = b.summaryEn.slice(0, 400);
      if (typeof b.summaryNe === 'string') updates.summaryNe = b.summaryNe.slice(0, 400);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.slice(0, 2500);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.slice(0, 2500);
      if (b.priceNpr !== undefined && !Number.isNaN(Number(b.priceNpr))) updates.priceNpr = Math.max(0, Math.round(Number(b.priceNpr)));
      if (b.originalPriceNpr !== undefined && !Number.isNaN(Number(b.originalPriceNpr))) updates.originalPriceNpr = Math.max(0, Math.round(Number(b.originalPriceNpr)));
      if (b.stockQty !== undefined && !Number.isNaN(Number(b.stockQty))) updates.stockQty = Math.max(0, Math.round(Number(b.stockQty)));
      if (b.imageUrl !== undefined) updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (b.videoUrl !== undefined) updates.videoUrl = sanitizeSafeUrl(b.videoUrl);
      if (b.sourceRefUrl !== undefined) updates.sourceRefUrl = sanitizeSafeUrl(b.sourceRefUrl);
      if (Array.isArray(b.variants)) updates.variantsJson = JSON.stringify(b.variants.slice(0, 12));
      if (typeof b.variantsJson === 'string') updates.variantsJson = b.variantsJson;
      if (Array.isArray(b.highlights)) updates.highlightsJson = JSON.stringify(b.highlights.slice(0, 10));
      if (typeof b.highlightsJson === 'string') updates.highlightsJson = b.highlightsJson;
      if (typeof b.isFeatured === 'boolean') updates.isFeatured = b.isFeatured;
      if (typeof b.showOnHome === 'boolean') updates.showOnHome = b.showOnHome;
      if (typeof b.isActive === 'boolean') updates.isActive = b.isActive;
      if (b.sortOrder !== undefined && !Number.isNaN(Number(b.sortOrder))) updates.sortOrder = Number(b.sortOrder);

      const [updated] = await db
        .update(shopProducts)
        .set(updates)
        .where(eq(shopProducts.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Product not found.' });

      await logAudit(req.profile!.uid, req.profile!.email, 'update_shop_product', 'shop_product', updated.slug, updated.titleEn);
      res.json({ product: updated });
    } catch (error) {
      console.error('Update shop product failed:', error);
      res.status(500).json({ error: 'Unable to update product.' });
    }
  });

  app.delete('/api/admin/shop/products/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid product ID.' });
      const [existing] = await db.select().from(shopProducts).where(eq(shopProducts.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Product not found.' });
      await db.delete(shopProducts).where(eq(shopProducts.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_shop_product', 'shop_product', existing.slug, existing.titleEn);
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete shop product failed:', error);
      res.status(500).json({ error: 'Unable to delete product.' });
    }
  });

  // Admin E-Commerce Orders CRUD
  app.get('/api/admin/shop/orders', requireAuth, requirePermission('manageRequests'), async (_req, res) => {
    try {
      const rows = await db.select().from(shopOrders).orderBy(desc(shopOrders.createdAt));
      res.json({ orders: rows });
    } catch (error) {
      console.error('Admin shop orders load failed:', error);
      res.status(500).json({ error: 'Unable to load shop orders.' });
    }
  });

  app.patch('/api/admin/shop/orders/:id', requireAuth, requirePermission('manageRequests'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid order ID.' });
      const [existing] = await db.select().from(shopOrders).where(eq(shopOrders.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Shop order not found.' });

      const b = req.body || {};
      const allowedOrderStatuses = new Set(['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']);
      const allowedPayStatuses = new Set(['unpaid', 'esewa_initiated', 'paid', 'refunded']);

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (typeof b.orderStatus === 'string' && allowedOrderStatuses.has(b.orderStatus)) updates.orderStatus = b.orderStatus;
      if (typeof b.paymentStatus === 'string' && allowedPayStatuses.has(b.paymentStatus)) updates.paymentStatus = b.paymentStatus;
      if (typeof b.paymentRef === 'string') updates.paymentRef = b.paymentRef.trim().slice(0, 80);
      if (typeof b.adminNotes === 'string') updates.adminNotes = b.adminNotes.slice(0, 2000);
      if (typeof b.shippingAddress === 'string' && b.shippingAddress.trim()) updates.shippingAddress = b.shippingAddress.trim().slice(0, 400);

      const [updated] = await db
        .update(shopOrders)
        .set(updates)
        .where(eq(shopOrders.id, id))
        .returning();

      if (existing.userUid && (b.orderStatus || b.paymentStatus)) {
        await db.insert(notifications).values({
          userUid: existing.userUid,
          titleEn: `Shop Order Updated (${existing.orderNo})`,
          titleNe: `अर्डर अद्यावधिक (${existing.orderNo})`,
          messageEn: `Order status is now "${updated.orderStatus}" (Payment: ${updated.paymentStatus.replace(/_/g, ' ')}).`,
          messageNe: `तपाईंको सपिङ अर्डर "${updated.orderStatus}" स्थितिमा पुगेको छ।`,
          type: 'shop_order',
          linkUrl: '/dashboard/orders',
        });
      }

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'update_shop_order',
        'shop_order',
        existing.orderNo,
        `Status=${updated.orderStatus}, Pay=${updated.paymentStatus}`
      );
      res.json({ order: updated });
    } catch (error) {
      console.error('Update shop order failed:', error);
      res.status(500).json({ error: 'Unable to update shop order.' });
    }
  });

  app.delete('/api/admin/shop/orders/:id', requireAuth, requirePermission('manageRequests'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid order ID.' });
      const [existing] = await db.select().from(shopOrders).where(eq(shopOrders.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Shop order not found.' });
      await db.delete(shopOrders).where(eq(shopOrders.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_shop_order', 'shop_order', existing.orderNo, existing.customerName);
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete shop order failed:', error);
      res.status(500).json({ error: 'Unable to delete shop order.' });
    }
  });

  // =========================================================================
  // ADMIN NOTICE MARQUEE FULL MANAGEMENT API
  // =========================================================================

  // Admin Notice Marquee CRUD
  app.get('/api/admin/marquee-notices', requireAuth, requirePermission('manageContent'), async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(marqueeNotices)
        .orderBy(asc(marqueeNotices.sortOrder), asc(marqueeNotices.id));
      res.json({ marqueeNotices: rows });
    } catch (error) {
      console.error('Admin marquee fetch failed:', error);
      res.status(500).json({ error: 'Unable to load marquee notices.' });
    }
  });

  app.post('/api/admin/marquee-notices', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const titleEn = String(b.titleEn || '').trim().slice(0, 280);
      const titleNe = String(b.titleNe || titleEn).trim().slice(0, 280);
      if (!titleEn) return res.status(400).json({ error: 'Notice text (English) is required.' });
      const linkUrl = String(b.linkUrl || '/').trim().slice(0, 200);
      const safeLink = linkUrl.startsWith('/') ? linkUrl : sanitizeSafeUrl(linkUrl) || '/';

      const [created] = await db
        .insert(marqueeNotices)
        .values({
          titleEn,
          titleNe,
          serviceCategory: String(b.serviceCategory || 'general').trim().slice(0, 50),
          linkUrl: safeLink,
          highlightColor: sanitizeHexColor(b.highlightColor, '#159447'),
          sortOrder: Number(b.sortOrder || 1),
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_marquee_notice', 'marquee_notice', String(created.id), titleEn);
      res.status(201).json({ notice: created });
    } catch (error) {
      console.error('Create marquee notice failed:', error);
      res.status(500).json({ error: 'Unable to create marquee notice.' });
    }
  });

  app.patch('/api/admin/marquee-notices/:id', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid notice ID.' });
      const b = req.body || {};
      const updates: Partial<typeof marqueeNotices.$inferInsert> = { updatedAt: new Date() };
      if (typeof b.titleEn === 'string') updates.titleEn = b.titleEn.trim().slice(0, 280);
      if (typeof b.titleNe === 'string') updates.titleNe = b.titleNe.trim().slice(0, 280);
      if (typeof b.serviceCategory === 'string') updates.serviceCategory = b.serviceCategory.trim().slice(0, 50);
      if (typeof b.linkUrl === 'string') {
        const l = b.linkUrl.trim().slice(0, 200);
        updates.linkUrl = l.startsWith('/') ? l : sanitizeSafeUrl(l) || '/';
      }
      if (typeof b.highlightColor === 'string') updates.highlightColor = sanitizeHexColor(b.highlightColor, '#159447');
      if (b.sortOrder !== undefined) updates.sortOrder = Number(b.sortOrder);
      if (b.isActive !== undefined) updates.isActive = Boolean(b.isActive);

      const [updated] = await db.update(marqueeNotices).set(updates).where(eq(marqueeNotices.id, id)).returning();
      if (!updated) return res.status(404).json({ error: 'Marquee notice not found.' });
      res.json({ notice: updated });
    } catch (error) {
      console.error('Update marquee notice failed:', error);
      res.status(500).json({ error: 'Unable to update marquee notice.' });
    }
  });

  app.delete('/api/admin/marquee-notices/:id', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid notice ID.' });
      await db.delete(marqueeNotices).where(eq(marqueeNotices.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_marquee_notice', 'marquee_notice', String(id), 'Deleted marquee notice');
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete marquee notice failed:', error);
      res.status(500).json({ error: 'Unable to delete marquee notice.' });
    }
  });

  // =========================================================================
  // ADMIN HERO CAROUSEL PHOTOS FULL MANAGEMENT API
  // =========================================================================

  app.get('/api/admin/hero-photos', requireAuth, requirePermission('manageContent'), async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(heroCarouselPhotos)
        .orderBy(asc(heroCarouselPhotos.sortOrder), asc(heroCarouselPhotos.id));
      res.json({ photos: rows });
    } catch (error) {
      console.error('Admin hero photos fetch failed:', error);
      res.status(500).json({ error: 'Unable to load hero carousel photos.' });
    }
  });

  app.post(
    '/api/admin/hero-photos/upload',
    requireAuth,
    requirePermission('manageContent'),
    mediaUpload.single('file'),
    (req: AuthRequest, res) => {
      if (!req.file) return res.status(400).json({ error: 'No image selected.' });
      return res.status(201).json({
        imageUrl: `/api/media/${req.file.filename}`,
        fileName: req.file.originalname,
      });
    }
  );

  app.post('/api/admin/hero-photos', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const titleEn = String(b.titleEn || '').trim().slice(0, 180);
      const titleNe = String(b.titleNe || titleEn).trim().slice(0, 180);
      const safeImg = sanitizeSafeUrl(String(b.imageUrl || ''));
      if (!titleEn || !safeImg) {
        return res.status(400).json({ error: 'Photo title and a valid image URL or uploaded image are required.' });
      }

      const [created] = await db
        .insert(heroCarouselPhotos)
        .values({
          titleEn,
          titleNe,
          subtitleEn: String(b.subtitleEn || '').trim().slice(0, 320),
          subtitleNe: String(b.subtitleNe || b.subtitleEn || '').trim().slice(0, 320),
          badgeEn: String(b.badgeEn || '').trim().slice(0, 60),
          badgeNe: String(b.badgeNe || b.badgeEn || '').trim().slice(0, 60),
          imageUrl: safeImg,
          linkUrl: sanitizeNavTarget(String(b.linkUrl || '/services'), '/services'),
          sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 1,
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_hero_photo', 'hero_carousel_photo', String(created.id), titleEn);
      res.status(201).json({ photo: created });
    } catch (error) {
      console.error('Create hero photo failed:', error);
      res.status(500).json({ error: 'Unable to create hero carousel photo.' });
    }
  });

  app.patch('/api/admin/hero-photos/:id', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid photo ID.' });
      const b = req.body || {};
      const updates: Partial<typeof heroCarouselPhotos.$inferInsert> = { updatedAt: new Date() };

      if (typeof b.titleEn === 'string' && b.titleEn.trim()) updates.titleEn = b.titleEn.trim().slice(0, 180);
      if (typeof b.titleNe === 'string') updates.titleNe = b.titleNe.trim().slice(0, 180);
      if (typeof b.subtitleEn === 'string') updates.subtitleEn = b.subtitleEn.trim().slice(0, 320);
      if (typeof b.subtitleNe === 'string') updates.subtitleNe = b.subtitleNe.trim().slice(0, 320);
      if (typeof b.badgeEn === 'string') updates.badgeEn = b.badgeEn.trim().slice(0, 60);
      if (typeof b.badgeNe === 'string') updates.badgeNe = b.badgeNe.trim().slice(0, 60);
      if (typeof b.imageUrl === 'string' && b.imageUrl.trim()) {
        const safeImg = sanitizeSafeUrl(b.imageUrl);
        if (!safeImg) return res.status(400).json({ error: 'Invalid photo image URL.' });
        updates.imageUrl = safeImg;
      }
      if (typeof b.linkUrl === 'string') {
        updates.linkUrl = sanitizeNavTarget(b.linkUrl, '/services');
      }
      if (b.sortOrder !== undefined && Number.isFinite(Number(b.sortOrder))) {
        updates.sortOrder = Number(b.sortOrder);
      }
      if (b.isActive !== undefined) {
        updates.isActive = Boolean(b.isActive);
      }

      const [updated] = await db
        .update(heroCarouselPhotos)
        .set(updates)
        .where(eq(heroCarouselPhotos.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Hero carousel photo not found.' });

      await logAudit(req.profile!.uid, req.profile!.email, 'update_hero_photo', 'hero_carousel_photo', String(id), updated.titleEn);
      res.json({ photo: updated });
    } catch (error) {
      console.error('Update hero photo failed:', error);
      res.status(500).json({ error: 'Unable to update hero carousel photo.' });
    }
  });

  app.delete('/api/admin/hero-photos/:id', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid photo ID.' });
      const [existing] = await db.select().from(heroCarouselPhotos).where(eq(heroCarouselPhotos.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Hero carousel photo not found.' });
      await db.delete(heroCarouselPhotos).where(eq(heroCarouselPhotos.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_hero_photo', 'hero_carousel_photo', String(id), existing.titleEn);
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete hero photo failed:', error);
      res.status(500).json({ error: 'Unable to delete hero carousel photo.' });
    }
  });

  // =========================================================================
  // BUSINESS NEAR ME — PUBLIC, BUSINESS OWNER & FULL ADMIN CMS APIS
  // =========================================================================

  async function canManageBusinessContent(profile: AuthProfile | undefined): Promise<boolean> {
    if (!profile) return false;
    if (profile.role === 'super_admin') return true;
    if (profile.role === 'customer') return false;
    try {
      const [settings] = await db.select().from(siteSettings).limit(1);
      const parsed: Partial<PermissionsMap> = settings?.permissionsJson
        ? JSON.parse(settings.permissionsJson)
        : {};
      const rolePerms = {
        ...DEFAULT_PERMISSIONS_MAP[profile.role],
        ...(parsed[profile.role] || {}),
      };
      return Boolean(rolePerms.manageContent || rolePerms.manageServices);
    } catch {
      return Boolean(DEFAULT_PERMISSIONS_MAP[profile.role]?.manageContent);
    }
  }

  // Public filtered list of local businesses + offerings
  app.get('/api/businesses', async (req, res) => {
    try {
      await ensureSeeded();
      const category = String(req.query.category || '').trim();
      const q = String(req.query.q || '').trim().toLowerCase();
      const provinceId = req.query.provinceId ? Number(req.query.provinceId) : null;
      const districtId = req.query.districtId ? Number(req.query.districtId) : null;

      const [cats, bizRows, offeringRows] = await Promise.all([
        db
          .select()
          .from(businessCategories)
          .where(eq(businessCategories.isActive, true))
          .orderBy(asc(businessCategories.sortOrder), asc(businessCategories.id)),
        db
          .select()
          .from(localBusinesses)
          .where(eq(localBusinesses.isActive, true))
          .orderBy(desc(localBusinesses.isVerified), desc(localBusinesses.isFeaturedOnHome), desc(localBusinesses.id)),
        db
          .select()
          .from(businessOfferings)
          .where(eq(businessOfferings.isActive, true))
          .orderBy(desc(businessOfferings.isFeatured), asc(businessOfferings.sortOrder), desc(businessOfferings.id)),
      ]);

      const filteredBiz = bizRows.filter((b) => {
        if (category && b.categorySlug !== category) return false;
        if (provinceId && b.provinceId !== provinceId) return false;
        if (districtId && b.districtId !== districtId) return false;
        if (q) {
          const matchingOfferings = offeringRows.some(
            (o) =>
              o.businessId === b.id &&
              `${o.titleEn} ${o.titleNe} ${o.descriptionEn}`.toLowerCase().includes(q)
          );
          const haystack =
            `${b.businessNameEn} ${b.businessNameNe} ${b.taglineEn} ${b.streetAddress} ${b.municipalityName} ${b.landmark} ${b.categorySlug}`.toLowerCase();
          if (!haystack.includes(q) && !matchingOfferings) return false;
        }
        return true;
      });

      res.json({
        categories: cats,
        businesses: filteredBiz,
        offerings: offeringRows,
      });
    } catch (error) {
      console.error('Public businesses list failed:', error);
      res.status(500).json({ error: 'Unable to load local businesses.' });
    }
  });

  // Public single business detail + offerings
  app.get('/api/businesses/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const slug = String(req.params.slug || '').trim();
      const [biz] = await db
        .select()
        .from(localBusinesses)
        .where(and(eq(localBusinesses.slug, slug), eq(localBusinesses.isActive, true)))
        .limit(1);
      if (!biz) return res.status(404).json({ error: 'Business not found.' });

      const offerings = await db
        .select()
        .from(businessOfferings)
        .where(and(eq(businessOfferings.businessId, biz.id), eq(businessOfferings.isActive, true)))
        .orderBy(desc(businessOfferings.isFeatured), asc(businessOfferings.sortOrder), desc(businessOfferings.id));

      res.json({ business: biz, offerings });
    } catch (error) {
      console.error('Business detail failed:', error);
      res.status(500).json({ error: 'Unable to load business profile.' });
    }
  });

  // Follow / Unfollow a Local Shop
  app.post('/api/businesses/:id/follow', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSocialSchema();
      const businessId = Number(req.params.id);
      if (!Number.isInteger(businessId) || businessId <= 0) {
        return res.status(400).json({ error: 'Invalid business ID.' });
      }
      const [biz] = await db
        .select()
        .from(localBusinesses)
        .where(and(eq(localBusinesses.id, businessId), eq(localBusinesses.isActive, true)))
        .limit(1);
      if (!biz) return res.status(404).json({ error: 'Business not found.' });

      const [existing] = await db
        .select()
        .from(businessFollowers)
        .where(and(eq(businessFollowers.businessId, businessId), eq(businessFollowers.userUid, req.profile!.uid)))
        .limit(1);

      let following = false;
      if (existing) {
        await db.delete(businessFollowers).where(eq(businessFollowers.id, existing.id));
        following = false;
      } else {
        await db.insert(businessFollowers).values({ businessId, userUid: req.profile!.uid });
        following = true;
      }

      const countRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(businessFollowers)
        .where(eq(businessFollowers.businessId, businessId));

      res.json({ following, followersCount: countRes[0]?.count ?? 0, businessId });
    } catch (error) {
      console.error('Business follow toggle failed:', error);
      res.status(500).json({ error: 'Unable to update shop follow.' });
    }
  });

  // Public/Customer Inquiry or Direct Service/Product Request to a Local Business
  app.post('/api/businesses/:id/inquire', optionalAuth, rateLimit(30, 60_000), async (req: AuthRequest, res) => {
    try {
      const businessId = Number(req.params.id);
      if (!Number.isInteger(businessId) || businessId <= 0) {
        return res.status(400).json({ error: 'Invalid business ID.' });
      }
      const [biz] = await db
        .select()
        .from(localBusinesses)
        .where(and(eq(localBusinesses.id, businessId), eq(localBusinesses.isActive, true)))
        .limit(1);
      if (!biz) return res.status(404).json({ error: 'Business not found.' });

      const b = req.body || {};
      const customerName = String(b.customerName || req.profile?.fullName || '').trim().slice(0, 120);
      const customerPhone = String(b.customerPhone || req.profile?.phone || '').trim().slice(0, 40);
      if (!customerName || !customerPhone) {
        return res.status(400).json({ error: 'Customer name and phone number are required.' });
      }

      const offeringId = b.offeringId ? Number(b.offeringId) : null;
      const qtyRaw = Number(b.quantity || 1);
      const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.min(Math.round(qtyRaw), 999) : 1;
      const referenceNo = generateRefNo('NS-BIZ');

      const [created] = await db
        .insert(businessInquiries)
        .values({
          referenceNo,
          businessId,
          offeringId: offeringId && Number.isInteger(offeringId) ? offeringId : null,
          userUid: req.profile?.uid || '',
          customerName,
          customerPhone,
          customerEmail: String(b.customerEmail || req.profile?.email || '').trim().slice(0, 140),
          customerAddress: String(b.customerAddress || req.profile?.address || '').trim().slice(0, 240),
          quantity,
          message: String(b.message || '').trim().slice(0, 1000),
          status: 'pending',
        })
        .returning();

      if (biz.ownerUid && !biz.ownerUid.startsWith('seed:')) {
        await db.insert(notifications).values({
          userUid: biz.ownerUid,
          titleEn: `New Inquiry for ${biz.businessNameEn}`,
          titleNe: `${biz.businessNameNe} को लागि नयाँ ग्राहक अनुरोध`,
          messageEn: `${customerName} (${customerPhone}) sent inquiry ${referenceNo}.`,
          messageNe: `${customerName} (${customerPhone}) ले अनुरोध ${referenceNo} पठाउनुभएको छ।`,
          type: 'business',
          linkUrl: '/dashboard/business',
          isRead: false,
        });
      }

      res.status(201).json({ inquiry: created });
    } catch (error) {
      console.error('Business inquiry failed:', error);
      res.status(500).json({ error: 'Unable to submit business inquiry.' });
    }
  });

  // Signed-in User Image Upload for Business Logo / Cover / Product Photo
  app.post(
    '/api/businesses/upload',
    requireAuth,
    mediaUpload.single('file'),
    (req: AuthRequest, res) => {
      if (!req.file) return res.status(400).json({ error: 'No image selected.' });
      return res.status(201).json({
        imageUrl: `/api/media/${req.file.filename}`,
        fileName: req.file.originalname,
      });
    }
  );

  // Logged-in User's Own Businesses, Offerings & Incoming Inquiries
  app.get('/api/me/businesses', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const uid = req.profile!.uid;
      const myBusinesses = await db
        .select()
        .from(localBusinesses)
        .where(eq(localBusinesses.ownerUid, uid))
        .orderBy(desc(localBusinesses.id));

      const bizIds = myBusinesses.map((b) => b.id);
      let myOfferings: (typeof businessOfferings.$inferSelect)[] = [];
      let myInquiries: (typeof businessInquiries.$inferSelect)[] = [];

      if (bizIds.length > 0) {
        [myOfferings, myInquiries] = await Promise.all([
          db
            .select()
            .from(businessOfferings)
            .where(inArray(businessOfferings.businessId, bizIds))
            .orderBy(asc(businessOfferings.sortOrder), desc(businessOfferings.id)),
          db
            .select()
            .from(businessInquiries)
            .where(inArray(businessInquiries.businessId, bizIds))
            .orderBy(desc(businessInquiries.createdAt)),
        ]);
      }

      res.json({
        businesses: myBusinesses,
        offerings: myOfferings,
        inquiries: myInquiries,
      });
    } catch (error) {
      console.error('My businesses load failed:', error);
      res.status(500).json({ error: 'Unable to load your business profiles.' });
    }
  });

  // Create New Business Profile (Any Signed-In User or Admin)
  app.post('/api/businesses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const businessNameEn = String(b.businessNameEn || '').trim().slice(0, 180);
      const businessNameNe = String(b.businessNameNe || businessNameEn).trim().slice(0, 180);
      const categorySlug = String(b.categorySlug || '').trim().slice(0, 80);
      const streetAddress = String(b.streetAddress || '').trim().slice(0, 240);
      const phone = String(b.phone || req.profile?.phone || '').trim().slice(0, 40);

      if (!businessNameEn || !categorySlug || !streetAddress || !phone) {
        return res.status(400).json({
          error: 'Business name, category, street address, and phone number are required.',
        });
      }

      const isAdmin = await canManageBusinessContent(req.profile);
      const baseSlug = businessNameEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 64) || 'local-business';
      const uniqueSuffix = crypto.randomBytes(2).toString('hex');
      const slug = `${baseSlug}-${uniqueSuffix}`;

      const safeLogo = sanitizeSafeUrl(b.logoUrl);
      const safeCover = sanitizeSafeUrl(b.coverImageUrl) || safeLogo;

      const [createdBiz] = await db
        .insert(localBusinesses)
        .values({
          slug,
          ownerUid: req.profile!.uid,
          ownerName: String(b.ownerName || req.profile!.fullName || req.profile!.email).trim().slice(0, 120),
          categorySlug,
          businessNameEn,
          businessNameNe,
          taglineEn: String(b.taglineEn || '').trim().slice(0, 220),
          taglineNe: String(b.taglineNe || b.taglineEn || '').trim().slice(0, 220),
          descriptionEn: String(b.descriptionEn || '').trim().slice(0, 2500),
          descriptionNe: String(b.descriptionNe || b.descriptionEn || '').trim().slice(0, 2500),
          provinceId: b.provinceId ? Number(b.provinceId) : null,
          districtId: b.districtId ? Number(b.districtId) : null,
          municipalityName: String(b.municipalityName || '').trim().slice(0, 120),
          wardNo: String(b.wardNo || '').trim().slice(0, 20),
          streetAddress,
          landmark: String(b.landmark || '').trim().slice(0, 160),
          latitude: String(b.latitude || '').trim().slice(0, 40),
          longitude: String(b.longitude || '').trim().slice(0, 40),
          phone,
          whatsapp: String(b.whatsapp || phone).trim().slice(0, 40),
          email: String(b.email || req.profile?.email || '').trim().slice(0, 140),
          website: sanitizeSafeUrl(b.website),
          openingHours: String(b.openingHours || 'Sun–Fri, 08:00–20:00').trim().slice(0, 120),
          logoUrl: safeLogo,
          coverImageUrl: safeCover,
          deliveryAvailable: Boolean(b.deliveryAvailable),
          homeServiceAvailable: Boolean(b.homeServiceAvailable),
          isVerified: isAdmin ? Boolean(b.isVerified) : false,
          isFeaturedOnHome: isAdmin
            ? (b.isFeaturedOnHome === undefined ? true : Boolean(b.isFeaturedOnHome))
            : true,
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
        })
        .returning();

      // Optional initial offerings passed during creation
      const createdOfferings: (typeof businessOfferings.$inferSelect)[] = [];
      if (Array.isArray(b.offerings)) {
        for (let idx = 0; idx < Math.min(b.offerings.length, 15); idx++) {
          const item = b.offerings[idx] || {};
          const titleEn = String(item.titleEn || '').trim().slice(0, 180);
          if (!titleEn) continue;
          const priceNpr = Math.max(0, Math.round(Number(item.priceNpr) || 0));
          const originalPriceNpr = Math.max(0, Math.round(Number(item.originalPriceNpr) || 0));
          const [insOff] = await db
            .insert(businessOfferings)
            .values({
              businessId: createdBiz.id,
              offeringType: item.offeringType === 'service' ? 'service' : 'product',
              categorySlug: String(item.categorySlug || categorySlug).trim().slice(0, 80),
              titleEn,
              titleNe: String(item.titleNe || titleEn).trim().slice(0, 180),
              descriptionEn: String(item.descriptionEn || '').trim().slice(0, 1000),
              descriptionNe: String(item.descriptionNe || item.descriptionEn || '').trim().slice(0, 1000),
              priceNpr,
              originalPriceNpr,
              unitLabel: String(item.unitLabel || 'Per Item').trim().slice(0, 60),
              stockOrAvailability: String(item.stockOrAvailability || 'Available').trim().slice(0, 60),
              imageUrl: sanitizeSafeUrl(item.imageUrl) || safeCover,
              isFeatured: Boolean(item.isFeatured),
              isActive: true,
              sortOrder: idx + 1,
            })
            .returning();
          createdOfferings.push(insOff);
        }
      }

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'create_local_business',
        'local_business',
        String(createdBiz.id),
        createdBiz.businessNameEn
      );
      res.status(201).json({ business: createdBiz, offerings: createdOfferings });
    } catch (error) {
      console.error('Create local business failed:', error);
      res.status(500).json({ error: 'Unable to create business profile.' });
    }
  });

  // Update Business Profile (Owner OR Admin)
  app.patch('/api/businesses/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid business ID.' });

      const [existing] = await db.select().from(localBusinesses).where(eq(localBusinesses.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Business not found.' });

      const isAdmin = await canManageBusinessContent(req.profile);
      if (existing.ownerUid !== req.profile!.uid && !isAdmin) {
        return res.status(403).json({ error: 'You do not have permission to edit this business.' });
      }

      const b = req.body || {};
      const updates: Partial<typeof localBusinesses.$inferInsert> = { updatedAt: new Date() };

      if (typeof b.ownerName === 'string') updates.ownerName = b.ownerName.trim().slice(0, 120);
      if (typeof b.categorySlug === 'string' && b.categorySlug.trim()) updates.categorySlug = b.categorySlug.trim().slice(0, 80);
      if (typeof b.businessNameEn === 'string' && b.businessNameEn.trim()) updates.businessNameEn = b.businessNameEn.trim().slice(0, 180);
      if (typeof b.businessNameNe === 'string') updates.businessNameNe = b.businessNameNe.trim().slice(0, 180);
      if (typeof b.taglineEn === 'string') updates.taglineEn = b.taglineEn.trim().slice(0, 220);
      if (typeof b.taglineNe === 'string') updates.taglineNe = b.taglineNe.trim().slice(0, 220);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.trim().slice(0, 2500);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.trim().slice(0, 2500);
      if (b.provinceId !== undefined) updates.provinceId = b.provinceId ? Number(b.provinceId) : null;
      if (b.districtId !== undefined) updates.districtId = b.districtId ? Number(b.districtId) : null;
      if (typeof b.municipalityName === 'string') updates.municipalityName = b.municipalityName.trim().slice(0, 120);
      if (typeof b.wardNo === 'string') updates.wardNo = b.wardNo.trim().slice(0, 20);
      if (typeof b.streetAddress === 'string' && b.streetAddress.trim()) updates.streetAddress = b.streetAddress.trim().slice(0, 240);
      if (typeof b.landmark === 'string') updates.landmark = b.landmark.trim().slice(0, 160);
      if (typeof b.latitude === 'string') updates.latitude = b.latitude.trim().slice(0, 40);
      if (typeof b.longitude === 'string') updates.longitude = b.longitude.trim().slice(0, 40);
      if (typeof b.phone === 'string' && b.phone.trim()) updates.phone = b.phone.trim().slice(0, 40);
      if (typeof b.whatsapp === 'string') updates.whatsapp = b.whatsapp.trim().slice(0, 40);
      if (typeof b.email === 'string') updates.email = b.email.trim().slice(0, 140);
      if (typeof b.website === 'string') updates.website = sanitizeSafeUrl(b.website);
      if (typeof b.openingHours === 'string') updates.openingHours = b.openingHours.trim().slice(0, 120);
      if (typeof b.logoUrl === 'string') updates.logoUrl = sanitizeSafeUrl(b.logoUrl);
      if (typeof b.coverImageUrl === 'string') updates.coverImageUrl = sanitizeSafeUrl(b.coverImageUrl);
      if (b.deliveryAvailable !== undefined) updates.deliveryAvailable = Boolean(b.deliveryAvailable);
      if (b.homeServiceAvailable !== undefined) updates.homeServiceAvailable = Boolean(b.homeServiceAvailable);
      if (b.isActive !== undefined) updates.isActive = Boolean(b.isActive);

      if (isAdmin) {
        if (b.isVerified !== undefined) updates.isVerified = Boolean(b.isVerified);
        if (b.isFeaturedOnHome !== undefined) updates.isFeaturedOnHome = Boolean(b.isFeaturedOnHome);
      }

      const [updated] = await db
        .update(localBusinesses)
        .set(updates)
        .where(eq(localBusinesses.id, id))
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'update_local_business', 'local_business', String(id), updated.businessNameEn);
      res.json({ business: updated });
    } catch (error) {
      console.error('Update local business failed:', error);
      res.status(500).json({ error: 'Unable to update business profile.' });
    }
  });

  // Delete Business Profile (Owner OR Admin)
  app.delete('/api/businesses/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid business ID.' });

      const [existing] = await db.select().from(localBusinesses).where(eq(localBusinesses.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Business not found.' });

      const isAdmin = await canManageBusinessContent(req.profile);
      if (existing.ownerUid !== req.profile!.uid && !isAdmin) {
        return res.status(403).json({ error: 'You do not have permission to delete this business.' });
      }

      await db.delete(localBusinesses).where(eq(localBusinesses.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_local_business', 'local_business', String(id), existing.businessNameEn);
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete local business failed:', error);
      res.status(500).json({ error: 'Unable to delete business.' });
    }
  });

  // Add Product or Service to a Business (Owner OR Admin)
  app.post('/api/businesses/:id/offerings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const businessId = Number(req.params.id);
      if (!Number.isInteger(businessId) || businessId <= 0) return res.status(400).json({ error: 'Invalid business ID.' });

      const [biz] = await db.select().from(localBusinesses).where(eq(localBusinesses.id, businessId)).limit(1);
      if (!biz) return res.status(404).json({ error: 'Business not found.' });

      const isAdmin = await canManageBusinessContent(req.profile);
      if (biz.ownerUid !== req.profile!.uid && !isAdmin) {
        return res.status(403).json({ error: 'You do not have permission to add products/services to this business.' });
      }

      const b = req.body || {};
      const titleEn = String(b.titleEn || '').trim().slice(0, 180);
      if (!titleEn) return res.status(400).json({ error: 'Product or service title is required.' });

      const priceNpr = Math.max(0, Math.round(Number(b.priceNpr) || 0));
      const originalPriceNpr = Math.max(0, Math.round(Number(b.originalPriceNpr) || 0));

      const [created] = await db
        .insert(businessOfferings)
        .values({
          businessId,
          offeringType: b.offeringType === 'service' ? 'service' : 'product',
          categorySlug: String(b.categorySlug || biz.categorySlug).trim().slice(0, 80),
          titleEn,
          titleNe: String(b.titleNe || titleEn).trim().slice(0, 180),
          descriptionEn: String(b.descriptionEn || '').trim().slice(0, 1000),
          descriptionNe: String(b.descriptionNe || b.descriptionEn || '').trim().slice(0, 1000),
          priceNpr,
          originalPriceNpr,
          unitLabel: String(b.unitLabel || 'Per Item').trim().slice(0, 60),
          stockOrAvailability: String(b.stockOrAvailability || 'Available').trim().slice(0, 60),
          imageUrl: sanitizeSafeUrl(b.imageUrl) || biz.coverImageUrl || biz.logoUrl,
          isFeatured: Boolean(b.isFeatured),
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
          sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 1,
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_business_offering', 'business_offering', String(created.id), titleEn);
      res.status(201).json({ offering: created });
    } catch (error) {
      console.error('Create business offering failed:', error);
      res.status(500).json({ error: 'Unable to add business product or service.' });
    }
  });

  // Update Product/Service Price or Details (Owner OR Admin)
  app.patch('/api/business-offerings/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid item ID.' });

      const [existing] = await db.select().from(businessOfferings).where(eq(businessOfferings.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Item not found.' });

      const [parentBiz] = await db
        .select()
        .from(localBusinesses)
        .where(eq(localBusinesses.id, existing.businessId))
        .limit(1);
      const isAdmin = await canManageBusinessContent(req.profile);
      if (!parentBiz || (parentBiz.ownerUid !== req.profile!.uid && !isAdmin)) {
        return res.status(403).json({ error: 'Permission denied for this item.' });
      }

      const b = req.body || {};
      const updates: Partial<typeof businessOfferings.$inferInsert> = { updatedAt: new Date() };
      if (b.offeringType === 'service' || b.offeringType === 'product') updates.offeringType = b.offeringType;
      if (typeof b.categorySlug === 'string' && b.categorySlug.trim()) updates.categorySlug = b.categorySlug.trim().slice(0, 80);
      if (typeof b.titleEn === 'string' && b.titleEn.trim()) updates.titleEn = b.titleEn.trim().slice(0, 180);
      if (typeof b.titleNe === 'string') updates.titleNe = b.titleNe.trim().slice(0, 180);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.trim().slice(0, 1000);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.trim().slice(0, 1000);
      if (b.priceNpr !== undefined && Number.isFinite(Number(b.priceNpr))) updates.priceNpr = Math.max(0, Math.round(Number(b.priceNpr)));
      if (b.originalPriceNpr !== undefined && Number.isFinite(Number(b.originalPriceNpr))) updates.originalPriceNpr = Math.max(0, Math.round(Number(b.originalPriceNpr)));
      if (typeof b.unitLabel === 'string') updates.unitLabel = b.unitLabel.trim().slice(0, 60);
      if (typeof b.stockOrAvailability === 'string') updates.stockOrAvailability = b.stockOrAvailability.trim().slice(0, 60);
      if (typeof b.imageUrl === 'string') updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (b.isFeatured !== undefined) updates.isFeatured = Boolean(b.isFeatured);
      if (b.isActive !== undefined) updates.isActive = Boolean(b.isActive);
      if (b.sortOrder !== undefined && Number.isFinite(Number(b.sortOrder))) updates.sortOrder = Number(b.sortOrder);

      const [updated] = await db
        .update(businessOfferings)
        .set(updates)
        .where(eq(businessOfferings.id, id))
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'update_business_offering', 'business_offering', String(id), updated.titleEn);
      res.json({ offering: updated });
    } catch (error) {
      console.error('Update business offering failed:', error);
      res.status(500).json({ error: 'Unable to update item.' });
    }
  });

  // Delete Product/Service (Owner OR Admin)
  app.delete('/api/business-offerings/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid item ID.' });

      const [existing] = await db.select().from(businessOfferings).where(eq(businessOfferings.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Item not found.' });

      const [parentBiz] = await db
        .select()
        .from(localBusinesses)
        .where(eq(localBusinesses.id, existing.businessId))
        .limit(1);
      const isAdmin = await canManageBusinessContent(req.profile);
      if (!parentBiz || (parentBiz.ownerUid !== req.profile!.uid && !isAdmin)) {
        return res.status(403).json({ error: 'Permission denied for this item.' });
      }

      await db.delete(businessOfferings).where(eq(businessOfferings.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_business_offering', 'business_offering', String(id), existing.titleEn);
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete business offering failed:', error);
      res.status(500).json({ error: 'Unable to delete item.' });
    }
  });

  // Update Inquiry Status (Owner OR Admin)
  app.patch('/api/business-inquiries/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid inquiry ID.' });

      const [existing] = await db.select().from(businessInquiries).where(eq(businessInquiries.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Inquiry not found.' });

      const [parentBiz] = await db
        .select()
        .from(localBusinesses)
        .where(eq(localBusinesses.id, existing.businessId))
        .limit(1);
      const isAdmin = await canManageBusinessContent(req.profile);
      if (!parentBiz || (parentBiz.ownerUid !== req.profile!.uid && !isAdmin)) {
        return res.status(403).json({ error: 'Permission denied.' });
      }

      const b = req.body || {};
      const updates: Partial<typeof businessInquiries.$inferInsert> = { updatedAt: new Date() };
      if (typeof b.status === 'string' && ['pending', 'contacted', 'completed', 'cancelled'].includes(b.status)) {
        updates.status = b.status;
      }
      if (typeof b.ownerNotes === 'string') {
        updates.ownerNotes = b.ownerNotes.trim().slice(0, 600);
      }

      const [updated] = await db
        .update(businessInquiries)
        .set(updates)
        .where(eq(businessInquiries.id, id))
        .returning();
      res.json({ inquiry: updated });
    } catch (error) {
      console.error('Update business inquiry failed:', error);
      res.status(500).json({ error: 'Unable to update inquiry.' });
    }
  });

  // Full Admin CMS Overview for Business Near Me
  app.get('/api/admin/business-near-me', requireAuth, requirePermission('manageContent'), async (_req, res) => {
    try {
      await ensureSeeded();
      const [categories, businesses, offerings, inquiries] = await Promise.all([
        db.select().from(businessCategories).orderBy(asc(businessCategories.sortOrder), asc(businessCategories.id)),
        db.select().from(localBusinesses).orderBy(desc(localBusinesses.id)),
        db.select().from(businessOfferings).orderBy(desc(businessOfferings.id)),
        db.select().from(businessInquiries).orderBy(desc(businessInquiries.createdAt)),
      ]);
      res.json({ categories, businesses, offerings, inquiries });
    } catch (error) {
      console.error('Admin business overview failed:', error);
      res.status(500).json({ error: 'Unable to load Business Near Me admin data.' });
    }
  });

  // Admin Business Category CRUD
  app.post('/api/admin/business-categories', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const nameEn = String(b.nameEn || '').trim().slice(0, 140);
      const nameNe = String(b.nameNe || nameEn).trim().slice(0, 140);
      const slug = String(b.slug || nameEn)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
      if (!nameEn || !slug) return res.status(400).json({ error: 'Category name and slug are required.' });

      const [created] = await db
        .insert(businessCategories)
        .values({
          slug,
          nameEn,
          nameNe,
          descriptionEn: String(b.descriptionEn || '').trim().slice(0, 320),
          descriptionNe: String(b.descriptionNe || b.descriptionEn || '').trim().slice(0, 320),
          icon: String(b.icon || 'Store').trim().slice(0, 40),
          accentColor: sanitizeHexColor(b.accentColor, '#EA580C'),
          imageUrl: sanitizeSafeUrl(b.imageUrl),
          sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 1,
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_business_category', 'business_category', String(created.id), nameEn);
      res.status(201).json({ category: created });
    } catch (error) {
      console.error('Create business category failed:', error);
      res.status(500).json({ error: 'Unable to create business category (slug may already exist).' });
    }
  });

  app.patch('/api/admin/business-categories/:id', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID.' });
      const b = req.body || {};
      const updates: Partial<typeof businessCategories.$inferInsert> = { updatedAt: new Date() };
      if (typeof b.nameEn === 'string' && b.nameEn.trim()) updates.nameEn = b.nameEn.trim().slice(0, 140);
      if (typeof b.nameNe === 'string') updates.nameNe = b.nameNe.trim().slice(0, 140);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.trim().slice(0, 320);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.trim().slice(0, 320);
      if (typeof b.icon === 'string') updates.icon = b.icon.trim().slice(0, 40);
      if (typeof b.accentColor === 'string') updates.accentColor = sanitizeHexColor(b.accentColor, '#EA580C');
      if (typeof b.imageUrl === 'string') updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (b.sortOrder !== undefined && Number.isFinite(Number(b.sortOrder))) updates.sortOrder = Number(b.sortOrder);
      if (b.isActive !== undefined) updates.isActive = Boolean(b.isActive);

      const [updated] = await db
        .update(businessCategories)
        .set(updates)
        .where(eq(businessCategories.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Business category not found.' });

      await logAudit(req.profile!.uid, req.profile!.email, 'update_business_category', 'business_category', String(id), updated.nameEn);
      res.json({ category: updated });
    } catch (error) {
      console.error('Update business category failed:', error);
      res.status(500).json({ error: 'Unable to update business category.' });
    }
  });

  app.delete('/api/admin/business-categories/:id', requireAuth, requirePermission('manageContent'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID.' });
      await db.delete(businessCategories).where(eq(businessCategories.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_business_category', 'business_category', String(id), 'Deleted business category');
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete business category failed:', error);
      res.status(500).json({ error: 'Unable to delete business category.' });
    }
  });

  // ==================== LOCAL SERVICES MARKETPLACE & REGISTRATION API ====================
  // Public Local Service Categories & Active Services Directory (Cameraman, Scorpio, EV Gadi, Electrician, Plumber, etc.)
  app.get('/api/local-services', async (req, res) => {
    try {
      await ensureSeeded();
      const q = String(req.query.q || '').trim().toLowerCase();
      const category = String(req.query.category || '').trim();
      const provinceId = req.query.provinceId ? Number(req.query.provinceId) : null;
      const districtId = req.query.districtId ? Number(req.query.districtId) : null;

      const [cats, rows] = await Promise.all([
        db
          .select()
          .from(localServiceCategories)
          .where(eq(localServiceCategories.isActive, true))
          .orderBy(asc(localServiceCategories.sortOrder), asc(localServiceCategories.id)),
        db
          .select()
          .from(localServices)
          .where(eq(localServices.isActive, true))
          .orderBy(desc(localServices.isFeatured), asc(localServices.sortOrder), desc(localServices.id)),
      ]);

      const filtered = rows.filter((s) => {
        if (category && category !== 'all' && s.categorySlug !== category) return false;
        if (provinceId && s.provinceId !== provinceId) return false;
        if (districtId && s.districtId !== districtId) return false;
        if (q) {
          const hay =
            `${s.titleEn} ${s.titleNe} ${s.providerName} ${s.taglineEn} ${s.descriptionEn} ${s.streetAddress} ${s.municipalityName} ${s.categorySlug}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      res.json({ categories: cats, services: filtered });
    } catch (error) {
      console.error('Public local services load failed:', error);
      res.status(500).json({ error: 'Unable to load local services.' });
    }
  });

  // Signed-in User Photo Upload for Local Service Listing
  app.post(
    '/api/local-services/upload',
    requireAuth,
    mediaUpload.single('file'),
    (req: AuthRequest, res) => {
      if (!req.file) return res.status(400).json({ error: 'No image selected.' });
      return res.status(201).json({
        imageUrl: `/api/media/${req.file.filename}`,
        fileName: req.file.originalname,
      });
    }
  );

  // Signed-in User's Own Registered Local Services
  app.get('/api/me/local-services', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(localServices)
        .where(eq(localServices.ownerUid, req.profile!.uid))
        .orderBy(desc(localServices.id));
      res.json({ services: rows });
    } catch (error) {
      console.error('My local services load failed:', error);
      res.status(500).json({ error: 'Unable to load your registered services.' });
    }
  });

  // Register a New Local Service (Any Signed-In Citizen / Provider or Admin)
  app.post('/api/local-services/register', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const b = req.body || {};
      const titleEn = String(b.titleEn || '').trim().slice(0, 180);
      const titleNe = String(b.titleNe || titleEn).trim().slice(0, 180);
      const categorySlug = String(b.categorySlug || '').trim().slice(0, 80);
      const providerName = String(b.providerName || req.profile!.fullName || req.profile!.email).trim().slice(0, 140);
      const streetAddress = String(b.streetAddress || '').trim().slice(0, 240);
      const phone = String(b.phone || req.profile?.phone || '').trim().slice(0, 40);

      if (!titleEn || !categorySlug || !streetAddress || !phone) {
        return res.status(400).json({
          error: 'Service title, category, address, and phone number are required.',
        });
      }

      const isAdmin = await canManageBusinessContent(req.profile);
      const baseSlug =
        titleEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 64) || 'local-service';
      const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;

      const [created] = await db
        .insert(localServices)
        .values({
          slug,
          ownerUid: req.profile!.uid,
          providerName,
          categorySlug,
          titleEn,
          titleNe,
          taglineEn: String(b.taglineEn || '').trim().slice(0, 240),
          taglineNe: String(b.taglineNe || b.taglineEn || '').trim().slice(0, 240),
          descriptionEn: String(b.descriptionEn || b.taglineEn || '').trim().slice(0, 2500),
          descriptionNe: String(b.descriptionNe || b.taglineNe || b.descriptionEn || '').trim().slice(0, 2500),
          priceNpr: Math.max(0, Math.round(Number(b.priceNpr || 0))),
          unitLabel: String(b.unitLabel || 'Per Visit').trim().slice(0, 60),
          availabilityLabel: String(b.availabilityLabel || 'Available Today').trim().slice(0, 80),
          provinceId: b.provinceId ? Number(b.provinceId) : null,
          districtId: b.districtId ? Number(b.districtId) : null,
          municipalityName: String(b.municipalityName || '').trim().slice(0, 120),
          streetAddress,
          phone,
          whatsapp: String(b.whatsapp || phone).trim().slice(0, 40),
          imageUrl: sanitizeSafeUrl(b.imageUrl),
          latitude: String(b.latitude || '').trim().slice(0, 40),
          longitude: String(b.longitude || '').trim().slice(0, 40),
          isVerified: isAdmin ? Boolean(b.isVerified ?? true) : true,
          isFeatured: isAdmin ? Boolean(b.isFeatured ?? true) : true,
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
          sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 20,
        })
        .returning();

      await logAudit(
        req.profile!.uid,
        req.profile!.email,
        'register_local_service',
        'local_service',
        String(created.id),
        titleEn
      );
      res.status(201).json({ service: created });
    } catch (error) {
      console.error('Register local service failed:', error);
      res.status(500).json({ error: 'Unable to register service.' });
    }
  });

  // Update Own Local Service
  app.patch('/api/me/local-services/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid service ID.' });

      const [existing] = await db.select().from(localServices).where(eq(localServices.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Service not found.' });
      const isAdmin = await canManageBusinessContent(req.profile);
      if (existing.ownerUid !== req.profile!.uid && !isAdmin) {
        return res.status(403).json({ error: 'You do not have permission to edit this service.' });
      }

      const b = req.body || {};
      const updates: Partial<typeof localServices.$inferInsert> = { updatedAt: new Date() };
      if (typeof b.categorySlug === 'string' && b.categorySlug.trim()) updates.categorySlug = b.categorySlug.trim().slice(0, 80);
      if (typeof b.providerName === 'string') updates.providerName = b.providerName.trim().slice(0, 140);
      if (typeof b.titleEn === 'string' && b.titleEn.trim()) updates.titleEn = b.titleEn.trim().slice(0, 180);
      if (typeof b.titleNe === 'string') updates.titleNe = b.titleNe.trim().slice(0, 180);
      if (typeof b.taglineEn === 'string') updates.taglineEn = b.taglineEn.trim().slice(0, 240);
      if (typeof b.taglineNe === 'string') updates.taglineNe = b.taglineNe.trim().slice(0, 240);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.trim().slice(0, 2500);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.trim().slice(0, 2500);
      if (b.priceNpr !== undefined) updates.priceNpr = Math.max(0, Math.round(Number(b.priceNpr || 0)));
      if (typeof b.unitLabel === 'string') updates.unitLabel = b.unitLabel.trim().slice(0, 60);
      if (typeof b.availabilityLabel === 'string') updates.availabilityLabel = b.availabilityLabel.trim().slice(0, 80);
      if (b.provinceId !== undefined) updates.provinceId = b.provinceId ? Number(b.provinceId) : null;
      if (b.districtId !== undefined) updates.districtId = b.districtId ? Number(b.districtId) : null;
      if (typeof b.municipalityName === 'string') updates.municipalityName = b.municipalityName.trim().slice(0, 120);
      if (typeof b.streetAddress === 'string' && b.streetAddress.trim()) updates.streetAddress = b.streetAddress.trim().slice(0, 240);
      if (typeof b.phone === 'string' && b.phone.trim()) updates.phone = b.phone.trim().slice(0, 40);
      if (typeof b.whatsapp === 'string') updates.whatsapp = b.whatsapp.trim().slice(0, 40);
      if (typeof b.imageUrl === 'string') updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (typeof b.latitude === 'string') updates.latitude = b.latitude.trim().slice(0, 40);
      if (typeof b.longitude === 'string') updates.longitude = b.longitude.trim().slice(0, 40);
      if (b.isActive !== undefined) updates.isActive = Boolean(b.isActive);

      const [updated] = await db
        .update(localServices)
        .set(updates)
        .where(eq(localServices.id, id))
        .returning();
      res.json({ service: updated });
    } catch (error) {
      console.error('Update my local service failed:', error);
      res.status(500).json({ error: 'Unable to update service.' });
    }
  });

  // Delete Own Local Service
  app.delete('/api/me/local-services/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid service ID.' });

      const [existing] = await db.select().from(localServices).where(eq(localServices.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Service not found.' });
      const isAdmin = await canManageBusinessContent(req.profile);
      if (existing.ownerUid !== req.profile!.uid && !isAdmin) {
        return res.status(403).json({ error: 'You do not have permission to delete this service.' });
      }

      await db.delete(localServices).where(eq(localServices.id, id));
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete my local service failed:', error);
      res.status(500).json({ error: 'Unable to delete service.' });
    }
  });

  // Admin Overview for Local Services & Categories
  app.get('/api/admin/local-services', requireAuth, requirePermission('manageServices'), async (_req, res) => {
    try {
      await ensureSeeded();
      const [categories, servicesRows] = await Promise.all([
        db
          .select()
          .from(localServiceCategories)
          .orderBy(asc(localServiceCategories.sortOrder), asc(localServiceCategories.id)),
        db
          .select()
          .from(localServices)
          .orderBy(asc(localServices.sortOrder), desc(localServices.id)),
      ]);
      res.json({ categories, services: servicesRows });
    } catch (error) {
      console.error('Admin local services load failed:', error);
      res.status(500).json({ error: 'Unable to load local services admin data.' });
    }
  });

  // Admin Create Local Service
  app.post('/api/admin/local-services', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const titleEn = String(b.titleEn || '').trim().slice(0, 180);
      const titleNe = String(b.titleNe || titleEn).trim().slice(0, 180);
      const categorySlug = String(b.categorySlug || '').trim().slice(0, 80);
      const streetAddress = String(b.streetAddress || '').trim().slice(0, 240);
      const phone = String(b.phone || '').trim().slice(0, 40);
      if (!titleEn || !categorySlug || !streetAddress || !phone) {
        return res.status(400).json({ error: 'Title, category, street address, and phone are required.' });
      }

      const rawSlug = String(b.slug || titleEn)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 72);
      const slug = rawSlug ? `${rawSlug}-${crypto.randomBytes(2).toString('hex')}` : `svc-${Date.now()}`;

      const [created] = await db
        .insert(localServices)
        .values({
          slug,
          ownerUid: String(b.ownerUid || req.profile!.uid).slice(0, 120),
          providerName: String(b.providerName || 'NagrikSewa Verified Provider').trim().slice(0, 140),
          categorySlug,
          titleEn,
          titleNe,
          taglineEn: String(b.taglineEn || '').trim().slice(0, 240),
          taglineNe: String(b.taglineNe || b.taglineEn || '').trim().slice(0, 240),
          descriptionEn: String(b.descriptionEn || b.taglineEn || '').trim().slice(0, 2500),
          descriptionNe: String(b.descriptionNe || b.taglineNe || '').trim().slice(0, 2500),
          priceNpr: Math.max(0, Math.round(Number(b.priceNpr || 0))),
          unitLabel: String(b.unitLabel || 'Per Visit').trim().slice(0, 60),
          availabilityLabel: String(b.availabilityLabel || 'Available Today').trim().slice(0, 80),
          provinceId: b.provinceId ? Number(b.provinceId) : null,
          districtId: b.districtId ? Number(b.districtId) : null,
          municipalityName: String(b.municipalityName || '').trim().slice(0, 120),
          streetAddress,
          phone,
          whatsapp: String(b.whatsapp || phone).trim().slice(0, 40),
          imageUrl: sanitizeSafeUrl(b.imageUrl),
          latitude: String(b.latitude || '').trim().slice(0, 40),
          longitude: String(b.longitude || '').trim().slice(0, 40),
          isVerified: b.isVerified === undefined ? true : Boolean(b.isVerified),
          isFeatured: b.isFeatured === undefined ? true : Boolean(b.isFeatured),
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
          sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 10,
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_local_service', 'local_service', String(created.id), titleEn);
      res.status(201).json({ service: created });
    } catch (error) {
      console.error('Admin create local service failed:', error);
      res.status(500).json({ error: 'Unable to create local service.' });
    }
  });

  // Admin Update Local Service
  app.patch('/api/admin/local-services/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid service ID.' });
      const b = req.body || {};
      const updates: Partial<typeof localServices.$inferInsert> = { updatedAt: new Date() };
      if (typeof b.categorySlug === 'string' && b.categorySlug.trim()) updates.categorySlug = b.categorySlug.trim().slice(0, 80);
      if (typeof b.providerName === 'string') updates.providerName = b.providerName.trim().slice(0, 140);
      if (typeof b.titleEn === 'string' && b.titleEn.trim()) updates.titleEn = b.titleEn.trim().slice(0, 180);
      if (typeof b.titleNe === 'string') updates.titleNe = b.titleNe.trim().slice(0, 180);
      if (typeof b.taglineEn === 'string') updates.taglineEn = b.taglineEn.trim().slice(0, 240);
      if (typeof b.taglineNe === 'string') updates.taglineNe = b.taglineNe.trim().slice(0, 240);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.trim().slice(0, 2500);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.trim().slice(0, 2500);
      if (b.priceNpr !== undefined) updates.priceNpr = Math.max(0, Math.round(Number(b.priceNpr || 0)));
      if (typeof b.unitLabel === 'string') updates.unitLabel = b.unitLabel.trim().slice(0, 60);
      if (typeof b.availabilityLabel === 'string') updates.availabilityLabel = b.availabilityLabel.trim().slice(0, 80);
      if (b.provinceId !== undefined) updates.provinceId = b.provinceId ? Number(b.provinceId) : null;
      if (b.districtId !== undefined) updates.districtId = b.districtId ? Number(b.districtId) : null;
      if (typeof b.municipalityName === 'string') updates.municipalityName = b.municipalityName.trim().slice(0, 120);
      if (typeof b.streetAddress === 'string' && b.streetAddress.trim()) updates.streetAddress = b.streetAddress.trim().slice(0, 240);
      if (typeof b.phone === 'string' && b.phone.trim()) updates.phone = b.phone.trim().slice(0, 40);
      if (typeof b.whatsapp === 'string') updates.whatsapp = b.whatsapp.trim().slice(0, 40);
      if (typeof b.imageUrl === 'string') updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (typeof b.latitude === 'string') updates.latitude = b.latitude.trim().slice(0, 40);
      if (typeof b.longitude === 'string') updates.longitude = b.longitude.trim().slice(0, 40);
      if (b.isVerified !== undefined) updates.isVerified = Boolean(b.isVerified);
      if (b.isFeatured !== undefined) updates.isFeatured = Boolean(b.isFeatured);
      if (b.isActive !== undefined) updates.isActive = Boolean(b.isActive);
      if (b.sortOrder !== undefined && Number.isFinite(Number(b.sortOrder))) updates.sortOrder = Number(b.sortOrder);

      const [updated] = await db.update(localServices).set(updates).where(eq(localServices.id, id)).returning();
      if (!updated) return res.status(404).json({ error: 'Local service not found.' });
      await logAudit(req.profile!.uid, req.profile!.email, 'update_local_service', 'local_service', String(id), updated.titleEn);
      res.json({ service: updated });
    } catch (error) {
      console.error('Admin update local service failed:', error);
      res.status(500).json({ error: 'Unable to update local service.' });
    }
  });

  // Admin Delete Local Service
  app.delete('/api/admin/local-services/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid service ID.' });
      await db.delete(localServices).where(eq(localServices.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_local_service', 'local_service', String(id), 'Deleted local service');
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Admin delete local service failed:', error);
      res.status(500).json({ error: 'Unable to delete local service.' });
    }
  });

  // Admin Local Service Category CRUD
  app.post('/api/admin/local-service-categories', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const nameEn = String(b.nameEn || '').trim().slice(0, 140);
      const nameNe = String(b.nameNe || nameEn).trim().slice(0, 140);
      const slug = String(b.slug || nameEn)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
      if (!nameEn || !slug) return res.status(400).json({ error: 'Category name and slug are required.' });

      const [created] = await db
        .insert(localServiceCategories)
        .values({
          slug,
          nameEn,
          nameNe,
          descriptionEn: String(b.descriptionEn || '').trim().slice(0, 320),
          descriptionNe: String(b.descriptionNe || b.descriptionEn || '').trim().slice(0, 320),
          icon: String(b.icon || 'Wrench').trim().slice(0, 40),
          accentColor: sanitizeHexColor(b.accentColor, '#1877F2'),
          imageUrl: sanitizeSafeUrl(b.imageUrl),
          sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 10,
          isActive: b.isActive === undefined ? true : Boolean(b.isActive),
        })
        .returning();

      await logAudit(req.profile!.uid, req.profile!.email, 'create_local_service_category', 'local_service_category', String(created.id), nameEn);
      res.status(201).json({ category: created });
    } catch (error) {
      console.error('Create local service category failed:', error);
      res.status(500).json({ error: 'Unable to create service category (slug may already exist).' });
    }
  });

  app.patch('/api/admin/local-service-categories/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID.' });
      const b = req.body || {};
      const updates: Partial<typeof localServiceCategories.$inferInsert> = { updatedAt: new Date() };
      if (typeof b.nameEn === 'string' && b.nameEn.trim()) updates.nameEn = b.nameEn.trim().slice(0, 140);
      if (typeof b.nameNe === 'string') updates.nameNe = b.nameNe.trim().slice(0, 140);
      if (typeof b.descriptionEn === 'string') updates.descriptionEn = b.descriptionEn.trim().slice(0, 320);
      if (typeof b.descriptionNe === 'string') updates.descriptionNe = b.descriptionNe.trim().slice(0, 320);
      if (typeof b.icon === 'string') updates.icon = b.icon.trim().slice(0, 40);
      if (typeof b.accentColor === 'string') updates.accentColor = sanitizeHexColor(b.accentColor, '#1877F2');
      if (typeof b.imageUrl === 'string') updates.imageUrl = sanitizeSafeUrl(b.imageUrl);
      if (b.sortOrder !== undefined && Number.isFinite(Number(b.sortOrder))) updates.sortOrder = Number(b.sortOrder);
      if (b.isActive !== undefined) updates.isActive = Boolean(b.isActive);

      const [updated] = await db
        .update(localServiceCategories)
        .set(updates)
        .where(eq(localServiceCategories.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Service category not found.' });
      await logAudit(req.profile!.uid, req.profile!.email, 'update_local_service_category', 'local_service_category', String(id), updated.nameEn);
      res.json({ category: updated });
    } catch (error) {
      console.error('Update local service category failed:', error);
      res.status(500).json({ error: 'Unable to update service category.' });
    }
  });

  app.delete('/api/admin/local-service-categories/:id', requireAuth, requirePermission('manageServices'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID.' });
      await db.delete(localServiceCategories).where(eq(localServiceCategories.id, id));
      await logAudit(req.profile!.uid, req.profile!.email, 'delete_local_service_category', 'local_service_category', String(id), 'Deleted service category');
      res.json({ deleted: true, id });
    } catch (error) {
      console.error('Delete local service category failed:', error);
      res.status(500).json({ error: 'Unable to delete service category.' });
    }
  });


  // NagrikSewa AI Help Assistant (Grounded in verified DB entries)
  app.post('/api/ai/assist', rateLimit(20, 60_000), async (req, res) => {
    try {
      await ensureSeeded();
      const message = String(req.body?.message || '').trim();
      const lang = req.body?.language === 'ne' ? 'ne' : 'en';
      if (!message) {
        return res.status(400).json({ error: 'Please enter a question.' });
      }

      const words = message
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2)
        .slice(0, 4);

      const allServices = await db.select().from(services);
      const allOffices = await db.select().from(offices);

      const matchedServices = allServices
        .filter((s) => {
          const hay = `${s.titleEn} ${s.titleNe} ${s.summaryEn} ${s.authorityEn}`.toLowerCase();
          return words.length === 0 || words.some((w) => hay.includes(w));
        })
        .slice(0, 5);

      const matchedOffices = allOffices
        .filter((o) => {
          const hay = `${o.nameEn} ${o.nameNe} ${o.servicesOfferedEn} ${o.addressEn}`.toLowerCase();
          return words.length === 0 || words.some((w) => hay.includes(w));
        })
        .slice(0, 3);

      const groundingContext = {
        platformNotice:
          'NagrikSewa.com is an independent private digital citizen assistance platform, NOT an official government website.',
        verifiedServices: (matchedServices.length > 0 ? matchedServices : allServices.slice(0, 5)).map(
          (s) => ({
            slug: s.slug,
            titleEn: s.titleEn,
            titleNe: s.titleNe,
            authorityEn: s.authorityEn,
            authorityNe: s.authorityNe,
            officialUrl: s.officialUrl,
            govFeeEn: s.govFeeEn,
            assistanceFeeNpr: s.assistanceFeeNpr,
            verificationStatus: s.verificationStatus,
          })
        ),
        verifiedOffices: matchedOffices.map((o) => ({
          slug: o.slug,
          nameEn: o.nameEn,
          nameNe: o.nameNe,
          addressEn: o.addressEn,
          website: o.website,
          verificationStatus: o.verificationStatus,
        })),
      };

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `User language: ${lang === 'ne' ? 'Nepali (नेपाली)' : 'English'}\nUser question: ${message}\n\nVerified NagrikSewa Knowledge Base:\n${JSON.stringify(groundingContext)}`,
        config: {
          systemInstruction: `You are the NagrikSewa Help Assistant (नागरिक सेवा सहायक).
Rules you MUST follow strictly:
1. NagrikSewa is a private, independent digital assistance platform — NEVER claim to be a government agency or claim you can submit official government applications on the user's behalf.
2. ONLY cite fees, official URLs, and procedures present in the Verified NagrikSewa Knowledge Base provided to you. If a detail (like exact fee, phone number, or deadline) is not in the knowledge base or is marked "Pending verification", state clearly that it is pending verification and direct the user to the official portal URL if available.
3. Never ask for citizenship numbers, passport numbers, passwords, or OTPs.
4. Keep answers concise, structured, and written in ${lang === 'ne' ? 'clear Nepali Unicode (नेपाली)' : 'clear English'}.`,
        },
      });

      res.json({
        reply: response.text || '',
        suggestedServices: matchedServices.map((s) => ({
          slug: s.slug,
          titleEn: s.titleEn,
          titleNe: s.titleNe,
          officialUrl: s.officialUrl,
        })),
        suggestedOffices: matchedOffices.map((o) => ({
          slug: o.slug,
          nameEn: o.nameEn,
          nameNe: o.nameNe,
        })),
      });
    } catch (error: unknown) {
      console.error('AI assistant error:', error);
      let errMsg =
        error instanceof Error
          ? error.message
          : 'AI assistant is currently unavailable. Please check server configuration.';
      try {
        const parsed = JSON.parse(errMsg);
        if (parsed?.error?.message) {
          errMsg = String(parsed.error.message);
        }
      } catch {
        // Not JSON; keep message as-is
      }
      res.status(502).json({ error: errMsg });
    }
  });

  // ============================================================================
  // ADMIN DATABASE EXPLORER, FULL TABLE CRUD & MULTI-FORMAT EXPORT ENGINE
  // ============================================================================
  app.get(
    '/api/admin/database/overview',
    requireAuth,
    requirePermission('manageDatabase'),
    async (_req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const stats = await getDatabaseOverviewStats();
        res.json(stats);
      } catch (error) {
        console.error('Admin database overview failed:', error);
        res.status(500).json({ error: 'Unable to load database overview.' });
      }
    }
  );

  app.get(
    '/api/admin/database/tables/:tableName',
    requireAuth,
    requirePermission('manageDatabase'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const entry = DB_TABLE_MAP.get(String(req.params.tableName || ''));
        if (!entry) {
          return res.status(404).json({ error: 'Database table not found.' });
        }
        const search = typeof req.query.search === 'string' ? req.query.search : '';
        const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'id';
        const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 25);

        const result = await queryTableRows(entry, { search, sortBy, sortDir, page, limit });
        res.json({
          table: {
            tableName: entry.tableName,
            label: entry.label,
            group: entry.group,
            singleton: Boolean(entry.singleton),
            columns: entry.columns,
          },
          ...result,
        });
      } catch (error) {
        console.error('Admin database table query failed:', error);
        res.status(500).json({ error: 'Unable to load table records.' });
      }
    }
  );

  app.post(
    '/api/admin/database/tables/:tableName/rows',
    requireAuth,
    requirePermission('manageDatabase'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const entry = DB_TABLE_MAP.get(String(req.params.tableName || ''));
        if (!entry) {
          return res.status(404).json({ error: 'Database table not found.' });
        }
        if (entry.singleton) {
          return res.status(400).json({ error: 'Site settings is a single-row configuration table and cannot add extra rows.' });
        }
        const rawBody = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
        const { values, error } = coerceRowValues(entry, rawBody, 'insert');
        if (error) {
          return res.status(400).json({ error });
        }
        if (entry.tableName === 'profiles' && values.role === 'super_admin' && req.profile!.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only Super Admin can create a Super Admin profile.' });
        }
        if (entry.tableName === 'services' && typeof values.slug === 'string') {
          const cleanSlug = values.slug
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 120);
          values.slug = cleanSlug || `service-${Date.now().toString(36)}`;
        }

        const [inserted] = await db.insert(entry.table).values(values as never).returning();
        const safeRow = serializeDbRow(inserted as Record<string, unknown>, entry);

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'create_db_row',
          entry.tableName,
          String(safeRow.id ?? ''),
          `Inserted row into ${entry.tableName} via Database Console`
        );

        res.status(201).json({ row: safeRow });
      } catch (error: unknown) {
        console.error('Admin database row insert failed:', error);
        const pgErr = error as { code?: string; message?: string; detail?: string };
        if (pgErr?.code === '23505') {
          return res.status(409).json({
            error: 'A record with that unique slug, code, or email already exists. Please use a unique value.',
          });
        }
        if (pgErr?.code === '23503') {
          return res.status(400).json({
            error: 'Invalid reference ID (e.g. category_id or user/parent ID does not exist). Check the parent table ID first.',
          });
        }
        if (pgErr?.code === '23502') {
          return res.status(400).json({
            error: 'A required column is missing or empty. Please fill in all required fields.',
          });
        }
        const msg = error instanceof Error ? error.message : 'Unable to insert row.';
        res.status(400).json({ error: msg });
      }
    }
  );

  app.patch(
    '/api/admin/database/tables/:tableName/rows/:rowId',
    requireAuth,
    requirePermission('manageDatabase'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const entry = DB_TABLE_MAP.get(String(req.params.tableName || ''));
        if (!entry) {
          return res.status(404).json({ error: 'Database table not found.' });
        }
        const rowId = Number(req.params.rowId);
        if (!Number.isInteger(rowId) || rowId <= 0 || !entry.columnMap.id) {
          return res.status(400).json({ error: 'Valid numeric row ID required.' });
        }

        if (entry.tableName === 'profiles' && req.profile!.role !== 'super_admin') {
          const [target] = await db
            .select({ role: profiles.role })
            .from(profiles)
            .where(eq(profiles.id, rowId))
            .limit(1);
          if (target?.role === 'super_admin') {
            return res.status(403).json({ error: 'Only Super Admin can modify a Super Admin record.' });
          }
        }

        const rawBody = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
        const { values, error } = coerceRowValues(entry, rawBody, 'update');
        if (error) {
          return res.status(400).json({ error });
        }
        if (Object.keys(values).length === 0) {
          return res.status(400).json({ error: 'No editable column values supplied.' });
        }
        if (entry.tableName === 'profiles' && values.role === 'super_admin' && req.profile!.role !== 'super_admin') {
          return res.status(403).json({ error: 'Only Super Admin can assign the Super Admin role.' });
        }

        const [updated] = await db
          .update(entry.table)
          .set(values as never)
          .where(eq(entry.columnMap.id, rowId))
          .returning();

        if (!updated) {
          return res.status(404).json({ error: 'Record not found.' });
        }

        const safeRow = serializeDbRow(updated as Record<string, unknown>, entry);
        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'update_db_row',
          entry.tableName,
          String(rowId),
          `Updated row #${rowId} in ${entry.tableName} via Database Console`
        );

        res.json({ row: safeRow });
      } catch (error: unknown) {
        console.error('Admin database row update failed:', error);
        const msg = error instanceof Error ? error.message : 'Unable to update row.';
        res.status(400).json({ error: msg });
      }
    }
  );

  app.delete(
    '/api/admin/database/tables/:tableName/rows/:rowId',
    requireAuth,
    requirePermission('manageDatabase'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const entry = DB_TABLE_MAP.get(String(req.params.tableName || ''));
        if (!entry) {
          return res.status(404).json({ error: 'Database table not found.' });
        }
        if (entry.singleton) {
          return res.status(400).json({ error: 'Site settings configuration row cannot be deleted.' });
        }
        const rowId = Number(req.params.rowId);
        if (!Number.isInteger(rowId) || rowId <= 0 || !entry.columnMap.id) {
          return res.status(400).json({ error: 'Valid numeric row ID required.' });
        }

        if (entry.tableName === 'profiles') {
          return res.status(403).json({
            error:
              'User records in profiles are protected for lifetime retention and cannot be permanently deleted. Edit the row and set isActive = false instead.',
          });
        }

        const [deleted] = await db
          .delete(entry.table)
          .where(eq(entry.columnMap.id, rowId))
          .returning();

        if (!deleted) {
          return res.status(404).json({ error: 'Record not found.' });
        }

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'delete_db_row',
          entry.tableName,
          String(rowId),
          `Deleted row #${rowId} from ${entry.tableName} via Database Console`
        );

        res.json({ deleted: true, id: rowId });
      } catch (error: unknown) {
        console.error('Admin database row delete failed:', error);
        const rawMsg = error instanceof Error ? error.message : '';
        if (rawMsg.toLowerCase().includes('foreign key')) {
          return res.status(409).json({
            error: 'Cannot delete this row because other related records depend on it. Delete dependent child records first.',
          });
        }
        res.status(400).json({ error: rawMsg || 'Unable to delete row.' });
      }
    }
  );

  app.get(
    '/api/admin/database/export',
    requireAuth,
    requirePermission('manageDatabase'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSeeded();
        const scope = req.query.scope === 'all' ? 'all' : 'table';
        const formatRaw = String(req.query.format || 'csv').toLowerCase();
        const format = ['csv', 'json', 'xls', 'sql', 'zip'].includes(formatRaw) ? formatRaw : 'csv';
        const stamp = new Date().toISOString().slice(0, 10);

        if (scope === 'table') {
          const tableName = String(req.query.table || '');
          const entry = DB_TABLE_MAP.get(tableName);
          if (!entry) {
            return res.status(404).json({ error: 'Requested database table not found.' });
          }
          const rows = await fetchAllRowsForTable(entry);

          await logAudit(
            req.profile!.uid,
            req.profile!.email,
            'export_database',
            entry.tableName,
            format,
            `Exported table ${entry.tableName} (${rows.length} rows) as ${format.toUpperCase()}`
          );

          if (format === 'json') {
            const payload = JSON.stringify(
              {
                exportedAt: new Date().toISOString(),
                tableName: entry.tableName,
                label: entry.label,
                rowCount: rows.length,
                columns: entry.columns,
                rows,
              },
              null,
              2
            );
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader(
              'Content-Disposition',
              `attachment; filename="nagriksewa-${entry.tableName}-${stamp}.json"`
            );
            return res.send(payload);
          }

          if (format === 'xls') {
            const xml = buildExcelSpreadsheetXml([
              { name: entry.tableName, columns: entry.columns, rows },
            ]);
            res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
            res.setHeader(
              'Content-Disposition',
              `attachment; filename="nagriksewa-${entry.tableName}-${stamp}.xls"`
            );
            return res.send(xml);
          }

          if (format === 'sql') {
            const sqlText = buildSqlDumpContent([{ entry, rows }]);
            res.setHeader('Content-Type', 'application/sql; charset=utf-8');
            res.setHeader(
              'Content-Disposition',
              `attachment; filename="nagriksewa-${entry.tableName}-${stamp}.sql"`
            );
            return res.send(sqlText);
          }

          if (format === 'zip') {
            const zipBuf = await buildFullDatabaseZipBuffer([{ entry, rows }]);
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader(
              'Content-Disposition',
              `attachment; filename="nagriksewa-${entry.tableName}-${stamp}.zip"`
            );
            return res.send(zipBuf);
          }

          const csv = buildCsvContent(entry.columns, rows);
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader(
            'Content-Disposition',
            `attachment; filename="nagriksewa-${entry.tableName}-${stamp}.csv"`
          );
          return res.send(csv);
        }

        // Full Database Export across ALL tables
        const tablesData = await Promise.all(
          DB_TABLE_REGISTRY.map(async (entry) => ({
            entry,
            rows: await fetchAllRowsForTable(entry),
          }))
        );

        await logAudit(
          req.profile!.uid,
          req.profile!.email,
          'export_database',
          'all_tables',
          format,
          `Exported full database (${tablesData.length} tables) as ${format.toUpperCase()}`
        );

        if (format === 'json') {
          const snapshot = {
            exportedAt: new Date().toISOString(),
            platform: 'NagrikSewa Full Database Snapshot',
            totalTables: tablesData.length,
            totalRows: tablesData.reduce((sum, t) => sum + t.rows.length, 0),
            tables: tablesData.reduce(
              (acc, { entry, rows }) => {
                acc[entry.tableName] = {
                  label: entry.label,
                  group: entry.group,
                  rowCount: rows.length,
                  columns: entry.columns,
                  rows,
                };
                return acc;
              },
              {} as Record<string, unknown>
            ),
          };
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader(
            'Content-Disposition',
            `attachment; filename="nagriksewa-full-database-${stamp}.json"`
          );
          return res.send(JSON.stringify(snapshot, null, 2));
        }

        if (format === 'xls') {
          const xml = buildExcelSpreadsheetXml(
            tablesData.map(({ entry, rows }) => ({
              name: entry.tableName,
              columns: entry.columns,
              rows,
            }))
          );
          res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
          res.setHeader(
            'Content-Disposition',
            `attachment; filename="nagriksewa-full-database-${stamp}.xls"`
          );
          return res.send(xml);
        }

        if (format === 'sql') {
          const sqlText = buildSqlDumpContent(tablesData);
          res.setHeader('Content-Type', 'application/sql; charset=utf-8');
          res.setHeader(
            'Content-Disposition',
            `attachment; filename="nagriksewa-full-database-${stamp}.sql"`
          );
          return res.send(sqlText);
        }

        // Default full archive = ZIP (contains CSVs, JSONs, SQL dump & manifest.json)
        const zipBuf = await buildFullDatabaseZipBuffer(tablesData);
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="nagriksewa-full-database-${stamp}.zip"`
        );
        return res.send(zipBuf);
      } catch (error) {
        console.error('Admin database export failed:', error);
        res.status(500).json({ error: 'Unable to export database.' });
      }
    }
  );

  // Error handler for multer & body errors
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Express error:', err);
    res.status(400).json({ error: err.message || 'Bad request.' });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    if (process.env.DISABLE_HMR === 'true') {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    accept() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    data: {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }
    const viteReady = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        },
        appType: 'spa',
      })
    );
    app.use(async (req, res, next) => {
      try {
        const vite = await viteReady;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        dotfiles: 'allow',
        setHeaders: (res, filePath) => {
          const baseName = path.basename(filePath).toLowerCase();
          if (
            baseName === 'index.html' ||
            baseName === 'sw.js' ||
            baseName === 'registersw.js' ||
            baseName === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.use('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found.' });
    });
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NagrikSewa server running on http://0.0.0.0:${PORT}`);
    void ensureSeeded()
      .then(() => ensureSocialSchema())
      .catch((err) => {
        console.error('Background seed warning:', err);
      });
  });
}

startServer();
