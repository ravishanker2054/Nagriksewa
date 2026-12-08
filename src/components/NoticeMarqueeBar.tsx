import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Megaphone, Share2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { normalizeSocialUrl, parseSocialLinks } from '../lib/socialLinks';
import { SocialAppLinks } from './SocialAppLinks';

const CATEGORY_LABELS: Record<string, { en: string; ne: string }> = {
  wecare4love: { en: 'Wecare4love', ne: 'Wecare4love' },
  emergency: { en: '24/7 Emergency', ne: '२४/७ आकस्मिक' },
  education: { en: 'Education', ne: 'शिक्षा' },
  shop: { en: 'Shop Now', ne: 'अनलाइन पसल' },
  bookings: { en: 'Travel & Bills', ne: 'बुकिङ र बिल' },
  gov_services: { en: 'Our Partner & Gov', ne: 'साझेदार र सेवा' },
  vacancies: { en: 'Job Vacancy', ne: 'रोजगारी' },
  business_near_me: { en: 'Business Near Me', ne: 'नजिकैको व्यवसाय' },
  general: { en: 'Notice', ne: 'सूचना' },
};

export function NoticeMarqueeBar() {
  const { marqueeNotices, siteSettings } = useData();
  const { t } = useLanguage();

  const activeNotices = (marqueeNotices || []).filter((item) => item.isActive !== false);
  const hasSocialLinks = useMemo(() => {
    const parsed = parseSocialLinks(siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl);
    return parsed.some((item) => item.isActive && normalizeSocialUrl(item.platform, item.url));
  }, [siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl]);

  if (activeNotices.length === 0 && !hasSocialLinks) return null;

  const getValidLink = (url: string) => {
    const trimmed = (url || '/').trim();
    if (trimmed.startsWith('/')) return trimmed;
    return '/';
  };

  return (
    <div className="w-full">
      {activeNotices.length > 0 && (
        <div
          className="w-full bg-gradient-to-r from-[#09192A] via-[#102A43] to-[#09192A] text-white border-b border-emerald-400/25 shadow-sm overflow-hidden"
          role="region"
          aria-label={t('Live Service Notices', 'ताजा सेवा सूचनाहरू')}
        >
          <div className="w-full flex items-stretch">
            {/* Highlighted Live Notice Label */}
            <div className="shrink-0 px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-[#D93829] to-[#B91C1C] text-white flex items-center gap-2 text-xs font-extrabold tracking-wider uppercase shadow-md z-20">
              <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{t('Live Notice', 'ताजा सूचना')}</span>
            </div>

            {/* Full-Width Smooth Scrolling Notice Track */}
            <div className="flex-1 overflow-hidden ns-marquee-wrap relative py-2 sm:py-2.5">
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#0B1E32] to-transparent z-10"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#0B1E32] to-transparent z-10"
                aria-hidden="true"
              />

              <div className="ns-marquee-track items-center">
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    aria-hidden={dupIdx === 1 ? 'true' : undefined}
                    className={`flex items-center gap-4 sm:gap-5 shrink-0 pr-4 sm:pr-5 ${
                      dupIdx === 1 ? 'ns-marquee-dup' : ''
                    }`}
                  >
                    {activeNotices.map((notice) => {
                      const accent = notice.highlightColor || '#159447';
                      const catLabel = CATEGORY_LABELS[notice.serviceCategory];
                      const badgeText = catLabel
                        ? t(catLabel.en, catLabel.ne)
                        : notice.serviceCategory;

                      return (
                        <Link
                          key={`${dupIdx}-${notice.id}`}
                          to={getValidLink(notice.linkUrl)}
                          tabIndex={dupIdx === 1 ? -1 : undefined}
                          className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.16] border border-white/10 hover:border-white/30 text-xs sm:text-[13px] text-slate-100 hover:text-white shadow-xs transition-all duration-150 whitespace-nowrap group"
                        >
                          <span
                            className="font-bold uppercase text-[10px] tracking-wider px-2 py-0.5 rounded text-white shrink-0"
                            style={{ backgroundColor: accent }}
                          >
                            {badgeText}
                          </span>
                          <span className="font-medium group-hover:underline underline-offset-2">
                            {t(notice.titleEn, notice.titleNe)}
                          </span>
                          <ChevronRight
                            className="w-3.5 h-3.5 text-white/55 group-hover:text-white group-hover:translate-x-0.5 transition-transform shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official NagrikSewa Social Channels & Mobile App Bar Directly Below Live Notice */}
      {hasSocialLinks && (
        <div
          className="w-full bg-gradient-to-r from-[#F8FAFC] via-white to-[#F0FDF4] border-b border-slate-200/90 shadow-2xs"
          role="region"
          aria-label={t('Official NagrikSewa Social Channels & Mobile App', 'नागरिक सेवाका आधिकारिक सामाजिक सञ्जाल र मोबाइल एप')}
        >
          <div className="w-full px-3 sm:px-6 lg:px-8 py-1.5 flex flex-nowrap md:flex-wrap items-center justify-between gap-2.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-6 h-6 rounded-md bg-[#102A43] text-[#68D391] flex items-center justify-center shrink-0">
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-xs font-bold text-[#102A43]">
                  {t('Follow NagrikSewa', 'नागरिक सेवा फलो गर्नुहोस्')}
                </span>
                <span className="hidden xl:inline text-xs text-slate-500">
                  {t('· Official IDs, WhatsApp Support & Android App', '· आधिकारिक च्यानल, ह्वाट्सएप सहायता र मोबाइल एप')}
                </span>
              </div>
            </div>

            <SocialAppLinks variant="noticebar" className="shrink-0" />
          </div>
        </div>
      )}
    </div>
  );
}

