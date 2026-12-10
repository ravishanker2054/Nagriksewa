import { apiUrl } from './api';

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

export function withBasePath(path: string): string {
  if (!path || !path.startsWith('/')) return path;
  if (BASE_PREFIX && !path.startsWith(`${BASE_PREFIX}/`) && path !== BASE_PREFIX) {
    return `${BASE_PREFIX}${path}`;
  }
  return path;
}

export function getSafeUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^\/api\/media\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return apiUrl(trimmed);
  }
  if (/^\/api\/academy\/(files|syllabus-pdf)\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return apiUrl(trimmed);
  }
  if (/^\/api\/wecare\/public-media\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return apiUrl(trimmed);
  }
  if (/^\/(src\/)?assets\/[a-zA-Z0-9._/-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return withBasePath(trimmed);
  }
  if (BASE_PREFIX && trimmed.startsWith(`${BASE_PREFIX}/`) && !trimmed.includes('..')) {
    const stripped = trimmed.slice(BASE_PREFIX.length);
    if (/^\/(src\/)?assets\/[a-zA-Z0-9._/-]+$/.test(stripped)) {
      return trimmed;
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function extractYouTubeEmbedUrl(url: string | undefined | null): string | null {
  const safe = getSafeUrl(url);
  if (!safe || safe.startsWith('/')) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

export function isDirectVideoUrl(url: string | undefined | null): boolean {
  const safe = getSafeUrl(url);
  if (!safe) return false;
  const cleanPath = safe.split('?')[0].toLowerCase();
  return cleanPath.endsWith('.mp4') || cleanPath.endsWith('.webm');
}
