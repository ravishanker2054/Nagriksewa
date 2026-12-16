import { ExternalLink, PlayCircle } from 'lucide-react';
import { extractYouTubeEmbedUrl, getSafeUrl, isDirectVideoUrl } from '../lib/media';
import { SafeImage } from './SafeImage';
import { useLanguage } from '../context/LanguageContext';

interface RichMediaViewerProps {
  imageUrl?: string | null;
  videoUrl?: string | null;
  alt?: string;
  compact?: boolean;
}

export function RichMediaViewer({
  imageUrl,
  videoUrl,
  alt = 'Attached media',
  compact = false,
}: RichMediaViewerProps) {
  const { t } = useLanguage();
  const safeImg = getSafeUrl(imageUrl);
  const safeVid = getSafeUrl(videoUrl);
  const ytEmbed = safeVid ? extractYouTubeEmbedUrl(safeVid) : null;
  const directVideo = safeVid ? isDirectVideoUrl(safeVid) : false;

  if (!safeImg && !safeVid) return null;

  return (
    <div className="space-y-3">
      {safeImg && (
        <div
          className={`overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 ${
            compact ? 'max-h-64' : 'max-h-[540px]'
          }`}
        >
          <SafeImage
            src={safeImg}
            alt={alt}
            fallbackTitle={alt}
            className={`w-full object-cover ${compact ? 'h-56' : 'max-h-[540px]'}`}
          />
        </div>
      )}

      {safeVid && ytEmbed && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm">
          <iframe
            src={ytEmbed}
            title={alt}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      )}

      {safeVid && !ytEmbed && directVideo && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-sm">
          <video
            src={safeVid}
            controls
            playsInline
            preload="metadata"
            className={`w-full ${compact ? 'max-h-64' : 'max-h-[540px]'}`}
          >
            {t('Your browser does not support video playback.', 'तपाईंको ब्राउजरले भिडियो सपोर्ट गर्दैन।')}
          </video>
        </div>
      )}

      {safeVid && !ytEmbed && !directVideo && (
        <a
          href={safeVid}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F5F8FC] px-4 py-3 text-sm font-medium text-[#102A43] hover:border-[#2385D1] transition-colors"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <PlayCircle className="w-5 h-5 text-[#159447] shrink-0" aria-hidden="true" />
            <span className="truncate">{t('Watch Attached Video Guide', 'संलग्न भिडियो गाइड हेर्नुहोस्')}</span>
          </span>
          <ExternalLink className="w-4 h-4 text-[#2385D1] shrink-0" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
