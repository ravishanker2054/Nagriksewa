import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Images,
  Maximize2,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { HeroCarouselPhotoItem } from '../context/DataContext';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from './SafeImage';

interface HeroPhotoCarouselProps {
  photos: HeroCarouselPhotoItem[];
  isAdmin?: boolean;
}

export function HeroPhotoCarousel({ photos, isAdmin = false }: HeroPhotoCarouselProps) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(5);
  const [isHovered, setIsHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    const syncBreakpoint = () => {
      if (window.innerWidth < 480) {
        setCardsPerView(2);
      } else if (window.innerWidth < 768) {
        setCardsPerView(3);
      } else if (window.innerWidth < 1024) {
        setCardsPerView(4);
      } else if (window.innerWidth < 1400) {
        setCardsPerView(5);
      } else {
        setCardsPerView(6);
      }
    };
    syncBreakpoint();
    window.addEventListener('resize', syncBreakpoint);
    return () => window.removeEventListener('resize', syncBreakpoint);
  }, []);

  const maxIndex = Math.max(0, photos.length - cardsPerView);
  const clampedIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    if (isHovered || userPaused || lightboxIndex !== null || maxIndex === 0) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isHovered, userPaused, lightboxIndex, maxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev === null ? null : prev <= 0 ? photos.length - 1 : prev - 1));
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : prev >= photos.length - 1 ? 0 : prev + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, photos.length]);

  if (!photos || photos.length === 0) {
    return null;
  }

  const slidePrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const slideNext = () => {
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const activeLightbox = lightboxIndex !== null ? photos[lightboxIndex] : null;

  const renderCardAction = (linkUrl: string, label: string, className: string) => {
    const clean = (linkUrl || '/services').trim();
    if (clean.startsWith('/')) {
      return (
        <Link to={clean} className={className}>
          <span>{label}</span>
          <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
        </Link>
      );
    }
    const safeExternal = getSafeUrl(clean);
    if (!safeExternal) return null;
    return (
      <a href={safeExternal} target="_blank" rel="noopener noreferrer" className={className}>
        <span>{label}</span>
        <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
      </a>
    );
  };

  return (
    <div
      className="w-full space-y-2"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={t('Service Posters & Platform Showcase Carousel', 'नागरिक सेवा पोस्टर तथा ग्यालरी स्लाइड')}
    >
      {/* Compact Full-Width Carousel Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#102A43] text-white shrink-0">
            <Images className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <h2 className="text-xs sm:text-sm font-bold text-[#102A43] tracking-tight truncate">
            {t(
              `Service Posters & Highlights (${photos.length})`,
              `नागरिक सेवा पोस्टर तथा झलक (${photos.length})`
            )}
          </h2>
          {isAdmin && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[11px] font-semibold text-[#102A43] transition-colors"
            >
              {t('Manage Photos', 'फोटो व्यवस्थापन')}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-mono-tabular font-semibold text-slate-500 mr-1">
            {clampedIndex + 1} / {Math.max(1, maxIndex + 1)}
          </span>
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            className="w-7 h-7 rounded-md border border-slate-300 bg-white hover:bg-[#F5F8FC] text-[#102A43] flex items-center justify-center transition-colors"
            aria-label={
              userPaused
                ? t('Resume carousel auto-play', 'स्लाइड स्वतः चल्ने सुरु गर्नुहोस्')
                : t('Pause carousel auto-play', 'स्लाइड रोक्नुहोस्')
            }
            title={userPaused ? t('Resume', 'सुरु') : t('Pause', 'रोक्नुहोस्')}
          >
            {userPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={slidePrev}
            className="w-7 h-7 rounded-md border border-slate-300 bg-white hover:bg-[#F5F8FC] text-[#102A43] flex items-center justify-center transition-colors"
            aria-label={t('Previous photo cards', 'अघिल्लो तस्बिरहरू')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={slideNext}
            className="w-7 h-7 rounded-md border border-slate-300 bg-white hover:bg-[#F5F8FC] text-[#102A43] flex items-center justify-center transition-colors"
            aria-label={t('Next photo cards', 'अर्को तस्बिरहरू')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Full-Width Compact Height Poster Cards Track */}
      <div className="overflow-hidden -mx-1">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{
            transform: `translateX(-${(clampedIndex * 100) / cardsPerView}%)`,
          }}
        >
          {photos.map((item, idx) => {
            const safeSrc = getSafeUrl(item.imageUrl);
            const title = t(item.titleEn, item.titleNe);
            const badge = t(item.badgeEn, item.badgeNe);

            return (
              <div
                key={item.id}
                className="shrink-0 px-1"
                style={{ width: `${100 / cardsPerView}%` }}
              >
                <article className="bg-white border border-slate-200 hover:border-[#2385D1] rounded-lg overflow-hidden shadow-xs hover:shadow-sm transition-all flex flex-col">
                  {/* Compact landscape-friendly poster container */}
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="relative w-full h-28 sm:h-32 lg:h-36 bg-gradient-to-br from-slate-50 via-white to-slate-100 border-b border-slate-100 overflow-hidden group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2385D1]"
                    aria-label={t(`View poster: ${title}`, `पोस्टर हेर्नुहोस्: ${title}`)}
                  >
                    <SafeImage
                      src={safeSrc}
                      alt={title}
                      fallbackTitle={title}
                      className="w-full h-full object-contain p-1 transition-transform duration-300 group-hover:scale-[1.03]"
                    />

                    {badge && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#102A43]/90 text-white text-[9px] font-semibold tracking-wide">
                        {badge}
                      </span>
                    )}

                    <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded bg-white/95 border border-slate-200 text-[#102A43] flex items-center justify-center opacity-85 group-hover:opacity-100 shadow-xs">
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </button>

                  {/* Compact uniform footer */}
                  <div className="px-2.5 py-2 h-[60px] flex flex-col justify-between bg-white">
                    <h3 className="font-display font-bold text-xs text-[#102A43] line-clamp-1 leading-tight">
                      {title}
                    </h3>

                    <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className="font-semibold text-slate-500 hover:text-[#102A43] truncate"
                      >
                        {t('Preview', 'हेर्नुहोस्')}
                      </button>
                      {renderCardAction(
                        item.linkUrl,
                        t('Open', 'खोल्नुहोस्'),
                        'inline-flex items-center gap-0.5 font-semibold text-[#159447] hover:underline shrink-0'
                      )}
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>

      {/* Minimal Pagination Dots */}
      {maxIndex > 0 && (
        <div className="flex items-center justify-center gap-1 pt-0.5">
          {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={t(`Go to slide ${idx + 1}`, `स्लाइड ${idx + 1} मा जानुहोस्`)}
              className={`h-1 rounded-full transition-all ${
                clampedIndex === idx ? 'w-5 bg-[#102A43]' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      )}

      {/* Full-Resolution Poster Lightbox Modal */}
      {activeLightbox && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={t(activeLightbox.titleEn, activeLightbox.titleNe)}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#102A43] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-[#68D391] font-semibold">
                  {t(activeLightbox.badgeEn || 'NagrikSewa Showcase', activeLightbox.badgeNe || 'नागरिक सेवा')}
                  {' · '}
                  {lightboxIndex + 1} / {photos.length}
                </div>
                <h2 className="font-display font-bold text-sm sm:text-base truncate">
                  {t(activeLightbox.titleEn, activeLightbox.titleNe)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
                aria-label={t('Close preview', 'बन्द गर्नुहोस्')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex-1 min-h-[260px] bg-slate-100 flex items-center justify-center overflow-auto p-3">
              <SafeImage
                src={getSafeUrl(activeLightbox.imageUrl)}
                alt={t(activeLightbox.titleEn, activeLightbox.titleNe)}
                fallbackTitle={t(activeLightbox.titleEn, activeLightbox.titleNe)}
                className="max-h-[68vh] w-auto max-w-full object-contain rounded-lg shadow-xs bg-white"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : prev <= 0 ? photos.length - 1 : prev - 1
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#102A43] border border-slate-300 shadow-md flex items-center justify-center"
                    aria-label={t('Previous poster', 'अघिल्लो पोस्टर')}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : prev >= photos.length - 1 ? 0 : prev + 1
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#102A43] border border-slate-300 shadow-md flex items-center justify-center"
                    aria-label={t('Next poster', 'अर्को पोस्टर')}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                {t(activeLightbox.subtitleEn, activeLightbox.subtitleNe)}
              </p>
              <div className="flex items-center gap-2 ml-auto">
                {renderCardAction(
                  activeLightbox.linkUrl,
                  t('Go to Service Page', 'सेवा पृष्ठमा जानुहोस्'),
                  'inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs sm:text-sm font-semibold transition-colors'
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
