import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Newspaper,
  Pause,
  Play,
  PlayCircle,
} from 'lucide-react';
import type { NewsItem } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from './SafeImage';

interface HomeNewsCarouselProps {
  news: NewsItem[];
  isAdmin?: boolean;
}

export type NewsCarouselFilter = 'all' | 'highlight';

export function HomeNewsCarousel({ news, isAdmin = false }: HomeNewsCarouselProps) {
  const { lang, t } = useLanguage();
  const [filterMode, setFilterMode] = useState<NewsCarouselFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const orderedNews = useMemo(() => {
    return [...news].sort((a, b) => {
      const dateCompare = (b.publishedDate || '').localeCompare(a.publishedDate || '');
      if (dateCompare !== 0) return dateCompare;
      return (b.id || 0) - (a.id || 0);
    });
  }, [news]);

  const highlightedNews = useMemo(
    () => orderedNews.filter((item) => Boolean(item.isHighlight)),
    [orderedNews]
  );

  const visibleSlides = useMemo(
    () => (filterMode === 'highlight' ? highlightedNews : orderedNews),
    [filterMode, highlightedNews, orderedNews]
  );

  const slideCount = visibleSlides.length;
  const clampedIndex = slideCount > 0 ? Math.min(activeIndex, slideCount - 1) : 0;

  const handleSelectFilter = (nextFilter: NewsCarouselFilter) => {
    setFilterMode(nextFilter);
    setActiveIndex(0);
  };

  useEffect(() => {
    if (isHovered || userPaused || slideCount <= 1) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= slideCount - 1 ? 0 : prev + 1));
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isHovered, userPaused, slideCount]);

  if (orderedNews.length === 0) {
    return null;
  }

  const goPrev = () => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev <= 0 ? slideCount - 1 : prev - 1));
  };

  const goNext = () => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev >= slideCount - 1 ? 0 : prev + 1));
  };

  return (
    <div
      className="w-full space-y-2.5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label={t('Latest News & Official Notices Carousel', 'ताजा समाचार तथा आधिकारिक सूचना स्लाइड')}
    >
      {/* Classic Masthead Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#10243A] text-[#C9A45C] shrink-0">
              <Newspaper className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 className="font-editorial font-bold text-lg sm:text-xl text-[#10243A] tracking-tight whitespace-nowrap">
              {t('News & Notices', 'समाचार तथा सूचना')}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label={t('Filter news and notices', 'समाचार र सूचना छान्नुहोस्')}
            className="inline-flex items-center p-1 rounded-full bg-[#F8F6F0] border border-[#E7E3DA]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'all'}
              onClick={() => handleSelectFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold transition-colors whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-[#10243A] text-[#F8F6F0] shadow-2xs'
                  : 'text-[#526273] hover:text-[#10243A]'
              }`}
            >
              {t('All', 'सबै')} ({orderedNews.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'highlight'}
              onClick={() => handleSelectFilter('highlight')}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold transition-colors whitespace-nowrap ${
                filterMode === 'highlight'
                  ? 'bg-[#167B62] text-white shadow-2xs'
                  : 'text-[#526273] hover:text-[#10243A]'
              }`}
            >
              {t('Highlight', 'मुख्य सूचना')} ({highlightedNews.length})
            </button>
          </div>

          {isAdmin && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg bg-[#F8F6F0] hover:border-[#C9A45C] border border-[#E7E3DA] text-[13px] font-semibold text-[#10243A] transition-colors whitespace-nowrap"
            >
              {t('Manage', 'व्यवस्थापन')}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2">
          {slideCount > 0 && (
            <span className="text-[13px] font-mono-tabular font-semibold text-[#526273] mr-1">
              {String(clampedIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
            </span>
          )}
          {slideCount > 1 && (
            <>
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                className="w-9 h-9 rounded-full border border-[#E7E3DA] bg-[#F8F6F0] hover:border-[#C9A45C] text-[#10243A] flex items-center justify-center transition-colors"
                aria-label={
                  userPaused
                    ? t('Resume news auto-slide', 'समाचार स्लाइड स्वतः चल्ने सुरु गर्नुहोस्')
                    : t('Pause news auto-slide', 'समाचार स्लाइड रोक्नुहोस्')
                }
                title={userPaused ? t('Resume', 'सुरु') : t('Pause', 'रोक्नुहोस्')}
              >
                {userPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={goPrev}
                className="w-9 h-9 rounded-full border border-[#E7E3DA] bg-[#F8F6F0] hover:border-[#C9A45C] text-[#10243A] flex items-center justify-center transition-colors"
                aria-label={t('Previous notice', 'अघिल्लो सूचना')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                className="w-9 h-9 rounded-full border border-[#E7E3DA] bg-[#F8F6F0] hover:border-[#C9A45C] text-[#10243A] flex items-center justify-center transition-colors"
                aria-label={t('Next notice', 'अर्को सूचना')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
          <Link
            to="/news"
            className="inline-flex items-center gap-1.5 ml-1 px-3.5 py-2 rounded-xl border border-[#E7E3DA] bg-[#F8F6F0] hover:border-[#C9A45C] text-[13px] font-bold text-[#10243A] transition-colors whitespace-nowrap"
          >
            <span>{t('All News', 'सबै समाचार')}</span>
            <ArrowRight className="w-4 h-4 text-[#C9A45C]" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Broadsheet Sliding Frame */}
      {slideCount === 0 ? (
        <div className="bg-[#F8F6F0] border border-[#E7E3DA] rounded-2xl px-5 py-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-editorial font-bold text-base text-[#10243A]">
              {t('No highlighted notices selected yet.', 'हाल कुनै मुख्य (हाइलाइट) सूचना तोकिएको छैन।')}
            </p>
            <p className="text-[14px] text-[#526273] mt-1">
              {t(
                'Switch to All to browse every verified notice or highlight one from the Admin Panel.',
                'सबै सूचना हेर्न "सबै" विकल्प छान्नुहोस्।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSelectFilter('all')}
            className="ns-btn ns-btn-navy text-[14px]"
          >
            {t('View All Notices', 'सबै सूचना हेर्नुहोस्')}
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl border border-[#E7E3DA] bg-white shadow-[0_2px_12px_rgba(16,36,58,0.04)]">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${clampedIndex * 100}%)` }}
          >
            {visibleSlides.map((item, idx) => {
              const safeImg = getSafeUrl(item.imageUrl);
              const safeVideo = getSafeUrl(item.videoUrl);
              const safeSource = getSafeUrl(item.sourceUrl);
              const headline = t(item.titleEn, item.titleNe);
              const summary = t(item.summaryEn || item.bodyEn, item.summaryNe || item.bodyNe);
              const isNewestSlide = idx === 0 && filterMode === 'all';

              return (
                <article
                  key={item.id}
                  aria-hidden={idx !== clampedIndex}
                  className="w-full flex-none grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  <div
                    className={`${
                      safeImg ? 'lg:col-span-7 xl:col-span-8' : 'lg:col-span-12'
                    } p-4 sm:px-6 sm:py-5 flex flex-col justify-between gap-3.5`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[#526273]">
                        <span className="font-bold text-[#10243A]">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <time className="font-mono-tabular">{item.publishedDate}</time>
                        {item.nepaliDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.nepaliDate}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="text-[#167B62] font-semibold">
                          {formatNepaliStatus(item.verificationStatus, lang)}
                        </span>
                        {item.isHighlight && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#E66A42] font-semibold">
                              {t('Highlighted', 'मुख्य सूचना')}
                            </span>
                          </>
                        )}
                        {isNewestSlide && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#173B5E] font-bold">
                              {t('Latest', 'नयाँ')}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-editorial font-bold text-xl sm:text-2xl lg:text-[1.6rem] text-[#10243A] leading-snug text-balance line-clamp-2 max-w-3xl">
                        <Link
                          to={`/news/${item.slug}`}
                          tabIndex={idx === clampedIndex ? 0 : -1}
                          className="hover:text-[#173B5E] transition-colors focus:outline-none focus:underline"
                        >
                          {headline}
                        </Link>
                      </h3>

                      <p className="text-[15px] text-[#526273] leading-relaxed line-clamp-2 max-w-3xl">
                        {summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7E3DA]">
                      <div className="text-[13px] text-[#526273] flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#10243A] truncate">
                          {t('Source:', 'स्रोत:')} {item.sourceName}
                        </span>
                        {safeSource && (
                          <a
                            href={safeSource}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={idx === clampedIndex ? 0 : -1}
                            className="inline-flex items-center gap-1 text-[#173B5E] font-semibold hover:text-[#167B62] hover:underline whitespace-nowrap"
                          >
                            <span>{t('Official Link', 'आधिकारिक लिङ्क')}</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {safeVideo && (
                          <Link
                            to={`/news/${item.slug}`}
                            tabIndex={idx === clampedIndex ? 0 : -1}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E7E3DA] bg-[#F8F6F0] hover:border-[#C9A45C] text-[13px] font-semibold text-[#10243A] transition-colors whitespace-nowrap"
                          >
                            <PlayCircle className="w-4 h-4 text-[#167B62]" aria-hidden="true" />
                            <span>{t('Video', 'भिडियो')}</span>
                          </Link>
                        )}
                        <Link
                          to={`/news/${item.slug}`}
                          tabIndex={idx === clampedIndex ? 0 : -1}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10243A] hover:bg-[#173B5E] text-[#F8F6F0] text-[13px] font-bold transition-colors whitespace-nowrap"
                        >
                          <span>{t('Read Full Notice', 'पूरा पढ्नुहोस्')}</span>
                          <ArrowRight className="w-4 h-4 text-[#C9A45C]" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {safeImg && (
                    <Link
                      to={`/news/${item.slug}`}
                      tabIndex={idx === clampedIndex ? 0 : -1}
                      className="lg:col-span-5 xl:col-span-4 relative h-52 sm:h-60 lg:h-auto lg:min-h-[245px] bg-[#10243A] overflow-hidden group block"
                    >
                      <SafeImage
                        src={safeImg}
                        alt={headline}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-[#10243A]/85 via-[#10243A]/20 to-transparent pointer-events-none"
                        aria-hidden="true"
                      />

                      {safeVideo && (
                        <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#167B62] text-white text-xs font-semibold">
                          <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('Video', 'भिडियो')}</span>
                        </div>
                      )}

                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-white">
                        <span className="text-xs font-medium text-[#F8F6F0] truncate">
                          {item.sourceName}
                        </span>
                        <span className="text-xs font-mono-tabular text-[#EAD6A4] shrink-0">
                          {String(idx + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
                        </span>
                      </div>
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {slideCount > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {visibleSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`${t('Show notice', 'सूचना हेर्नुहोस्')} ${idx + 1}: ${t(
                slide.titleEn,
                slide.titleNe
              )}`}
              className={`h-1.5 rounded-full transition-all shrink-0 ${
                idx === clampedIndex
                  ? filterMode === 'highlight'
                    ? 'w-6 bg-[#167B62]'
                    : 'w-6 bg-[#C9A45C]'
                  : 'w-1.5 bg-[#E7E3DA] hover:bg-[#C9A45C]/60'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
