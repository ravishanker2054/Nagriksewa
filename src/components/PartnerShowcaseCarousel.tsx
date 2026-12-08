import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  Star,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from './SafeImage';

export interface PartnerCardItem {
  id: number;
  uid: string;
  fullName: string;
  headline: string;
  bio: string;
  expertise: string;
  occupationType: string;
  occupationSummary: string;
  address?: string;
  location: string;
  officeName?: string;
  officeAddress?: string;
  partnerPosition?: string;
  isPartnerFeatured?: boolean;
  isMentor: boolean;
  avatarUrl: string;
  role: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  repliesCount: number;
  isFollowing: boolean;
}

interface PartnerShowcaseCarouselProps {
  partners: PartnerCardItem[];
  onFollowToggled?: (uid: string, following: boolean, followersCount: number) => void;
}

export function PartnerShowcaseCarousel({
  partners,
  onFollowToggled,
}: PartnerShowcaseCarouselProps) {
  const { t } = useLanguage();
  const { user, authFetch } = useAuth();
  const navigate = useNavigate();

  const [filterMode, setFilterMode] = useState<'highlighted' | 'all'>('highlighted');
  const [activeIndex, setActiveIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(4);
  const [isHovered, setIsHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [localList, setLocalList] = useState<PartnerCardItem[]>(partners);

  useEffect(() => {
    setLocalList(partners);
  }, [partners]);

  useEffect(() => {
    const syncBreakpoint = () => {
      if (window.innerWidth < 640) {
        setCardsPerView(1);
      } else if (window.innerWidth < 1024) {
        setCardsPerView(2);
      } else if (window.innerWidth < 1360) {
        setCardsPerView(3);
      } else if (window.innerWidth < 1640) {
        setCardsPerView(4);
      } else {
        setCardsPerView(5);
      }
    };
    syncBreakpoint();
    window.addEventListener('resize', syncBreakpoint);
    return () => window.removeEventListener('resize', syncBreakpoint);
  }, []);

  const highlightedCount = useMemo(
    () => localList.filter((p) => p.isPartnerFeatured).length,
    [localList]
  );

  const visiblePartners = useMemo(() => {
    if (filterMode === 'highlighted') {
      const featured = localList.filter((p) => p.isPartnerFeatured);
      return featured.length > 0 ? featured : localList;
    }
    return localList;
  }, [localList, filterMode]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filterMode, visiblePartners.length]);

  const maxIndex = Math.max(0, visiblePartners.length - cardsPerView);
  const clampedIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    if (isHovered || userPaused || maxIndex === 0) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 3800);
    return () => window.clearInterval(timer);
  }, [isHovered, userPaused, maxIndex]);

  if (!localList || localList.length === 0) {
    return null;
  }

  const slidePrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const slideNext = () => {
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBusyUid(targetUid);
    try {
      const res = await authFetch(`/api/partners/${encodeURIComponent(targetUid)}/follow`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setLocalList((prev) =>
          prev.map((p) =>
            p.uid === targetUid
              ? { ...p, isFollowing: data.following, followersCount: data.followersCount }
              : p
          )
        );
        onFollowToggled?.(targetUid, data.following, data.followersCount);
      }
    } catch {
      // ignore transient error
    } finally {
      setBusyUid(null);
    }
  };

  const getInitials = (name: string) =>
    (name || 'NP')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');

  return (
    <div
      className="w-full space-y-2.5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={t('Our Partner Network Carousel', 'हाम्रो साझेदार नेटवर्क स्लाइड')}
    >
      {/* Clear Sector Header with Filter Tabs, Auto-Play Controls & See More CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#159447] text-white shrink-0 shadow-xs">
            <Users className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#102A43] tracking-tight">
                {t('Our Partner Sector', 'हाम्रो साझेदार क्षेत्र (Our Partner)')}
              </h2>
              <span className="hidden md:inline text-xs text-slate-500">
                · {t('Verified Regional Advisors & Partner Offices', 'प्रमाणित क्षेत्रीय साझेदार र कार्यालयहरू')}
              </span>
            </div>
          </div>

          {/* Interactive Highlighted / All Partners Segmented Toggle */}
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setFilterMode('highlighted')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                filterMode === 'highlighted'
                  ? 'bg-[#102A43] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              <Star className="w-3 h-3 text-amber-400" aria-hidden="true" />
              <span>
                {t(
                  `Highlighted (${highlightedCount || localList.length})`,
                  `विशेष (${highlightedCount || localList.length})`
                )}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-[#102A43] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              {t(`All Partners (${localList.length})`, `सबै (${localList.length})`)}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-mono-tabular font-semibold text-slate-500 mr-1">
            {clampedIndex + 1} / {Math.max(1, maxIndex + 1)}
          </span>
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            disabled={maxIndex === 0}
            className="w-7 h-7 rounded-md border border-slate-300 bg-white hover:bg-[#F5F8FC] disabled:opacity-40 text-[#102A43] flex items-center justify-center transition-colors"
            aria-label={
              userPaused
                ? t('Resume partner carousel auto-play', 'साझेदार स्लाइड स्वतः चल्ने सुरु गर्नुहोस्')
                : t('Pause partner carousel auto-play', 'साझेदार स्लाइड रोक्नुहोस्')
            }
            title={userPaused ? t('Resume', 'सुरु') : t('Pause', 'रोक्नुहोस्')}
          >
            {userPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={slidePrev}
            disabled={maxIndex === 0}
            className="w-7 h-7 rounded-md border border-slate-300 bg-white hover:bg-[#F5F8FC] disabled:opacity-40 text-[#102A43] flex items-center justify-center transition-colors"
            aria-label={t('Previous partner cards', 'अघिल्ला साझेदारहरू')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={slideNext}
            disabled={maxIndex === 0}
            className="w-7 h-7 rounded-md border border-slate-300 bg-white hover:bg-[#F5F8FC] disabled:opacity-40 text-[#102A43] flex items-center justify-center transition-colors"
            aria-label={t('Next partner cards', 'अर्का साझेदारहरू')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <Link
            to="/partners"
            className="ml-1 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>{t('See More Partners', 'थप साझेदार हेर्नुहोस्')}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Auto-Sliding Horizontal Card Carousel Track (One-by-One) */}
      <div className="overflow-hidden -mx-1.5">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{
            transform: `translateX(-${(clampedIndex * 100) / cardsPerView}%)`,
          }}
        >
          {visiblePartners.map((partner) => {
            const safeAvatar = getSafeUrl(partner.avatarUrl);
            const displayPosition = partner.partnerPosition || partner.headline || partner.occupationSummary;
            const displayOffice = partner.officeName || t('Independent Partner Desk', 'स्वतन्त्र साझेदार डेस्क');
            const displayOfficeAddr = partner.officeAddress || partner.address || partner.location;
            const displayPersonalAddr = partner.address || partner.location;
            const displaySpecialty = partner.expertise || partner.headline;

            return (
              <div
                key={partner.uid}
                className="shrink-0 px-1.5"
                style={{ width: `${100 / cardsPerView}%` }}
              >
                <article
                  className={`h-full rounded-xl border bg-white overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                    partner.isPartnerFeatured
                      ? 'border-emerald-300 hover:border-[#159447]'
                      : 'border-slate-200 hover:border-[#2385D1]'
                  }`}
                >
                  {/* Subtle Top Sector Accent Bar */}
                  <div
                    className={`h-1 w-full ${
                      partner.isPartnerFeatured
                        ? 'bg-gradient-to-r from-[#159447] via-[#2385D1] to-[#102A43]'
                        : 'bg-slate-200'
                    }`}
                  />

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-2">
                      {/* Profile Identity */}
                      <div className="flex items-start gap-2.5">
                        <Link
                          to={`/partners/${encodeURIComponent(partner.uid)}`}
                          className="w-12 h-12 rounded-xl overflow-hidden bg-[#102A43] text-white font-display font-bold text-sm flex items-center justify-center shrink-0 border border-slate-200"
                        >
                          {safeAvatar ? (
                            <SafeImage
                              src={safeAvatar}
                              alt={partner.fullName}
                              fallbackTitle={partner.fullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            getInitials(partner.fullName)
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <Link
                              to={`/partners/${encodeURIComponent(partner.uid)}`}
                              className="font-display font-bold text-sm text-[#102A43] hover:text-[#159447] truncate"
                            >
                              {partner.fullName}
                            </Link>
                            {partner.isPartnerFeatured && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 shrink-0"
                                title={t('Highlighted Partner', 'विशेष साझेदार')}
                              >
                                <Star className="w-3 h-3 fill-amber-400 text-amber-500" aria-hidden="true" />
                                <span>{t('Featured', 'विशेष')}</span>
                              </span>
                            )}
                          </div>

                          {displayPosition && (
                            <p className="text-[11px] font-semibold text-[#2385D1] line-clamp-1 flex items-center gap-1 mt-0.5">
                              <Briefcase className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{displayPosition}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Office & Location Details */}
                      <div className="text-[11px] text-slate-600 space-y-1 bg-[#F8FAFC] border border-slate-100 rounded-lg p-2">
                        <div className="flex items-start gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#102A43] shrink-0 mt-0.5" aria-hidden="true" />
                          <div className="min-w-0">
                            <span className="font-semibold text-[#102A43] line-clamp-1">
                              {displayOffice}
                            </span>
                            {displayOfficeAddr && (
                              <span className="block text-slate-500 line-clamp-1">
                                {t('Office:', 'कार्यालय:')} {displayOfficeAddr}
                              </span>
                            )}
                          </div>
                        </div>
                        {displayPersonalAddr && (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-[#159447] shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {t('Address:', 'ठेगाना:')} {displayPersonalAddr}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Expertise & Public Activity Line (Private Client/Work/Commission metrics intentionally omitted) */}
                      {displaySpecialty && (
                        <p className="text-[11px] text-slate-600 line-clamp-1">
                          {displaySpecialty}
                        </p>
                      )}
                      <div className="text-[11px] text-slate-500 font-mono-tabular">
                        {partner.followersCount} {t('Followers', 'फलोअर्स')} · {partner.postsCount}{' '}
                        {t('Posts', 'पोस्ट')} · {partner.repliesCount} {t('Q&A', 'उत्तर')}
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={busyUid === partner.uid}
                        onClick={() => handleToggleFollow(partner.uid)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          partner.isFollowing
                            ? 'bg-[#E9F7EE] text-[#159447] border border-[#BEE3CB]'
                            : 'bg-[#102A43] hover:bg-[#1B3B5A] text-white'
                        }`}
                      >
                        {partner.isFollowing ? (
                          <UserCheck className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <UserPlus className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>
                          {partner.isFollowing ? t('Following', 'फलो गरिएको') : t('Follow', 'फलो')}
                        </span>
                      </button>

                      <Link
                        to={`/partners/${encodeURIComponent(partner.uid)}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2385D1] hover:underline whitespace-nowrap"
                      >
                        <Award className="w-3 h-3" aria-hidden="true" />
                        <span>{t('Posts & Q&A', 'पोस्ट र प्रश्नोत्तर')}</span>
                      </Link>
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
              aria-label={t(`Go to partner slide ${idx + 1}`, `साझेदार स्लाइड ${idx + 1} मा जानुहोस्`)}
              className={`h-1 rounded-full transition-all ${
                clampedIndex === idx ? 'w-5 bg-[#159447]' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
