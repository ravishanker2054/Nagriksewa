import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Globe } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import {
  DEFAULT_PLAYSTORE_PLACEHOLDER,
  normalizeSocialUrl,
  parseSocialLinks,
  type SocialPlatform,
} from '../lib/socialLinks';

export function SocialPlatformIcon({
  platform,
  className = 'w-4 h-4',
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
          <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.51 3.56 12 3.56 12 3.56s-7.51 0-9.38.51A3.01 3.01 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.87.51 9.38.51 9.38.51s7.51 0 9.38-.51a3.01 3.01 0 0 0 2.12-2.13A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.26 3.6-6.26 3.6Z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
          <path d="M13.85 22.8V12.95h3.3l.5-3.84h-3.8V6.66c0-1.11.31-1.87 1.9-1.87h2.03V1.36A27.2 27.2 0 0 0 14.82 1.2c-2.93 0-4.94 1.79-4.94 5.08v2.83H6.56v3.84h3.32V22.8h3.97Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
          <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.85A3.9 3.9 0 0 0 3.85 7.75v8.5a3.9 3.9 0 0 0 3.9 3.9h8.5a3.9 3.9 0 0 0 3.9-3.9v-8.5a3.9 3.9 0 0 0-3.9-3.9h-8.5Zm9.5 1.9a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.85a3.15 3.15 0 1 0 0 6.3 3.15 3.15 0 0 0 0-6.3Z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V8.92a6.35 6.35 0 0 0-.96-.08A6.33 6.33 0 0 0 3.16 15.17 6.33 6.33 0 0 0 9.49 21.5a6.34 6.34 0 0 0 6.33-6.33V8.77a8.18 8.18 0 0 0 4.77 1.52V6.84a4.8 4.8 0 0 1-1-.15Z" />
        </svg>
      );
    case 'snapchat':
      return (
        <svg
          viewBox="0 0 24 24"
          className={className}
          aria-hidden="true"
          fill="#FFFFFF"
          stroke="#10243A"
          strokeWidth="1.45"
          strokeLinejoin="round"
        >
          <path d="M12 2.75c-3.18 0-5.15 2.02-5.15 5.18 0 .92.1 1.88.14 2.38-.52.18-1.15.05-1.5.24-.34.19-.41.6-.13.9.42.45 1.33.66 1.54 1.07.18.35-.73 2.13-2.55 3.13-.39.21-.56.67-.22 1 .48.46 1.72.73 2.73.92.25.05.33.42.47.76.14.34.34.59.86.52.69-.1 1.49-.35 2.36-.35.87 0 1.45.82 2.45.82s1.58-.82 2.45-.82c.87 0 1.67.25 2.36.35.52.07.72-.18.86-.52.14-.34.22-.71.47-.76 1.01-.19 2.25-.46 2.73-.92.34-.33.17-.79-.22-1-1.82-1-2.73-2.78-2.55-3.13.21-.41 1.12-.62 1.54-1.07.28-.3.21-.71-.13-.9-.35-.19-.98-.06-1.5-.24.04-.5.14-1.46.14-2.38 0-3.16-1.97-5.18-5.15-5.18Z" />
        </svg>
      );
    case 'playstore':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#4285F4" d="M3.61 1.81A1.55 1.55 0 0 0 3.25 2.8v18.4c0 .38.12.73.36.99l.06.05L14 12.01v-.22L3.67 1.76l-.06.05Z" />
          <path fill="#34A853" d="m17.44 15.46-3.44-3.45v-.22l3.45-3.45.08.05 4.08 2.32c1.16.66 1.16 1.74 0 2.4l-4.08 2.32-.09.03Z" />
          <path fill="#FBBC05" d="m17.53 15.43-3.53-3.53L3.61 22.19c.38.4.99.45 1.69.05l12.23-6.81Z" />
          <path fill="#EA4335" d="M17.53 8.57 5.3 1.76c-.7-.4-1.31-.35-1.69.05L14 12.1l3.53-3.53Z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
          <path d="M12.04 2a9.93 9.93 0 0 0-8.6 14.92L2 22l5.25-1.37A9.94 9.94 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.05-2.52.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.68.52.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.22.58.35.08.12.08.73-.17 1.41Z" />
        </svg>
      );
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

function getPlatformButtonClass(platform: SocialPlatform): string {
  switch (platform) {
    case 'youtube':
      return 'bg-[#FF0000] hover:bg-[#D90000] text-white border-[#D90000]/30';
    case 'facebook':
      return 'bg-[#1877F2] hover:bg-[#1465D1] text-white border-[#1465D1]/30';
    case 'instagram':
      return 'bg-gradient-to-r from-[#E1306C] to-[#C13584] hover:opacity-95 text-white border-white/20';
    case 'tiktok':
      return 'bg-[#10243A] hover:bg-[#0A1827] text-white border-[#C9A45C]/40';
    case 'snapchat':
      return 'bg-[#F8F6F0] hover:bg-white text-[#10243A] border-[#C9A45C]';
    case 'playstore':
      return 'bg-white hover:bg-[#F8F6F0] text-[#10243A] border-[#E7E3DA] hover:border-[#C9A45C]';
    case 'whatsapp':
      return 'bg-[#15B82E] hover:bg-[#119E26] text-white border-white/20';
    default:
      return 'bg-[#1877F2] hover:bg-[#1465D1] text-white border-[#1465D1]/30';
  }
}

export function SocialAppLinks({
  variant = 'section',
  showLabels = false,
  className = '',
}: {
  variant?: 'topbar' | 'noticebar' | 'section' | 'footer';
  showLabels?: boolean;
  className?: string;
}) {
  const { siteSettings } = useData();
  const { t } = useLanguage();

  const activeLinks = useMemo(() => {
    const parsed = parseSocialLinks(siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl);
    return parsed
      .filter((item) => item.isActive)
      .map((item) => ({
        ...item,
        safeHref: normalizeSocialUrl(item.platform, item.url),
      }))
      .filter((item) => Boolean(item.safeHref));
  }, [siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl]);

  if (activeLinks.length === 0) return null;

  const resolveHref = (platform: SocialPlatform, safeHref: string) => {
    if (platform === 'playstore' && (safeHref.startsWith('/') || safeHref === DEFAULT_PLAYSTORE_PLACEHOLDER)) {
      return '/mobile-app';
    }
    return safeHref;
  };

  if (variant === 'topbar') {
    return (
      <div
        className={`flex items-center gap-1 shrink-0 ${className}`}
        aria-label={t('Official NagrikSewa Apps & Channels', 'आधिकारिक नागरिक सेवा च्यानल र एपहरू')}
      >
        {activeLinks.map((item) => {
          const target = resolveHref(item.platform, item.safeHref);
          const cls = `ns-btn-social w-6 h-6 justify-center shrink-0 ${getPlatformButtonClass(item.platform)}`;
          if (target.startsWith('/')) {
            return (
              <Link
                key={item.id}
                to={target}
                title={`${item.label} — NagrikSewa`}
                aria-label={`${item.label} — NagrikSewa`}
                className={cls}
              >
                <SocialPlatformIcon platform={item.platform} className="w-3.5 h-3.5" />
              </Link>
            );
          }
          return (
            <a
              key={item.id}
              href={target}
              target="_blank"
              rel="noopener noreferrer"
              title={`${item.label} — NagrikSewa`}
              aria-label={`${item.label} — NagrikSewa`}
              className={cls}
            >
              <SocialPlatformIcon platform={item.platform} className="w-3.5 h-3.5" />
            </a>
          );
        })}
      </div>
    );
  }

  if (variant === 'noticebar') {
    return (
      <div
        className={`flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 ${className}`}
        aria-label={t('Official NagrikSewa Apps & Channels', 'आधिकारिक नागरिक सेवा च्यानल र एपहरू')}
      >
        {activeLinks.map((item) => {
          const target = resolveHref(item.platform, item.safeHref);
          const cls = `ns-btn-social px-2.5 py-1 text-[11px] sm:text-xs font-semibold shrink-0 ${getPlatformButtonClass(
            item.platform
          )}`;
          if (target.startsWith('/')) {
            return (
              <Link
                key={item.id}
                to={target}
                title={`${item.label} — NagrikSewa`}
                aria-label={`${item.label} — NagrikSewa`}
                className={cls}
              >
                <SocialPlatformIcon platform={item.platform} className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          }
          return (
            <a
              key={item.id}
              href={target}
              target="_blank"
              rel="noopener noreferrer"
              title={`${item.label} — NagrikSewa`}
              aria-label={`${item.label} — NagrikSewa`}
              className={cls}
            >
              <SocialPlatformIcon platform={item.platform} className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </a>
          );
        })}
      </div>
    );
  }

  // 'footer' or 'section' variant
  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 ${className}`}
      aria-label={t('Official NagrikSewa Apps & Channels', 'आधिकारिक नागरिक सेवा च्यानल र एपहरू')}
    >
      {activeLinks.map((item) => {
        const target = resolveHref(item.platform, item.safeHref);
        const cls = `ns-btn-social ${
          showLabels
            ? 'px-3.5 py-2 text-xs font-bold rounded-xl'
            : variant === 'footer'
              ? 'w-10 h-10 rounded-xl justify-center shadow-md'
              : 'w-9 h-9 justify-center'
        } shrink-0 ${getPlatformButtonClass(item.platform)}`;
        if (target.startsWith('/')) {
          return (
            <Link
              key={item.id}
              to={target}
              title={`${item.label} — NagrikSewa`}
              aria-label={`${item.label} — NagrikSewa`}
              className={cls}
            >
              <SocialPlatformIcon platform={item.platform} className="w-4 h-4 shrink-0" />
              {showLabels && <span>{item.label}</span>}
            </Link>
          );
        }
        return (
          <a
            key={item.id}
            href={target}
            target="_blank"
            rel="noopener noreferrer"
            title={`${item.label} — NagrikSewa`}
            aria-label={`${item.label} — NagrikSewa`}
            className={cls}
          >
            <SocialPlatformIcon platform={item.platform} className="w-4 h-4 shrink-0" />
            {showLabels && <span>{item.label}</span>}
          </a>
        );
      })}
    </div>
  );
}
