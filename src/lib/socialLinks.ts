export type SocialPlatform =
  | 'youtube'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'snapchat'
  | 'playstore'
  | 'whatsapp'
  | 'other';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  isActive: boolean;
}

export interface SocialPlatformMeta {
  platform: SocialPlatform;
  defaultLabel: string;
  placeholder: string;
  brandBg: string;
  hoverBg: string;
  textColor: string;
  helperEn: string;
  helperNe: string;
}

export const SOCIAL_PLATFORM_LIST: SocialPlatformMeta[] = [
  {
    platform: 'youtube',
    defaultLabel: 'YouTube',
    placeholder: 'https://www.youtube.com/@nagriksewaonline',
    brandBg: '#FF0000',
    hoverBg: '#CC0000',
    textColor: '#FFFFFF',
    helperEn: 'YouTube channel or video guide link',
    helperNe: 'युट्युब च्यानल वा भिडियो गाइड लिङ्क',
  },
  {
    platform: 'facebook',
    defaultLabel: 'Facebook',
    placeholder: 'https://www.facebook.com/profile.php?id=61596880185732',
    brandBg: '#1877F2',
    hoverBg: '#1464CC',
    textColor: '#FFFFFF',
    helperEn: 'Facebook official page URL',
    helperNe: 'फेसबुक आधिकारिक पेज लिङ्क',
  },
  {
    platform: 'instagram',
    defaultLabel: 'Instagram',
    placeholder: 'https://www.instagram.com/nagriksewaonline?knvt=MXNlYm9pd3ByMHBuNQ==',
    brandBg: '#E4405F',
    hoverBg: '#C13584',
    textColor: '#FFFFFF',
    helperEn: 'Instagram official profile URL',
    helperNe: 'इन्स्टाग्राम आधिकारिक प्रोफाइल लिङ्क',
  },
  {
    platform: 'tiktok',
    defaultLabel: 'TikTok',
    placeholder: 'https://www.tiktok.com/@nagriksewa1?_r=1&_t=ZS-9C8TxexjVw2',
    brandBg: '#111827',
    hoverBg: '#000000',
    textColor: '#FFFFFF',
    helperEn: 'TikTok official handle URL',
    helperNe: 'टिकटक आधिकारिक प्रोफाइल लिङ्क',
  },
  {
    platform: 'snapchat',
    defaultLabel: 'Snapchat',
    placeholder: 'https://www.snapchat.com/add/raviyadav202198?share_id=6rHewEuTZ3Q&locale=en-IN',
    brandBg: '#FFFC00',
    hoverBg: '#EAE700',
    textColor: '#102A43',
    helperEn: 'Snapchat add/profile link',
    helperNe: 'स्न्यापच्याट प्रोफाइल लिङ्क',
  },
  {
    platform: 'playstore',
    defaultLabel: 'Play Store',
    placeholder: '/mobile-app or https://play.google.com/store/apps/details?id=com.nagriksewa.app',
    brandBg: '#01875F',
    hoverBg: '#016E4D',
    textColor: '#FFFFFF',
    helperEn: 'Google Play Store Android app link (defaults to instant 1-tap Mobile App download)',
    helperNe: 'गुगल प्ले स्टोर एन्ड्रोइड एप लिङ्क (सिधै मोबाइल एप डाउनलोड)',
  },
  {
    platform: 'whatsapp',
    defaultLabel: 'WhatsApp',
    placeholder: 'https://wa.me/977015970000 or +977-9800000000',
    brandBg: '#25D366',
    hoverBg: '#1DA851',
    textColor: '#FFFFFF',
    helperEn: 'WhatsApp link (wa.me) or phone number',
    helperNe: 'ह्वाट्सएप लिङ्क वा मोबाइल नम्बर',
  },
  {
    platform: 'other',
    defaultLabel: 'Website / App Link',
    placeholder: 'https://nagriksewa.com',
    brandBg: '#2385D1',
    hoverBg: '#1B6FB1',
    textColor: '#FFFFFF',
    helperEn: 'Custom official external link',
    helperNe: 'अन्य आधिकारिक लिङ्क',
  },
];

export const SOCIAL_PLATFORM_META_MAP: Record<SocialPlatform, SocialPlatformMeta> =
  SOCIAL_PLATFORM_LIST.reduce(
    (acc, item) => {
      acc[item.platform] = item;
      return acc;
    },
    {} as Record<SocialPlatform, SocialPlatformMeta>
  );

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'social-youtube',
    platform: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@nagriksewaonline',
    isActive: true,
  },
  {
    id: 'social-facebook',
    platform: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/profile.php?id=61596880185732',
    isActive: true,
  },
  {
    id: 'social-instagram',
    platform: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/nagriksewaonline?knvt=MXNlYm9pd3ByMHBuNQ==',
    isActive: true,
  },
  {
    id: 'social-tiktok',
    platform: 'tiktok',
    label: 'TikTok',
    url: 'https://www.tiktok.com/@nagriksewa1?_r=1&_t=ZS-9C8TxexjVw2',
    isActive: true,
  },
  {
    id: 'social-snapchat',
    platform: 'snapchat',
    label: 'Snapchat',
    url: 'https://www.snapchat.com/add/raviyadav202198?share_id=6rHewEuTZ3Q&locale=en-IN',
    isActive: true,
  },
  {
    id: 'social-playstore',
    platform: 'playstore',
    label: 'Play Store',
    url: '/mobile-app',
    isActive: true,
  },
  {
    id: 'social-whatsapp',
    platform: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://wa.me/977015970000',
    isActive: true,
  },
];

const VALID_PLATFORMS = new Set<SocialPlatform>([
  'youtube',
  'facebook',
  'instagram',
  'tiktok',
  'snapchat',
  'playstore',
  'whatsapp',
  'other',
]);

export function normalizeSocialPlatform(val: unknown): SocialPlatform {
  if (typeof val === 'string' && VALID_PLATFORMS.has(val as SocialPlatform)) {
    return val as SocialPlatform;
  }
  return 'other';
}

export const DEFAULT_PLAYSTORE_PLACEHOLDER =
  'https://play.google.com/store/apps/details?id=com.nagriksewa.app';

export function normalizeSocialUrl(platform: SocialPlatform, rawUrl: string | undefined | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..')) {
    return trimmed.slice(0, 300);
  }

  // Allow direct WhatsApp phone number input and convert to official wa.me link
  if (platform === 'whatsapp' && /^[+\d][\d\s()-]{6,20}$/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length >= 7 && digits.length <= 16) {
      return `https://wa.me/${digits}`;
    }
    return '';
  }

  let candidate = trimmed;
  // Auto-prepend https:// only when no explicit URI scheme was provided (prevents javascript:, data:, etc.)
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

export function parseSocialLinks(
  socialLinksJson?: string | null,
  fallbackYoutubeUrl?: string | null
): SocialLinkItem[] {
  const buildDefaults = (): SocialLinkItem[] =>
    DEFAULT_SOCIAL_LINKS.map((item) => {
      if (item.platform === 'youtube' && fallbackYoutubeUrl) {
        const cleanYt = normalizeSocialUrl('youtube', fallbackYoutubeUrl);
        if (cleanYt) {
          return { ...item, url: cleanYt };
        }
      }
      return { ...item };
    });

  if (!socialLinksJson || !socialLinksJson.trim()) {
    return buildDefaults();
  }

  try {
    const parsed = JSON.parse(socialLinksJson);
    if (!Array.isArray(parsed)) {
      return buildDefaults();
    }
    // Preserve explicit empty array if admin deliberately deleted all links
    const normalized: SocialLinkItem[] = [];
    for (let idx = 0; idx < parsed.length && normalized.length < 25; idx += 1) {
      const entry = parsed[idx];
      if (!entry || typeof entry !== 'object') continue;
      const platform = normalizeSocialPlatform((entry as Record<string, unknown>).platform);
      const url = normalizeSocialUrl(platform, (entry as Record<string, unknown>).url as string);
      if (!url) continue;
      const rawLabel = (entry as Record<string, unknown>).label;
      const label =
        typeof rawLabel === 'string' && rawLabel.trim()
          ? rawLabel.trim().slice(0, 48)
          : SOCIAL_PLATFORM_META_MAP[platform].defaultLabel;
      const rawId = (entry as Record<string, unknown>).id;
      const id =
        typeof rawId === 'string' && rawId.trim()
          ? rawId.trim().slice(0, 64)
          : `social-${platform}-${idx + 1}`;
      const isActive = (entry as Record<string, unknown>).isActive !== false;
      normalized.push({ id, platform, label, url, isActive });
    }
    return normalized;
  } catch {
    return buildDefaults();
  }
}
