import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
  Users,
  Youtube,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { NewsItem, ServiceItem } from '../context/DataContext';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from './SafeImage';

export interface CarouselMentorHighlight {
  uid: string;
  fullName: string;
  headline: string;
  expertise: string;
  followersCount: number;
  postsCount: number;
}

interface FeaturedCarouselProps {
  news: NewsItem[];
  services: ServiceItem[];
  mentors?: CarouselMentorHighlight[];
}

interface CarouselCard {
  id: string;
  kindLabelEn: string;
  kindLabelNe: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  metaEn: string;
  metaNe: string;
  imageUrl: string;
  hasVideo: boolean;
  to: string;
  ctaEn: string;
  ctaNe: string;
}

export function FeaturedCarousel({ news, services, mentors = [] }: FeaturedCarouselProps) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(3);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const syncBreakpoint = () => {
      if (window.innerWidth < 640) {
        setCardsPerView(1);
      } else if (window.innerWidth < 1024) {
        setCardsPerView(2);
      } else {
        setCardsPerView(3);
      }
    };
    syncBreakpoint();
    window.addEventListener('resize', syncBreakpoint);
    return () => window.removeEventListener('resize', syncBreakpoint);
  }, []);

  const cards = useMemo<CarouselCard[]>(() => {
    const deck: CarouselCard[] = [];

    news.slice(0, 4).forEach((n, idx) => {
      const fallbackImg =
        idx % 2 === 0
          ? '/src/assets/images/civic_notice_bulletin_1796464403091.jpg'
          : '/src/assets/images/office_directory_nepal_1796396250525.jpg';
      deck.push({
        id: `news-${n.id}`,
        kindLabelEn: n.category || 'Official Notice',
        kindLabelNe: n.category || 'आधिकारिक सूचना',
        titleEn: n.titleEn,
        titleNe: n.titleNe,
        summaryEn: n.summaryEn,
        summaryNe: n.summaryNe,
        metaEn: `${n.publishedDate}${n.nepaliDate ? ` · ${n.nepaliDate}` : ''}`,
        metaNe: `${n.nepaliDate || n.publishedDate}`,
        imageUrl: getSafeUrl(n.imageUrl) || fallbackImg,
        hasVideo: Boolean(getSafeUrl(n.videoUrl)),
        to: `/news/${n.slug}`,
        ctaEn: 'Read Notice',
        ctaNe: 'सूचना पढ्नुहोस्',
      });
    });

    services
      .filter((s) => s.isPopular || s.isFeatured)
      .slice(0, 4)
      .forEach((s, idx) => {
        const fallbackImg =
          idx % 2 === 0
            ? '/src/assets/images/category_citizen_docs_1796396249539.jpg'
            : '/src/assets/images/document_assistance_center_1796396251172.jpg';
        deck.push({
          id: `svc-${s.id}`,
          kindLabelEn: 'Citizen Service Guide',
          kindLabelNe: 'नागरिक सेवा गाइड',
          titleEn: s.titleEn,
          titleNe: s.titleNe,
          summaryEn: s.summaryEn,
          summaryNe: s.summaryNe,
          metaEn: `${s.authorityEn}${s.assistanceFeeNpr > 0 ? ` · Guide NPR ${s.assistanceFeeNpr}` : ''}`,
          metaNe: `${s.authorityNe}`,
          imageUrl: fallbackImg,
          hasVideo: Boolean(getSafeUrl(s.youtubeUrl)),
          to: `/services/${s.slug}`,
          ctaEn: 'Open Guide',
          ctaNe: 'गाइड खोल्नुहोस्',
        });
      });

    if (mentors.length > 0) {
      const m = mentors[0];
      deck.splice(2, 0, {
        id: `partner-${m.uid}`,
        kindLabelEn: 'Our Partner Spotlight',
        kindLabelNe: 'हाम्रो साझेदार विशेष',
        titleEn: `${m.fullName} · ${m.headline}`,
        titleNe: `${m.fullName} · ${m.headline}`,
        summaryEn:
          m.expertise ||
          'Follow verified Our Partners, ask procedural questions, and share real citizen experiences in video, image, and text.',
        summaryNe:
          m.expertise ||
          'समुदायका साझेदारहरूलाई फलो गर्नुहोस्, प्रश्न सोध्नुहोस् र भिडियो, फोटो तथा लेखमार्फत अनुभव साटासाट गर्नुहोस्।',
        metaEn: `${m.followersCount} Followers · ${m.postsCount} Posts`,
        metaNe: `${m.followersCount} फलोअर्स · ${m.postsCount} पोस्ट`,
        imageUrl: '/src/assets/images/community_mentors_nepal_1796464401292.jpg',
        hasVideo: false,
        to: `/partners/${encodeURIComponent(m.uid)}`,
        ctaEn: 'Visit Partner Profile',
        ctaNe: 'साझेदार प्रोफाइल हेर्नुहोस्',
      });
    } else {
      deck.splice(2, 0, {
        id: 'partner-hub',
        kindLabelEn: 'Community & Our Partner Network',
        kindLabelNe: 'समुदाय र साझेदार नेटवर्क',
        titleEn: 'Share Guides, Videos & Partner Answers Together',
        titleNe: 'भिडियो, तस्बिर र अनुभव साझा गरी एकअर्कालाई सिकाउनुहोस्',
        summaryEn:
          'Every NagrikSewa partner and member can share guides, publish video or photo walkthroughs, ask questions, and follow trusted advisors.',
        summaryNe:
          'नागरिक सेवाका प्रत्येक साझेदार र सदस्यले प्रश्नको उत्तर दिन, भिडियो वा फोटो गाइड राख्न र फलो गर्न सक्छन्।',
        metaEn: 'Our Partner Network · Text, Photo & Video',
        metaNe: 'साझेदार नेटवर्क · लेख, फोटो र भिडियो',
        imageUrl: '/src/assets/images/community_mentors_nepal_1796464401292.jpg',
        hasVideo: false,
        to: '/partners',
        ctaEn: 'Explore Our Partners',
        ctaNe: 'साझेदार नेटवर्क हेर्नुहोस्',
      });
    }

    return deck;
  }, [news, services, mentors]);

  const maxIndex = Math.max(0, cards.length - cardsPerView);
  const clampedIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    if (isPaused || maxIndex === 0) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused, maxIndex]);

  if (cards.length === 0) return null;

  const slidePrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const slideNext = () => {
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  return (
    <section
      className="bg-[#F8F6F0] border-b border-[#E7E3DA] py-8 sm:py-10"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label={t('Featured Updates & Service Highlights Carousel', 'प्रमुख सूचना र सेवा स्लाइड क्यारोसेल')}
    >
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <div className="text-[13px] font-bold uppercase tracking-wider text-[#167B62]">
              {t('Featured Highlights & Media Bulletins', 'प्रमुख आकर्षण र मिडिया बुलेटिन')}
            </div>
            <h2 className="font-editorial font-bold text-2xl sm:text-3xl text-[#10243A] mt-0.5">
              {t('Explore Latest Notices, Video Guides & Partner Spotlights', 'नवीनतम सूचना, भिडियो गाइड र साझेदार विशेष')}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/partners"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13.5px] font-bold text-[#10243A] hover:bg-white border border-transparent hover:border-[#E7E3DA] transition-colors"
            >
              <Users className="w-4 h-4 text-[#C9A45C]" aria-hidden="true" />
              <span>{t('Our Partner Directory', 'हाम्रो साझेदार निर्देशिका')}</span>
            </Link>
            <button
              type="button"
              onClick={slidePrev}
              className="ns-btn-icon"
              aria-label={t('Previous slide', 'अघिल्लो स्लाइड')}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={slideNext}
              className="ns-btn-icon"
              aria-label={t('Next slide', 'अर्को स्लाइड')}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-hidden -mx-2">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{
              transform: `translateX(-${(clampedIndex * 100) / cardsPerView}%)`,
            }}
          >
            {cards.map((card) => (
              <div
                key={card.id}
                className="shrink-0 px-2"
                style={{ width: `${100 / cardsPerView}%` }}
              >
                <article className="h-full ns-card-interactive overflow-hidden flex flex-col">
                  <div className="relative h-48 sm:h-52 bg-[#10243A] overflow-hidden">
                    <SafeImage
                      src={card.imageUrl}
                      alt={t(card.titleEn, card.titleNe)}
                      fallbackTitle={t(card.titleEn, card.titleNe)}
                      className="w-full h-full object-cover"
                    />
                    {card.hasVideo && (
                      <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#10243A]/90 border border-[#C9A45C]/40 text-white text-xs font-semibold">
                        {card.id.startsWith('svc-') ? (
                          <Youtube className="w-3.5 h-3.5 text-[#E66A42]" aria-hidden="true" />
                        ) : (
                          <PlayCircle className="w-3.5 h-3.5 text-[#C9A45C]" aria-hidden="true" />
                        )}
                        <span>{t('Video Included', 'भिडियो सहित')}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between bg-white">
                    <div>
                      <div className="text-[12.5px] font-semibold text-[#167B62] flex flex-wrap items-center gap-1.5">
                        <span>{t(card.kindLabelEn, card.kindLabelNe)}</span>
                        <span aria-hidden="true" className="text-[#E7E3DA]">·</span>
                        <span className="text-[#526273] font-normal truncate">{t(card.metaEn, card.metaNe)}</span>
                      </div>

                      <Link to={card.to} className="block mt-1.5 group">
                        <h3 className="font-display font-bold text-[16px] text-[#10243A] group-hover:text-[#173B5E] line-clamp-2 leading-snug">
                          {t(card.titleEn, card.titleNe)}
                        </h3>
                      </Link>

                      <p className="text-[14px] text-[#526273] mt-1.5 line-clamp-2 leading-relaxed">
                        {t(card.summaryEn, card.summaryNe)}
                      </p>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-[#E7E3DA] flex items-center justify-between text-[13.5px]">
                      <Link
                        to={card.to}
                        className="inline-flex items-center gap-1.5 font-bold text-[#10243A] hover:text-[#167B62] hover:underline"
                      >
                        <span>{t(card.ctaEn, card.ctaNe)}</span>
                        <ArrowRight className="w-4 h-4 text-[#C9A45C]" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>

        {maxIndex > 0 && (
          <div className="mt-4 flex items-center justify-center gap-1.5">
            {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  clampedIndex === idx ? 'w-6 bg-[#C9A45C]' : 'w-2 bg-[#E7E3DA] hover:bg-[#C9A45C]/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
