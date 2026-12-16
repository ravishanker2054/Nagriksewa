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
      className="w-full space-y-3"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={t('Our Partner Network Carousel', 'हाम्रो साझेदार नेटवर्क स्लाइड')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#167B62] text-white shrink-0">
            <Users className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#10243A] tracking-tight">
                {t('Our Partner Sector', 'हाम्रो साझेदार क्षेत्र')}
              </h2>
              <span className="hidden md:inline text-[13px] text-[#526273]">
                · {t('Verified Regional Advisors & Partner Offices', 'प्रमाणित क्षेत्रीय साझेदार र कार्यालयहरू')}
              </span>
            </div>
          </div>

          <div className="inline-flex items-center bg-white border border-[#E7E3DA] rounded-full p-1">
            <button
              type="button"
              onClick={() => setFilterMode('highlighted')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-bold transition-colors whitespace-nowrap ${
                filterMode === 'highlighted'
                  ? 'bg-[#10243A] text-[#F8F6F0]'
                  : 'text-[#526273] hover:text-[#10243A]'
              }`}
            >
              <Star className="w-3.5 h-3.5 text-[#C9A45C]" aria-hidden="true" />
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
              className={`px-3 py-1.5 rounded-full text-[12px] font-bold transition-colors whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-[#10243A] text-[#F8F6F0]'
                  : 'text-[#526273] hover:text-[#10243A]'
              }`}
            >
              {t(`All Partners (${localList.length})`, `सबै (${localList.length})`)}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[12px] font-mono-tabular font-semibold text-[#526273] mr-1">
            {clampedIndex + 1} / {Math.max(1, maxIndex + 1)}
          </span>
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            disabled={maxIndex === 0}
            className="w-9 h-9 rounded-full border border-[#E7E3DA] bg-white hover:border-[#C9A45C] disabled:opacity-40 text-[#10243A] flex items-center justify-center transition-colors"
            aria-label={
              userPaused
                ? t('Resume partner carousel auto-play', 'साझेदार स्लाइड स्वतः चल्ने सुरु गर्नुहोस्')
                : t('Pause partner carousel auto-play', 'साझेदार स्लाइड रोक्नुहोस्')
            }
          >
            {userPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={slidePrev}
            disabled={maxIndex === 0}
            className="w-9 h-9 rounded-full border border-[#E7E3DA] bg-white hover:border-[#C9A45C] disabled:opacity-40 text-[#10243A] flex items-center justify-center transition-colors"
            aria-label={t('Previous partner cards', 'अघिल्ला साझेदारहरू')}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={slideNext}
            disabled={maxIndex === 0}
            className="w-9 h-9 rounded-full border border-[#E7E3DA] bg-white hover:border-[#C9A45C] disabled:opacity-40 text-[#10243A] flex items-center justify-center transition-colors"
            aria-label={t('Next partner cards', 'अर्का साझेदारहरू')}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <Link
            to="/partners"
            className="ml-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#167B62] hover:bg-[#126651] text-white text-[13px] font-bold transition-colors whitespace-nowrap"
          >
            <span>{t('See More Partners', 'थप साझेदार हेर्नुहोस्')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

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
                  className={`h-full rounded-2xl border bg-white overflow-hidden shadow-[0_2px_10px_rgba(16,36,58,0.04)] hover:shadow-md transition-all flex flex-col justify-between ${
                    partner.isPartnerFeatured
                      ? 'border-[#C9A45C]/70 hover:border-[#C9A45C]'
                      : 'border-[#E7E3DA] hover:border-[#C9A45C]'
                  }`}
                >
                  <div
                    className={`h-1 w-full ${
                      partner.isPartnerFeatured
                        ? 'bg-gradient-to-r from-[#C9A45C] via-[#10243A] to-[#167B62]'
                        : 'bg-[#E7E3DA]'
                    }`}
                  />

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-3">
                        <Link
                          to={`/partners/${encodeURIComponent(partner.uid)}`}
                          className="w-14 h-14 rounded-xl overflow-hidden bg-[#10243A] text-[#C9A45C] font-editorial font-bold text-base flex items-center justify-center shrink-0 border border-[#E7E3DA]"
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
                              className="font-display font-bold text-[15px] sm:text-base text-[#10243A] hover:text-[#173B5E] truncate"
                            >
                              {partner.fullName}
                            </Link>
                            {partner.isPartnerFeatured && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#A6823B] shrink-0"
                                title={t('Highlighted Partner', 'विशेष साझेदार')}
                              >
                                <Star className="w-3.5 h-3.5 fill-[#C9A45C] text-[#C9A45C]" aria-hidden="true" />
                                <span>{t('Featured', 'विशेष')}</span>
                              </span>
                            )}
                          </div>

                          {displayPosition && (
                            <p className="text-[12.5px] font-semibold text-[#173B5E] line-clamp-1 flex items-center gap-1 mt-0.5">
                              <Briefcase className="w-3.5 h-3.5 shrink-0 text-[#C9A45C]" aria-hidden="true" />
                              <span className="truncate">{displayPosition}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-[12.5px] text-[#526273] space-y-1 bg-[#F8F6F0] rounded-xl p-2.5 border border-[#E7E3DA]/70">
                        <div className="flex items-start gap-1.5">
                          <Building2 className="w-4 h-4 text-[#10243A] shrink-0 mt-0.5" aria-hidden="true" />
                          <div className="min-w-0">
                            <span className="font-semibold text-[#10243A] line-clamp-1">
                              {displayOffice}
                            </span>
                            {displayOfficeAddr && (
                              <span className="block text-[#526273] line-clamp-1">
                                {t('Office:', 'कार्यालय:')} {displayOfficeAddr}
                              </span>
                            )}
                          </div>
                        </div>
                        {displayPersonalAddr && (
                          <div className="flex items-center gap-1.5 text-[#526273]">
                            <MapPin className="w-4 h-4 text-[#167B62] shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {t('Address:', 'ठेगाना:')} {displayPersonalAddr}
                            </span>
                          </div>
                        )}
                      </div>

                      {displaySpecialty && (
                        <p className="text-[13px] text-[#10243A] line-clamp-1">
                          {displaySpecialty}
                        </p>
                      )}
                      <div className="text-[12px] text-[#526273] font-mono-tabular">
                        {partner.followersCount} {t('Followers', 'फलोअर्स')} · {partner.postsCount}{' '}
                        {t('Posts', 'पोस्ट')} · {partner.repliesCount} {t('Q&A', 'उत्तर')}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#E7E3DA] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={busyUid === partner.uid}
                        onClick={() => handleToggleFollow(partner.uid)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-colors whitespace-nowrap ${
                          partner.isFollowing
                            ? 'bg-[#F8F6F0] text-[#167B62] border border-[#167B62]/40'
                            : 'bg-[#10243A] hover:bg-[#173B5E] text-white'
                        }`}
                      >
                        {partner.isFollowing ? (
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <UserPlus className="w-3.5 h-3.5 text-[#C9A45C]" aria-hidden="true" />
                        )}
                        <span>
                          {partner.isFollowing ? t('Following', 'फलो गरिएको') : t('Follow', 'फलो')}
                        </span>
                      </button>

                      <Link
                        to={`/partners/${encodeURIComponent(partner.uid)}`}
                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#173B5E] hover:text-[#167B62] hover:underline whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5 text-[#C9A45C]" aria-hidden="true" />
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

      {maxIndex > 0 && (
        <div className="flex items-center justify-center gap-1 pt-0.5">
          {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={t(`Go to partner slide ${idx + 1}`, `साझेदार स्लाइड ${idx + 1} मा जानुहोस्`)}
              className={`h-1.5 rounded-full transition-all ${
                clampedIndex === idx ? 'w-6 bg-[#C9A45C]' : 'w-1.5 bg-[#E7E3DA] hover:bg-[#C9A45C]/60'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
