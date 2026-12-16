import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileCheck2,
  Landmark,
  Pause,
  Play,
  Send,
  Youtube,
} from 'lucide-react';
import type { ServiceCategory, ServiceItem } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from './SafeImage';

interface HomeServicesDirectoryCarouselProps {
  services: ServiceItem[];
  categories: ServiceCategory[];
  defaultYoutubeUrl?: string;
}

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  'personal-citizen-documents': '/src/assets/images/category_citizen_docs_1796396249539.jpg',
  'government-employment': '/src/assets/images/office_directory_nepal_1796396250525.jpg',
  'tax-finance': '/src/assets/images/office_directory_nepal_1796396250525.jpg',
  'company-business': '/src/assets/images/booking_gov_billing_esewa_1796465988396.jpg',
  transport: '/src/assets/images/booking_ev_bus_nepal_1796465988254.jpg',
  'land-property': '/src/assets/images/office_directory_nepal_1796396250525.jpg',
  'local-government': '/src/assets/images/civic_notice_bulletin_1796464403091.jpg',
  'foreign-employment': '/src/assets/images/booking_flight_nepal_1796465988053.jpg',
  'agriculture-livestock': '/src/assets/images/hero_nepal_digital_1796396250320.jpg',
  'health-social': '/src/assets/images/category_citizen_docs_1796396249539.jpg',
  'education-services': '/src/assets/images/booking_education_abroad_1796465988178.jpg',
  'legal-services': '/src/assets/images/document_assistance_center_1796396251172.jpg',
  'document-center': '/src/assets/images/document_assistance_center_1796396251172.jpg',
};

interface ParsedStep {
  step?: number;
  titleEn?: string;
  titleNe?: string;
}

export function HomeServicesDirectoryCarousel({
  services,
  categories,
  defaultYoutubeUrl,
}: HomeServicesDirectoryCarouselProps) {
  const { lang, t } = useLanguage();
  const [selectedCatSlug, setSelectedCatSlug] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const categoryById = useMemo(() => {
    const map = new Map<number, ServiceCategory>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const activeCategoryTabs = useMemo(() => {
    return categories.filter((cat) => services.some((svc) => svc.categoryId === cat.id));
  }, [categories, services]);

  const visibleServices = useMemo(() => {
    if (selectedCatSlug === 'all') return services;
    const matchedCat = categories.find((c) => c.slug === selectedCatSlug);
    if (!matchedCat) return services;
    return services.filter((s) => s.categoryId === matchedCat.id);
  }, [services, categories, selectedCatSlug]);

  const slideCount = visibleServices.length;
  const clampedIndex = slideCount > 0 ? Math.min(activeIndex, slideCount - 1) : 0;

  useEffect(() => {
    if (isHovered || userPaused || slideCount <= 1) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= slideCount - 1 ? 0 : prev + 1));
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isHovered, userPaused, slideCount]);

  if (services.length === 0) {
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

  const handleCategoryChange = (slug: string) => {
    setSelectedCatSlug(slug);
    setActiveIndex(0);
  };

  return (
    <section
      className="bg-gradient-to-b from-[#EFF6FF] via-white to-[#F0FDF4] border-b border-[#DCE0E5] py-6 sm:py-8"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-roledescription="carousel"
      aria-label={t('Complete Citizen Service Directory Carousel', 'सम्पूर्ण नागरिक सेवा निर्देशिका स्लाइड')}
    >
      <div className="w-full max-w-[1360px] mx-auto px-3 sm:px-6 space-y-4">
        {/* Highlighted Directory Carousel Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[13px] sm:text-[14px] font-extrabold uppercase tracking-wide text-[#1877F2]">
              <FileCheck2 className="w-4 h-4 text-[#159447]" aria-hidden="true" />
              <span>
                {t(
                  'Complete Citizen Service Directory · Slide & Apply Directly',
                  'सम्पूर्ण नागरिक सेवा निर्देशिका · प्रत्येक सेवा क्रमशः हेर्नुहोस् र आवेदन दिनुहोस्'
                )}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#102A43] tracking-tight leading-tight">
              {t(
                'Browse All Citizen Services One by One & Apply Now',
                'सबै नागरिक सेवाहरूको सूची एक-एक गरी हेर्नुहोस् र तुरुन्त आवेदन दिनुहोस्'
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {slideCount > 0 && (
              <span className="px-3 py-1.5 rounded-full bg-white border border-[#DCE0E5] text-[13px] font-mono tabular-nums font-bold text-[#102A43]">
                {String(clampedIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
              </span>
            )}
            {slideCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  className="w-10 h-10 rounded-full border border-[#DCE0E5] bg-white hover:bg-[#F0F2F5] text-[#102A43] flex items-center justify-center transition-colors shadow-2xs"
                  aria-label={userPaused ? t('Resume slide show', 'स्लाइड सुरु गर्नुहोस्') : t('Pause slide show', 'स्लाइड रोक्नुहोस्')}
                >
                  {userPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={goPrev}
                  className="w-10 h-10 rounded-full border border-[#DCE0E5] bg-white hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] text-[#102A43] flex items-center justify-center transition-colors shadow-2xs"
                  aria-label={t('Previous service', 'अघिल्लो सेवा')}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="w-10 h-10 rounded-full border border-[#DCE0E5] bg-white hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] text-[#102A43] flex items-center justify-center transition-colors shadow-2xs"
                  aria-label={t('Next service', 'अर्को सेवा')}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#1B3B5A] text-white text-[14px] font-bold transition-colors whitespace-nowrap shadow-xs"
            >
              <span>{t('View All Services', 'सबै सेवाहरू हेर्नुहोस्')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Interactive Category Quick-Filter Links */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors border ${
              selectedCatSlug === 'all'
                ? 'bg-[#1877F2] text-white border-[#1877F2] shadow-xs'
                : 'bg-white text-[#102A43] border-[#DCE0E5] hover:border-[#1877F2]'
            }`}
          >
            {t('All Services', 'सबै सेवा')} ({services.length})
          </button>
          {activeCategoryTabs.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors border ${
                selectedCatSlug === cat.slug
                  ? 'bg-[#159447] text-white border-[#159447] shadow-xs'
                  : 'bg-white text-[#102A43] border-[#DCE0E5] hover:border-[#159447]'
              }`}
            >
              {t(cat.nameEn, cat.nameNe)}
            </button>
          ))}
        </div>

        {/* Full-Page Sliding Service Showcase */}
        <div className="relative overflow-hidden rounded-2xl border-2 border-[#DCE0E5] bg-white shadow-[0_6px_24px_rgba(16,42,67,0.08)]">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${clampedIndex * 100}%)` }}
          >
            {visibleServices.map((svc, idx) => {
              const cat = categoryById.get(svc.categoryId);
              const fallbackImg =
                (cat && CATEGORY_FALLBACK_IMAGES[cat.slug]) ||
                '/src/assets/images/category_citizen_docs_1796396249539.jpg';
              const safeImg = getSafeUrl(svc.imageUrl) || fallbackImg;
              const safeOfficial = getSafeUrl(svc.officialUrl);
              const safeVideo = getSafeUrl(svc.youtubeUrl || defaultYoutubeUrl);

              let previewSteps: ParsedStep[] = [];
              try {
                const parsed = JSON.parse(svc.stepsJson || '[]');
                if (Array.isArray(parsed)) previewSteps = parsed.slice(0, 3);
              } catch {
                previewSteps = [];
              }

              return (
                <article
                  key={svc.id}
                  aria-hidden={idx !== clampedIndex}
                  className="w-full flex-none grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  {/* Left Highlight Content Column */}
                  <div className="lg:col-span-7 xl:col-span-8 p-5 sm:p-7 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-[13px]">
                        {cat && (
                          <Link
                            to={`/services?category=${encodeURIComponent(cat.slug)}`}
                            tabIndex={idx === clampedIndex ? 0 : -1}
                            className="px-3 py-1 rounded-full bg-[#E7F3FF] text-[#1877F2] font-bold hover:bg-[#D4E9FF] transition-colors"
                          >
                            {t(cat.nameEn, cat.nameNe)}
                          </Link>
                        )}
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#159447] font-bold">
                          <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                          <span>{formatNepaliStatus(svc.verificationStatus, lang)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#65676B] font-medium">
                          <Landmark className="w-4 h-4 text-[#102A43]" aria-hidden="true" />
                          <span>{t(svc.authorityEn, svc.authorityNe)}</span>
                        </span>
                      </div>

                      {/* Large Highlight Heading */}
                      <h3 className="font-display font-extrabold text-xl sm:text-2xl lg:text-[1.75rem] text-[#102A43] leading-snug">
                        <Link
                          to={`/services/${svc.slug}`}
                          tabIndex={idx === clampedIndex ? 0 : -1}
                          className="hover:text-[#1877F2] transition-colors"
                        >
                          {t(svc.titleEn, svc.titleNe)}
                        </Link>
                      </h3>

                      <p className="text-[15px] sm:text-[16px] text-[#374151] leading-relaxed">
                        {t(svc.summaryEn, svc.summaryNe)}
                      </p>

                      {previewSteps.length > 0 && (
                        <div className="bg-[#F8FAFC] border border-[#E4E6EB] rounded-xl p-3.5 space-y-1.5">
                          <div className="text-[12.5px] font-bold uppercase tracking-wide text-[#1877F2]">
                            {t('Key Procedure Steps:', 'मुख्य प्रक्रिया चरणहरू:')}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {previewSteps.map((st, sIdx) => (
                              <div
                                key={sIdx}
                                className="flex items-start gap-1.5 text-[13px] text-[#050505] font-medium leading-snug"
                              >
                                <CheckCircle2
                                  className="w-4 h-4 text-[#159447] shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span className="line-clamp-2">
                                  {t(st.titleEn || '', st.titleNe || st.titleEn || '')}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px]">
                        <div className="bg-[#FFFBEB] border border-amber-200 rounded-xl px-3.5 py-2.5">
                          <div className="font-bold text-amber-900">
                            {t('NagrikSewa Assistance Fee', 'नागरिक सेवा सहायता शुल्क')}
                          </div>
                          <div className="font-mono-tabular font-extrabold text-[15px] text-[#102A43]">
                            {svc.assistanceFeeNpr > 0
                              ? `NPR ${svc.assistanceFeeNpr.toLocaleString()}`
                              : t('Free Guidance / Standard Desk', 'निःशुल्क मार्गदर्शन')}
                          </div>
                        </div>
                        <div className="bg-[#F0F9FF] border border-sky-200 rounded-xl px-3.5 py-2.5">
                          <div className="font-bold text-sky-900 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Processing & Authority', 'समय र निकाय')}</span>
                          </div>
                          <div className="text-[#102A43] font-semibold line-clamp-1">
                            {t(svc.processingTimeEn, svc.processingTimeNe)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Connected CTA Buttons including Apply Now */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4E6EB]">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={`/request-service?service=${encodeURIComponent(svc.slug)}`}
                          tabIndex={idx === clampedIndex ? 0 : -1}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#159447] to-[#117A3B] hover:from-[#12803c] hover:to-[#0d6530] text-white text-[15px] font-extrabold shadow-sm transition-all whitespace-nowrap"
                        >
                          <Send className="w-4 h-4" aria-hidden="true" />
                          <span>{t('Apply Now', 'अहिले आवेदन दिनुहोस्')}</span>
                        </Link>
                        <Link
                          to={`/services/${svc.slug}`}
                          tabIndex={idx === clampedIndex ? 0 : -1}
                          className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[14px] font-bold transition-colors whitespace-nowrap"
                        >
                          <span>{t('Full Guide & Documents', 'कागजात र प्रक्रिया हेर्नुहोस्')}</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {safeOfficial && (
                          <a
                            href={safeOfficial}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={idx === clampedIndex ? 0 : -1}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE0E5] bg-[#F8FAFC] hover:border-[#1877F2] text-[#102A43] text-[13px] font-bold transition-colors whitespace-nowrap"
                          >
                            <span>{t('Official Portal', 'आधिकारिक पोर्टल')}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-[#1877F2]" aria-hidden="true" />
                          </a>
                        )}
                        {safeVideo && (
                          <a
                            href={safeVideo}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={idx === clampedIndex ? 0 : -1}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-bold transition-colors whitespace-nowrap"
                          >
                            <Youtube className="w-4 h-4" aria-hidden="true" />
                            <span>{t('Video Guide', 'भिडियो')}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Media Showcase */}
                  <Link
                    to={`/services/${svc.slug}`}
                    tabIndex={idx === clampedIndex ? 0 : -1}
                    className="lg:col-span-5 xl:col-span-4 relative min-h-[250px] sm:min-h-[300px] lg:min-h-[360px] bg-[#102A43] overflow-hidden group block"
                  >
                    <SafeImage
                      src={safeImg}
                      alt={t(svc.titleEn, svc.titleNe)}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#0B1E30]/85 via-[#0B1E30]/20 to-transparent pointer-events-none"
                      aria-hidden="true"
                    />
                    <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#159447] text-white text-xs font-bold shadow">
                      {t('Service Directory', 'सेवा निर्देशिका')}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                      <div className="text-xs font-semibold text-emerald-300 uppercase tracking-wide">
                        {t(svc.authorityEn, svc.authorityNe)}
                      </div>
                      <div className="font-display font-bold text-lg leading-snug line-clamp-2">
                        {t(svc.titleEn, svc.titleNe)}
                      </div>
                      <div className="text-xs text-white/85 font-mono tabular-nums pt-0.5">
                        {String(idx + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
                      </div>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        </div>

        {/* Interactive Slide Dots */}
        {slideCount > 1 && (
          <div className="flex items-center justify-center flex-wrap gap-1.5">
            {visibleServices.map((svc, idx) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`${t('Show service', 'सेवा हेर्नुहोस्')} ${idx + 1}: ${t(svc.titleEn, svc.titleNe)}`}
                className={`h-2 rounded-full transition-all shrink-0 ${
                  idx === clampedIndex ? 'w-7 bg-[#1877F2]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
