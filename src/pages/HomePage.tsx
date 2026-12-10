import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Ambulance,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  Car,
  ChevronDown,
  Compass,
  Droplets,
  FileEdit,
  FileHeart,
  FileText,
  FlaskConical,
  FolderLock,
  GraduationCap,
  HeartPulse,
  Home,
  Hospital,
  Landmark,
  MapPin,
  Megaphone,
  Newspaper,
  Pill,
  Plane,
  PlayCircle,
  Scale,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sprout,
  Stethoscope,
  Store,
  BadgeCheck,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Wallet,
  Youtube,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useCart } from '../context/CartContext';
import { UI_COPY } from '../i18n/translations';
import { getSafeUrl } from '../lib/media';
import { parseJsonResponse } from '../lib/api';
import { getStaticPartners } from '../lib/staticBootstrap';
import { BOOKING_DIVISIONS, getDivisionMeta, type BookingDivision } from '../lib/bookingCatalog';
import { SafeImage } from '../components/SafeImage';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SeoHead } from '../components/SeoHead';
import { FeaturedCarousel } from '../components/FeaturedCarousel';
import { HeroPhotoCarousel } from '../components/HeroPhotoCarousel';
import { PartnerShowcaseCarousel } from '../components/PartnerShowcaseCarousel';
import { CommunityFeedSection } from '../components/CommunityFeedSection';
import { SocialAppLinks } from '../components/SocialAppLinks';
import type { MentorCard } from './MentorsCommunityPage';

const CATEGORY_ROUTE_MAP: Record<string, string> = {
  'personal-citizen-documents': '/government-services',
  'government-employment': '/employment',
  'tax-finance': '/business-tax',
  'company-business': '/business-tax',
  transport: '/transport',
  'land-property': '/land-property',
  'local-government': '/municipalities',
  'foreign-employment': '/foreign-employment',
  'agriculture-livestock': '/agriculture',
  'health-social': '/health',
  'education-services': '/education',
  'legal-services': '/legal-services',
  'document-center': '/document-services',
};

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  UserCheck,
  Briefcase,
  Landmark,
  Building2,
  Car,
  MapPin,
  Home,
  Plane,
  Sprout,
  HeartPulse,
  GraduationCap,
  Scale,
  FileEdit,
};

export function HomePage() {
  const { lang, t } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const {
    provinces,
    districts,
    categories,
    services,
    offices,
    institutions,
    vacancies,
    news,
    bookingOfferings,
    shopCategories,
    shopProducts,
    courseCategories,
    courses,
    wecareFacilities,
    wecareDoctors,
    heroCarouselPhotos,
    businessCategories,
    localBusinesses,
    businessOfferings,
    siteSettings,
  } = useData();
  const { addItem, setIsDrawerOpen } = useCart();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'service' | 'office' | 'location'>('service');
  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mentors, setMentors] = useState<MentorCard[]>([]);
  const [activeDivisionFilter, setActiveDivisionFilter] = useState<'all' | BookingDivision>('all');
  const [openVideoOfferingId, setOpenVideoOfferingId] = useState<number | null>(null);
  const [justAddedProductId, setJustAddedProductId] = useState<number | null>(null);

  const popularServices = useMemo(() => services.filter((s) => s.isPopular).slice(0, 12), [services]);
  const homeCourses = useMemo(() => {
    const active = courses.filter((c) => c.isActive);
    const picked = active.filter((c) => c.showOnHome || c.isFeatured);
    return (picked.length > 0 ? picked : active).slice(0, 8);
  }, [courses]);
  const homeShopProducts = useMemo(() => {
    const picked = shopProducts.filter((p) => p.showOnHome || p.isFeatured);
    return (picked.length > 0 ? picked : shopProducts).slice(0, 8);
  }, [shopProducts]);

  const homeBookings = useMemo(() => {
    const active = bookingOfferings.filter((b) => b.isActive && b.isFeaturedOnHome !== false);
    if (activeDivisionFilter === 'all') return active;
    return active.filter((b) => b.division === activeDivisionFilter);
  }, [bookingOfferings, activeDivisionFilter]);

  const loadMentors = useCallback(async () => {
    try {
      const res = await authFetch('/api/partners');
      const data = res.ok
        ? await parseJsonResponse<{ partners?: MentorCard[]; mentors?: MentorCard[] }>(res)
        : null;
      const list = data?.partners || data?.mentors;
      if (Array.isArray(list) && list.length > 0) {
        setMentors(list);
      } else {
        setMentors(getStaticPartners());
      }
    } catch {
      setMentors(getStaticPartners());
    }
  }, [authFetch]);

  useEffect(() => {
    loadMentors();
  }, [loadMentors]);

  const handleQuickFollow = async (targetUid: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch(`/api/partners/${encodeURIComponent(targetUid)}/follow`, {
      method: 'POST',
    });
    if (res.ok) {
      const data = await res.json();
      setMentors((prev) =>
        prev.map((m) =>
          m.uid === targetUid
            ? { ...m, isFollowing: data.following, followersCount: data.followersCount }
            : m
        )
      );
    }
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedProvinceId) params.set('provinceId', selectedProvinceId);

    if (searchScope === 'office') {
      navigate(`/office-directory?${params.toString()}`);
    } else if (searchScope === 'location') {
      navigate(`/provinces?${params.toString()}`);
    } else {
      navigate(`/services?${params.toString()}`);
    }
  };

  const howItWorksSteps = [
    {
      num: '01',
      titleEn: 'Search for a Service',
      titleNe: 'सेवा खोज्नुहोस्',
      descEn: 'Search government or non-government procedures, offices, or districts in Nepali or English.',
      descNe: 'नेपाली वा अंग्रेजीमा सरकारी वा निजी सेवा, कार्यालय वा जिल्ला खोज्नुहोस्।',
    },
    {
      num: '02',
      titleEn: 'Read Verified Requirements',
      titleNe: 'प्रमाणित आवश्यक कागजात पढ्नुहोस्',
      descEn: 'Check eligibility, required checklists, official portals, and transparent fee distinctions.',
      descNe: 'योग्यता, आवश्यक कागजात सूची, आधिकारिक पोर्टल र शुल्क विवरण यकिन गर्नुहोस्।',
    },
    {
      num: '03',
      titleEn: 'Ask Our Partners & Prepare',
      titleNe: 'साझेदारसँग सोधपुछ र तयारी',
      descEn: 'Ask verified partners, follow experienced professionals, or request NagrikSewa specialists for document prep.',
      descNe: 'समुदायका साझेदारहरूलाई प्रश्न सोध्नुहोस् वा कागजात तयारी सहायता अनुरोध गर्नुहोस्।',
    },
    {
      num: '04',
      titleEn: 'Submit Information Securely',
      titleNe: 'सुरक्षित रूपमा विवरण पठाउनुहोस्',
      descEn: 'Upload drafts with explicit privacy consent and receive a unique NagrikSewa reference number.',
      descNe: 'गोपनीयता सहमति सहित विवरण पठाउनुहोस् र अद्वितीय सन्दर्भ नम्बर प्राप्त गर्नुहोस्।',
    },
    {
      num: '05',
      titleEn: 'Track Your NagrikSewa Request',
      titleNe: 'आफ्नो अनुरोध ट्र्याक गर्नुहोस्',
      descEn: 'Monitor preparation progress in real time from your dashboard or public tracker.',
      descNe: 'ड्यासबोर्ड वा ट्र्याकरबाट नागरिक सेवा अनुरोधको प्रगति हेर्नुहोस्।',
    },
  ];

  const homeFaqs = [
    {
      qEn: 'Is NagrikSewa.com an official Government of Nepal website?',
      qNe: 'के NagrikSewa.com नेपाल सरकारको आधिकारिक वेबसाइट हो?',
      aEn: 'No. NagrikSewa.com is an independent private digital service assistance and public information platform. We link to official government portals and never impersonate government agencies.',
      aNe: 'होइन। NagrikSewa.com एक स्वतन्त्र निजी डिजिटल सेवा सहायता तथा सूचना प्लेटफर्म हो। हामी आधिकारिक सरकारी पोर्टलहरूमा मार्गदर्शन गर्छौं र सरकारी निकायको नक्कल गर्दैनौं।',
    },
    {
      qEn: 'How does Our Partner & Community Feed work?',
      qNe: 'हाम्रो साझेदार र सामुदायिक फिड कसरी काम गर्छ?',
      aEn: 'Verified Partners and registered members can post video, image, or text guides, ask questions, reply in comments, and follow partners so trusted posts appear right on your Home Page feed.',
      aNe: 'प्रमाणित साझेदार र सदस्यहरूले भिडियो, फोटो वा लेख पोस्ट गर्न, प्रश्न सोध्न, टिप्पणीमा उत्तर दिन र साझेदारलाई फलो गरी गृहपृष्ठमा पोस्ट हेर्न सक्छन्।',
    },
    {
      qEn: 'How are official government fees different from NagrikSewa assistance charges?',
      qNe: 'सरकारी राजस्व र नागरिक सेवाको सहायता शुल्क कसरी फरक छन्?',
      aEn: 'Official government fees (when published and verified) are paid directly to government revenue channels. NagrikSewa charges a separate, transparent private assistance fee only when you request optional document preparation or guidance.',
      aNe: 'आधिकारिक सरकारी शुल्क सरकारी राजस्व खातामा नै बुझाइन्छ। नागरिक सेवाले ऐच्छिक कागजात तयारी वा मार्गदर्शन सहायताका लागि मात्र छुट्टै पारदर्शी सेवा शुल्क लिन्छ।',
    },
    {
      qEn: 'Are my uploaded documents kept private?',
      qNe: 'के मैले अपलोड गरेका कागजातहरू सुरक्षित र गोप्य रहन्छन्?',
      aEn: 'Yes. Personal Citizen Wallet documents are stored privately, never exposed via public URLs, and accessible only to you and authorized staff handling your request.',
      aNe: 'हो। व्यक्तिगत कागजात वालेटका फाइलहरू निजी रूपमा सुरक्षित राखिन्छन् र सार्वजनिक लिङ्कबाट कहिल्यै खुला गरिँदैन।',
    },
  ];

  const userInitials = (profile?.fullName || 'NS')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div>
      <SeoHead
        title="All Essential Services, Our Partners & Community — NagrikSewa"
        description="Find government and private services across Nepal, explore verified Our Partners, share video and text guides, prepare documents, and read official notices on NagrikSewa.com."
      />

      {/* Section 1: Service Posters & Highlights (Full-Width Compact Showcase) */}
      <section
        className="bg-white border-b border-slate-200"
        aria-label={t('Service Posters & Highlights', 'नागरिक सेवा पोस्टर तथा झलक')}
      >
        <div className="w-full px-3 sm:px-6 lg:px-8 py-3">
          <h1 className="sr-only">
            {t(siteSettings.heroHeadlineEn, siteSettings.heroHeadlineNe)}
          </h1>

          <HeroPhotoCarousel
            photos={heroCarouselPhotos}
            isAdmin={Boolean(
              profile &&
                (profile.role === 'admin' ||
                  profile.role === 'content_editor' ||
                  profile.role === 'service_operator')
            )}
          />
        </div>
      </section>

      {/* Section 2: Our Partner Sector (Distinct Highlighted Auto-Sliding Showcase) */}
      {mentors.length > 0 && (
        <section
          className="bg-gradient-to-r from-[#ECFDF5] via-[#F8FAFC] to-[#EFF6FF] border-b border-emerald-200/80"
          aria-label={t('Our Partner Sector', 'हाम्रो साझेदार क्षेत्र')}
        >
          <div className="w-full px-3 sm:px-6 lg:px-8 py-4">
            <PartnerShowcaseCarousel
              partners={mentors}
              onFollowToggled={(uid, following, count) =>
                setMentors((prev) =>
                  prev.map((m) =>
                    m.uid === uid ? { ...m, isFollowing: following, followersCount: count } : m
                  )
                )
              }
            />
          </div>
        </section>
      )}

      {/* Section 3: Unified Smart Search, Portal Launcher & Platform Snapshot */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#102A43] tracking-tight">
                {t(
                  'Search Nepal Citizen Services, Local Businesses & Official Offices',
                  'नेपालका नागरिक सेवा, स्थानीय व्यवसाय र कार्यालयहरू तुरुन्त खोज्नुहोस्'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {t(
                  'Independent digital guide across all 7 provinces & 77 districts — fast access to every portal below.',
                  '७ प्रदेश र ७७ वटै जिल्लाका सेवा, कोर्स, पसल, रोजगारी र साझेदार पोर्टलहरू एकै ठाउँमा।'
                )}
              </p>
            </div>
            <Link
              to="/request-service"
              className="text-xs sm:text-sm font-semibold text-[#2385D1] hover:underline whitespace-nowrap shrink-0"
            >
              {t(UI_COPY.requestAssistance.en, UI_COPY.requestAssistance.ne)} →
            </Link>
          </div>

          {/* Hero Unified Search Box */}
          <form
            onSubmit={handleHeroSearch}
            className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-2xs"
          >
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Search type">
              {(
                [
                  { key: 'service', en: 'By Service Name', ne: 'सेवाको नामबाट' },
                  { key: 'office', en: 'By Office', ne: 'कार्यालयबाट' },
                  { key: 'location', en: 'By Location', ne: 'स्थान / जिल्लाबाट' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.key}
                  type="button"
                  onClick={() => setSearchScope(mode.key)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    searchScope === mode.key
                      ? 'bg-[#102A43] text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-[#102A43]'
                  }`}
                >
                  {t(mode.en, mode.ne)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6 relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(UI_COPY.searchPlaceholder.en, UI_COPY.searchPlaceholder.ne)}
                  className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={selectedProvinceId}
                  onChange={(e) => setSelectedProvinceId(e.target.value)}
                  aria-label={t('Select Province', 'प्रदेश छान्नुहोस्')}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                >
                  <option value="">{t('All 7 Provinces', 'सबै ७ प्रदेश')}</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t(p.nameEn, p.nameNe)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full py-2 px-4 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('Search', 'खोज्नुहोस्')}
                </button>
              </div>
            </div>
          </form>

          {/* Primary Commercial Portal Launcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 text-[#68D391]" aria-hidden="true" />
              <span>{t('Shop Now', 'अहिले किन्नुहोस्')}</span>
            </Link>

            <Link
              to="/business-near-me"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Store className="w-4 h-4" aria-hidden="true" />
              <span>{t('Business Near Me', 'नजिकैको व्यवसाय')}</span>
            </Link>

            <Link
              to="/vacancies"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Briefcase className="w-4 h-4" aria-hidden="true" />
              <span>{t('Job Vacancy', 'रोजगारी विज्ञापन')}</span>
            </Link>

            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <span>{t('All Services', 'सबै सेवाहरू')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#2385D1] hover:bg-[#1b6fb1] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>{t('Education Course', 'शिक्षा तथा कोर्स')}</span>
            </Link>

            <Link
              to="/wecare4love"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#D93829] hover:bg-[#b92c20] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <HeartPulse className="w-4 h-4" aria-hidden="true" />
              <span>Wecare4love</span>
            </Link>

            <Link
              to="/partners"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#ECFDF5] border border-emerald-300 hover:bg-[#D1FAE5] text-[#065F46] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Users className="w-4 h-4 text-[#159447]" aria-hidden="true" />
              <span>{t('Our Partner', 'हाम्रो साझेदार')}</span>
            </Link>
          </div>
        </div>

        {/* Full-width KPI summary strip */}
        <div className="border-t border-slate-200 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-baseline justify-between border-b sm:border-b-0 sm:border-r border-slate-200 pb-2 sm:pb-0 sm:pr-4">
              <span className="text-xs text-slate-600">{t('Service Guides', 'सेवा मार्गदर्शन')}</span>
              <span className="font-mono-tabular font-semibold text-lg text-[#102A43]">
                {services.length}+
              </span>
            </div>
            <div className="flex items-baseline justify-between border-b sm:border-b-0 lg:border-r border-slate-200 pb-2 sm:pb-0 lg:pr-4">
              <span className="text-xs text-slate-600">{t('Active Partners', 'सक्रिय साझेदार')}</span>
              <span className="font-mono-tabular font-semibold text-lg text-[#159447]">
                {mentors.length || 6}+
              </span>
            </div>
            <div className="flex items-baseline justify-between sm:border-r border-slate-200 sm:pr-4">
              <span className="text-xs text-slate-600">{t('Offices & Institutions', 'कार्यालय र संस्थाहरू')}</span>
              <span className="font-mono-tabular font-semibold text-lg text-[#102A43]">
                {offices.length + institutions.length}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-600">{t('Nepal Coverage', 'नेपाल कभरेज')}</span>
              <span className="font-mono-tabular font-semibold text-sm text-[#102A43]">
                7 / 77 · EN · नेपाली
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Slide Carousel Card Section */}
      <FeaturedCarousel news={news} services={services} mentors={mentors} />

      {/* Section 2B: NEW Multi-Service Bookings, EV/Bus Charter, Marketing, Education & eSewa Gov Billing */}
      <section className="bg-gradient-to-b from-white via-[#F5F8FC] to-white border-b border-slate-200 py-11">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#159447]">
                {t(
                  'Instant Booking · EV & Whole Gadi Charter · Study Abroad · All eSewa Gov Bills',
                  'तत्काल बुकिङ · बस/EV रिजर्भ · मार्केटिङ · विदेश अध्ययन · eSewa सरकारी बिल'
                )}
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mt-1">
                {t(
                  'Book Travel, Marketing, Global Education & Pay All Gov Office Bills via eSewa',
                  'टिकट बुकिङ, डिजिटल मार्केटिङ, विदेश अध्ययन परामर्श र eSewa सरकारी बिल भुक्तानी'
                )}
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                {t(
                  'Watch quick walkthrough videos, inspect service packages with verified pricing, and reserve flights, EV/Bus seats or full vehicles, advertising campaigns, global study consultations, or clear government office bills in one place.',
                  'फोटो र भिडियो जानकारी सहित राष्ट्रिय/अन्तर्राष्ट्रिय उडान, बस/EV वा पूरा गाडी रिजर्भ, डिजिटल विज्ञापन, कुनै पनि देशमा उच्च शिक्षा र सम्पूर्ण सरकारी कार्यालयको eSewa बिल एकै ठाउँबाट सेवा लिनुहोस्।'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/gov-billing"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
              >
                <Wallet className="w-4 h-4" aria-hidden="true" />
                <span>{t('Pay Gov Bills (eSewa)', 'eSewa सरकारी बिल')}</span>
              </Link>
              <Link
                to="/book-services"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                <span>{t('All Booking Portals →', 'सबै बुकिङ पोर्टल →')}</span>
              </Link>
            </div>
          </div>

          {/* 5 Colorful Service Portal Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {BOOKING_DIVISIONS.map((div) => {
              const IconComp =
                div.key === 'flight'
                  ? Plane
                  : div.key === 'transport_ev'
                    ? Bus
                    : div.key === 'marketing'
                      ? Megaphone
                      : div.key === 'education'
                        ? GraduationCap
                        : Wallet;
              const isSelected = activeDivisionFilter === div.key;
              return (
                <div
                  key={div.key}
                  className={`rounded-xl border transition-all overflow-hidden flex flex-col justify-between bg-white ${
                    isSelected ? 'border-[#102A43] ring-2 ring-[#2385D1]/20' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="h-2 w-full" style={{ backgroundColor: div.accentHex }} />
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: div.accentHex }}
                        >
                          <IconComp className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDivisionFilter(isSelected ? 'all' : div.key)}
                          className="text-[11px] font-semibold text-[#2385D1] hover:underline"
                        >
                          {isSelected ? t('Show All', 'सबै') : t('Filter Cards', 'फिल्टर')}
                        </button>
                      </div>
                      <h3 className="font-display font-bold text-sm text-[#102A43]">
                        {t(div.titleEn, div.titleNe)}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {t(div.subtitleEn, div.subtitleNe)}
                      </p>
                    </div>
                    <Link
                      to={div.route}
                      className="inline-flex items-center justify-between text-xs font-bold pt-2 border-t border-slate-100 hover:underline"
                      style={{ color: div.accentHex }}
                    >
                      <span>{t('Open Booking Form', 'फारम खोल्नुहोस्')}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Division Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveDivisionFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeDivisionFilter === 'all'
                  ? 'bg-[#102A43] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t('All Services', 'सबै सेवा')} ({bookingOfferings.filter((b) => b.isActive && b.isFeaturedOnHome !== false).length})
            </button>
            {BOOKING_DIVISIONS.map((div) => (
              <button
                key={div.key}
                type="button"
                onClick={() => setActiveDivisionFilter(div.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeDivisionFilter === div.key
                    ? 'text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
                style={activeDivisionFilter === div.key ? { backgroundColor: div.accentHex } : undefined}
              >
                {t(div.shortEn, div.shortNe)}
              </button>
            ))}
          </div>

          {/* Featured Service Cards with Small Photos + Inline Video Guides */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {homeBookings.map((item) => {
              const divMeta = getDivisionMeta(item.division);
              const safeImg = getSafeUrl(item.imageUrl) || divMeta.defaultImage;
              const safeVideo = getSafeUrl(item.videoUrl);
              const isVideoOpen = openVideoOfferingId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#2385D1] transition-colors shadow-xs"
                >
                  <div>
                    <div className="h-36 bg-slate-100 relative overflow-hidden">
                      <SafeImage
                        src={safeImg}
                        alt={t(item.titleEn, item.titleNe)}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold text-white shadow-xs"
                        style={{ backgroundColor: divMeta.accentHex }}
                      >
                        {t(divMeta.shortEn, divMeta.shortNe)}
                      </div>
                      {item.esewaCode && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#159447] text-white text-[10px] font-bold">
                          eSewa
                        </div>
                      )}
                      {safeVideo && (
                        <button
                          type="button"
                          onClick={() => setOpenVideoOfferingId(isVideoOpen ? null : item.id)}
                          className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#102A43]/90 hover:bg-[#102A43] text-white text-[11px] font-semibold"
                        >
                          <Video className="w-3 h-3 text-amber-300" aria-hidden="true" />
                          <span>{isVideoOpen ? t('Hide Video', 'भिडियो लुकाउनुहोस्') : t('Watch Video', 'भिडियो हेर्नुहोस्')}</span>
                        </button>
                      )}
                    </div>

                    {isVideoOpen && safeVideo && (
                      <div className="p-2.5 bg-slate-50 border-b border-slate-200">
                        <RichMediaViewer videoUrl={safeVideo} alt={t(item.titleEn, item.titleNe)} compact />
                      </div>
                    )}

                    <div className="p-4 space-y-1.5">
                      <h3 className="font-display font-bold text-sm text-[#102A43] leading-snug">
                        {t(item.titleEn, item.titleNe)}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {t(item.summaryEn, item.summaryNe)}
                      </p>
                      <div className="pt-1 flex items-center justify-between text-xs">
                        <span className="font-mono-tabular font-bold" style={{ color: divMeta.accentHex }}>
                          {t(item.priceLabelEn, item.priceLabelNe) || `NPR ${item.baseFeeNpr}`}
                        </span>
                        {item.esewaCode && (
                          <span className="font-mono-tabular text-[10px] text-slate-500">
                            {item.esewaCode}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Link
                      to={`${divMeta.route}?offering=${encodeURIComponent(item.slug)}`}
                      className="flex-1 text-center py-2 rounded-lg text-white text-xs font-bold transition-opacity hover:opacity-90"
                      style={{ backgroundColor: divMeta.accentHex }}
                    >
                      {item.division === 'gov_billing'
                        ? t('Pay Gov Bill (eSewa)', 'eSewa बिल तिर्नुहोस्')
                        : t('Book Service Now', 'अहिले बुक गर्नुहोस्')}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2C: NagrikSewa Online Academy & Nepal Education Courses */}
      {courseCategories.length > 0 && (
        <section className="bg-[#F5F8FC] border-b border-slate-200 py-11">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#2385D1]">
                  {t(
                    'Lok Sewa · Play Group–Class 12 · AI Training · Computer IT · PDF & Video Classroom',
                    'लोक सेवा · प्ले ग्रुप–कक्षा १२ · AI तालिम · कम्प्युटर कोर्स · PDF र भिडियो कक्षा'
                  )}
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mt-1">
                  {t(
                    'NagrikSewa Education Academy — Nepal Syllabus, Videos & PDFs',
                    'नागरिक सेवा शिक्षा एकेडेमी — नेपाल पाठ्यक्रम, भिडियो र PDF अध्ययन'
                  )}
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                  {t(
                    'Structured Nepal courses for Lok Sewa Aayog (Kharidar, NaSu, Computer Operator), School Classes (PG–12 NEB/SEE), Artificial Intelligence, and IT skills — preview free PDFs & Demo lessons and enroll via eSewa or Khalti.',
                    'लोक सेवा आयोग, प्ले ग्रुपदेखि कक्षा १२ सम्मका सम्पूर्ण विषय, AI तालिम र कम्प्युटर कोर्सहरूको PDF पाठ्यक्रम र भिडियो हेरी अनलाइन भर्ना हुनुहोस्।'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2385D1] hover:bg-[#1b6fb1] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Explore Education Courses', 'सबै कोर्स हेर्नुहोस्')}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/dashboard/courses"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-[#102A43] hover:bg-slate-50 text-xs font-bold whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                  <span>{t('My Courses', 'मेरा कोर्स')}</span>
                </Link>
              </div>
            </div>

            {/* Course Categories Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {courseCategories
                .filter((c) => c.isActive)
                .slice(0, 8)
                .map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/courses/category/${cat.slug}`}
                    className="group p-3 rounded-xl bg-white hover:bg-[#102A43] border border-slate-200 transition-colors flex items-center gap-3"
                  >
                    <SafeImage
                      src={cat.imageUrl || '/src/assets/images/academy_hero_nepal_1796492623982.jpg'}
                      alt={lang === 'ne' ? cat.nameNe : cat.nameEn}
                      className="w-12 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#102A43] group-hover:text-white truncate">
                        {lang === 'ne' ? cat.nameNe : cat.nameEn}
                      </div>
                      <div className="text-[11px] text-[#2385D1] group-hover:text-[#68D391] font-semibold">
                        {t('View Subjects →', 'विषय हेर्नुहोस् →')}
                      </div>
                    </div>
                  </Link>
                ))}
            </div>

            {/* Featured Nepal Courses Strip */}
            {homeCourses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {homeCourses.map((course) => {
                  let subjCount = 0;
                  try {
                    const parsed = JSON.parse(course.subjectsJson || '[]');
                    if (Array.isArray(parsed)) subjCount = parsed.length;
                  } catch {
                    subjCount = 0;
                  }
                  return (
                    <div
                      key={course.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#2385D1] hover:shadow-sm transition-all"
                    >
                      <div>
                        <Link
                          to={`/courses/course/${course.slug}`}
                          className="aspect-[4/3] w-full bg-slate-100 overflow-hidden block relative"
                        >
                          <SafeImage
                            src={course.imageUrl || '/src/assets/images/academy_hero_nepal_1796492623982.jpg'}
                            alt={lang === 'ne' ? course.titleNe : course.titleEn}
                            className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                          />
                        </Link>
                        <div className="p-3.5 space-y-1.5">
                          <div className="text-[11px] text-slate-500 truncate">
                            {course.levelLabel || 'Nepal Syllabus'} · {course.durationLabel}
                          </div>
                          <Link
                            to={`/courses/course/${course.slug}`}
                            className="font-display font-semibold text-sm text-[#102A43] hover:text-[#2385D1] line-clamp-2 leading-snug block"
                          >
                            {lang === 'ne' ? course.titleNe : course.titleEn}
                          </Link>
                          <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="w-3.5 h-3.5 text-[#2385D1]" aria-hidden="true" />
                              {subjCount} {t('Subjects', 'विषय')}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                              PDF
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Video className="w-3.5 h-3.5 text-[#D93829]" aria-hidden="true" />
                              {t('Video', 'भिडियो')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#102A43] font-mono-tabular">
                            {course.priceNpr > 0 ? `NPR ${course.priceNpr.toLocaleString()}` : t('Free', 'निःशुल्क')}
                          </div>
                          {course.originalPriceNpr > course.priceNpr && (
                            <div className="text-[11px] text-slate-400 line-through font-mono-tabular">
                              NPR {course.originalPriceNpr.toLocaleString()}
                            </div>
                          )}
                        </div>
                        <Link
                          to={`/courses/course/${course.slug}`}
                          className="px-3 py-1.5 rounded-lg bg-[#2385D1] hover:bg-[#1b6fb1] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          {t('View & Buy', 'कोर्स हेर्नुहोस्')}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 2D: NagrikSewa E-Commerce Store Showcase */}
      {shopCategories.length > 0 && (
        <section className="bg-white border-b border-slate-200 py-11">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#159447]">
                  {t(
                    'NagrikSewa E-Commerce Store · Free Delivery NPR 2,500+ · eSewa & COD',
                    'नागरिक सेवा अनलाइन पसल · रु. २,५०० माथि निःशुल्क डेलिभरी · eSewa र COD'
                  )}
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mt-1">
                  {t(
                    'Shop Gifts, Toys, Baby Care, Health, Fashion, Ladies Items, Appliances & Skincare',
                    'उपहार, खेलौना, शिशु हेरचाह, स्वास्थ्य, फेसन, लेडिज सामान, घरायसी उपकरण र स्किनकेयर'
                  )}
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                  {t(
                    'Explore our full online store curated for families across Nepal — order directly with instant shopping bag checkout.',
                    'नेपालभरका परिवारका लागि छानिएका गुणस्तरीय सामग्रीहरू सिधै अनलाइन कार्टबाट अर्डर गर्नुहोस्।'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117a3a] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Shop Now — Full Store', 'अहिले किन्नुहोस् — पूरा स्टोर')}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-[#102A43] hover:bg-slate-50 text-xs font-bold whitespace-nowrap"
                >
                  <span>{t('Open Bag', 'ब्याग हेर्नुहोस्')}</span>
                </button>
              </div>
            </div>

            {/* Category Links Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {shopCategories.slice(0, 10).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop/category/${cat.slug}`}
                  className="group p-3 rounded-xl bg-[#F5F8FC] hover:bg-[#102A43] border border-slate-200 transition-colors flex items-center gap-3"
                >
                  <img
                    src={cat.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                    alt={lang === 'ne' ? cat.nameNe : cat.nameEn}
                    className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#102A43] group-hover:text-white truncate">
                      {lang === 'ne' ? cat.nameNe : cat.nameEn}
                    </div>
                    <div className="text-[11px] text-[#159447] group-hover:text-[#68D391] font-semibold">
                      {t('Shop Now →', 'हेर्नुहोस् →')}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Featured Products Strip */}
            {homeShopProducts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {homeShopProducts.map((prod) => {
                  const isAdded = justAddedProductId === prod.id;
                  return (
                    <div
                      key={prod.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#159447] hover:shadow-sm transition-all"
                    >
                      <Link
                        to={`/shop/product/${prod.slug}`}
                        className="aspect-[4/3] w-full bg-slate-100 overflow-hidden block"
                      >
                        <SafeImage
                          src={prod.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                          alt={lang === 'ne' ? prod.titleNe : prod.titleEn}
                          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                        />
                      </Link>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {prod.brand || 'NagrikSewa Select'} · {prod.sku}
                          </div>
                          <Link
                            to={`/shop/product/${prod.slug}`}
                            className="font-display font-semibold text-sm text-[#102A43] hover:text-[#159447] line-clamp-2 leading-snug mt-0.5 block"
                          >
                            {lang === 'ne' ? prod.titleNe : prod.titleEn}
                          </Link>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#102A43] font-mono-tabular">
                              NPR {prod.priceNpr.toLocaleString()}
                            </div>
                            {prod.originalPriceNpr > prod.priceNpr && (
                              <div className="text-[11px] text-slate-400 line-through font-mono-tabular">
                                NPR {prod.originalPriceNpr.toLocaleString()}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addItem(prod, 1);
                              setJustAddedProductId(prod.id);
                              window.setTimeout(() => {
                                setJustAddedProductId((c) => (c === prod.id ? null : c));
                              }, 1400);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                              isAdded
                                ? 'bg-[#102A43] text-white'
                                : 'bg-[#159447] hover:bg-[#117a3a] text-white'
                            }`}
                          >
                            {isAdded ? t('Added ✓', 'थपियो ✓') : t('Add to Cart', 'किन्नुहोस्')}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 2D-B: Business Near Me — Local Businesses, Services & Products Across Nepal */}
      {businessCategories.length > 0 && (
        <section className="bg-gradient-to-b from-[#FFF9F5] to-white border-b border-slate-200 py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#EA580C] inline-flex items-center gap-1.5">
                  <Store className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t(
                      'Business Near Me · Local Shops, Workshops, Services & Live Prices',
                      'नजिकैको व्यवसाय · स्थानीय पसल, सेवा तथा प्रत्यक्ष मूल्य निर्देशिका'
                    )}
                  </span>
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mt-1">
                  {t(
                    'Discover Nearby Businesses or Create Your Own Free Storefront',
                    'नजिकैका व्यवसाय र मूल्य खोज्नुहोस् वा आफ्नो व्यवसाय प्रोफाइल बनाउनुहोस्'
                  )}
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                  {t(
                    'Explore 14+ categories across all 77 districts — compare product & service prices, call or WhatsApp local merchants, or list your own business.',
                    '७७ वटै जिल्लाका १४+ श्रेणीमा स्थानीय पसल, मर्मत केन्द्र, क्लिनिक, होटल तथा सेवा र मूल्य हेर्नुहोस् वा निःशुल्क सूचीकृत गर्नुहोस्।'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/business-near-me?create=1"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
                >
                  <Store className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Add Your Business', 'आफ्नो व्यवसाय थप्नुहोस्')}</span>
                </Link>
                <Link
                  to="/business-near-me"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <span>{t('Explore All Near Me', 'सबै व्यवसाय हेर्नुहोस्')}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Business Categories Quick Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {businessCategories.slice(0, 14).map((bcat) => {
                const count = localBusinesses.filter((b) => b.categorySlug === bcat.slug).length;
                return (
                  <Link
                    key={bcat.slug}
                    to={`/business-near-me/category/${bcat.slug}`}
                    className="group bg-white border border-slate-200 hover:border-[#EA580C] hover:bg-[#FFF7ED] rounded-xl p-3 flex flex-col justify-between gap-1 transition-all"
                  >
                    <div className="text-xs font-bold text-[#102A43] group-hover:text-[#EA580C] line-clamp-2 leading-snug">
                      {lang === 'ne' ? bcat.nameNe : bcat.nameEn}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 font-mono-tabular">
                      {count} {t('listed', 'सूचीकृत')}
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Featured Local Storefronts & Sample Product/Service Prices */}
            {localBusinesses.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {localBusinesses
                  .filter((b) => b.isFeaturedOnHome)
                  .slice(0, 6)
                  .map((biz) => {
                    const cat = businessCategories.find((c) => c.slug === biz.categorySlug);
                    const dist = districts.find((d) => d.id === biz.districtId);
                    const sampleOfferings = businessOfferings
                      .filter((o) => o.businessId === biz.id)
                      .slice(0, 2);

                    return (
                      <div
                        key={biz.id}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#EA580C] hover:shadow-sm transition-all"
                      >
                        <div>
                          <Link
                            to={`/business-near-me/${biz.slug}`}
                            className="aspect-[16/9] w-full bg-slate-100 overflow-hidden block"
                          >
                            <SafeImage
                              src={
                                getSafeUrl(biz.coverImageUrl || biz.logoUrl) ||
                                '/src/assets/images/biz_grocery_mart_nepal_1796644320189.jpg'
                              }
                              alt={biz.businessNameEn}
                              className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                            />
                          </Link>
                          <div className="p-4 space-y-2.5">
                            <div className="text-[11px] font-semibold flex flex-wrap items-center gap-x-1.5 text-slate-500">
                              <span className="text-[#EA580C]">
                                {cat ? t(cat.nameEn, cat.nameNe) : biz.categorySlug}
                              </span>
                              {dist && (
                                <>
                                  <span>·</span>
                                  <span>{t(dist.nameEn, dist.nameNe)}</span>
                                </>
                              )}
                              {biz.isVerified && (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-0.5 text-[#159447]">
                                    <BadgeCheck className="w-3 h-3" />
                                    {t('Verified', 'प्रमाणित')}
                                  </span>
                                </>
                              )}
                            </div>

                            <Link
                              to={`/business-near-me/${biz.slug}`}
                              className="font-display font-bold text-base text-[#102A43] hover:text-[#EA580C] line-clamp-1 block"
                            >
                              {t(biz.businessNameEn, biz.businessNameNe)}
                            </Link>

                            <div className="text-xs text-slate-600 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                              <span className="truncate">{biz.streetAddress}</span>
                            </div>

                            {sampleOfferings.length > 0 && (
                              <div className="pt-2 border-t border-slate-100 space-y-1">
                                {sampleOfferings.map((it) => (
                                  <div
                                    key={it.id}
                                    className="flex items-center justify-between gap-2 text-xs"
                                  >
                                    <span className="text-slate-700 truncate">
                                      {t(it.titleEn, it.titleNe)}
                                    </span>
                                    <span className="font-mono-tabular font-bold text-[#102A43] shrink-0">
                                      NPR {it.priceNpr.toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-mono-tabular">{biz.phone}</span>
                          <Link
                            to={`/business-near-me/${biz.slug}`}
                            className="font-bold text-[#EA580C] hover:underline inline-flex items-center gap-1"
                          >
                            <span>{t('Visit Storefront', 'पसल खोल्नुहोस्')}</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 2E: Wecare4love — Complete Digital Hospital, Pharmacy, Doctors, Lab/X-Ray, Ambulance & Blood Bank */}
      <section className="bg-gradient-to-b from-[#FFF8F8] via-white to-[#F5F8FC] border-b border-slate-200 py-11">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#D93829] inline-flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4" aria-hidden="true" />
                <span>
                  {t(
                    'Wecare4love · 24/7 Digital Hospital, Pharmacy & Emergency Care',
                    'Wecare4love · २४/७ डिजिटल अस्पताल, फार्मेसी तथा आकस्मिक स्वास्थ्य सेवा'
                  )}
                </span>
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mt-1">
                {t(
                  'Doctors, Telemedicine, Online Pharmacy, Lab & X-Ray, Ambulance, Blood & Patient Vault',
                  'डाक्टर अपोइन्टमेन्ट, टेलिमेडिसिन, फार्मेसी, ल्याब/एक्स-रे, एम्बुलेन्स, रक्तसञ्चार र बिरामी अभिलेख'
                )}
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                {t(
                  'FastMed-grade online prescription delivery, NMC specialist OPD & video consults, home-pickup diagnostic labs, 24/7 ICU ambulances, blood donor registry & digital patient records.',
                  'विशेषज्ञ डाक्टर परामर्श, पुर्जाबाट औषधि डेलिभरी, घरमै ल्याब परीक्षण, २४ घण्टे एम्बुलेन्स, रक्तदाता निर्देशिका र सुरक्षित बिरामी अभिलेख सेवा।'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/wecare4love"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D93829] hover:bg-[#b92c20] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
              >
                <HeartPulse className="w-4 h-4" aria-hidden="true" />
                <span>{t('Open Wecare4love Hospital Portal', 'Wecare4love पोर्टल खोल्नुहोस्')}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/wecare4love?tab=records"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-[#102A43] hover:bg-slate-50 text-xs font-bold whitespace-nowrap"
              >
                <FileHeart className="w-4 h-4 text-[#D93829]" aria-hidden="true" />
                <span>{t('Patient Records Vault', 'बिरामी स्वास्थ्य अभिलेख')}</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { to: '/wecare4love?tab=doctors', icon: Stethoscope, color: '#2385D1', en: 'Doctor OPD', ne: 'डाक्टर ओपीडी' },
              { to: '/wecare4love?tab=telemedicine', icon: Video, color: '#0D9488', en: 'Telemedicine 24/7', ne: 'भिडियो परामर्श' },
              { to: '/wecare4love?tab=pharmacy', icon: Pill, color: '#159447', en: 'Pharmacy & Rx', ne: 'अनलाइन फार्मेसी' },
              { to: '/wecare4love?tab=lab', icon: FlaskConical, color: '#0284C7', en: 'Lab & X-Ray', ne: 'ल्याब र एक्स-रे' },
              { to: '/wecare4love?tab=ambulance', icon: Ambulance, color: '#D93829', en: '24/7 Ambulance', ne: 'एम्बुलेन्स सेवा' },
              { to: '/wecare4love?tab=blood', icon: Droplets, color: '#B91C1C', en: 'Blood Bank & Donors', ne: 'रक्तसञ्चार र दान' },
              { to: '/wecare4love?tab=records', icon: FileHeart, color: '#7C3AED', en: 'Patient Records', ne: 'बिरामी अभिलेख' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="bg-white border border-slate-200 hover:border-[#D93829] rounded-xl p-3.5 flex flex-col items-center text-center gap-2 transition-all hover:shadow-sm"
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
                    style={{ backgroundColor: item.color }}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-bold text-[#102A43] leading-tight">
                    {t(item.en, item.ne)}
                  </span>
                </Link>
              );
            })}
          </div>

          {wecareFacilities.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {wecareFacilities
                .filter((f) => f.isFeaturedOnHome && f.isActive)
                .slice(0, 3)
                .map((fac) => (
                  <Link
                    key={fac.id}
                    to="/wecare4love"
                    className="bg-white border border-slate-200 hover:border-[#D93829] rounded-xl overflow-hidden flex flex-col justify-between transition-all hover:shadow-md"
                  >
                    <div className="h-40 bg-slate-100 relative">
                      <SafeImage
                        src={getSafeUrl(fac.imageUrl)}
                        alt={t(fac.titleEn, fac.titleNe)}
                        className="w-full h-full object-cover"
                      />
                      {fac.turnaroundLabel && (
                        <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded bg-white/95 text-[#102A43] text-[11px] font-bold shadow-sm">
                          {fac.turnaroundLabel}
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-[11px] font-semibold text-[#0D9488]">{fac.hospitalOrPartner}</div>
                        <h3 className="font-display font-bold text-base text-[#102A43] line-clamp-2 mt-0.5">
                          {t(fac.titleEn, fac.titleNe)}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                          {t(fac.summaryEn, fac.summaryNe)}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className="font-mono-tabular font-bold text-sm text-[#102A43]">
                          NPR {fac.priceNpr.toLocaleString()}
                        </span>
                        <span className="text-xs font-bold text-[#D93829]">
                          {t('Book Now →', 'बुक गर्नुहोस् →')}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
            </div>
          )}

          {wecareDoctors.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Hospital className="w-5 h-5 text-[#D93829] shrink-0" aria-hidden="true" />
                <div className="text-xs sm:text-sm font-semibold text-[#102A43]">
                  {t(
                    `${wecareDoctors.length}+ NMC Specialists Ready for OPD & Video Telemedicine:`,
                    `${wecareDoctors.length}+ एनएमसी दर्ता विशेषज्ञ चिकित्सक उपलब्ध:`
                  )}{' '}
                  <span className="font-normal text-slate-600">
                    {wecareDoctors
                      .slice(0, 3)
                      .map((d) => d.fullName)
                      .join(' · ')}
                  </span>
                </div>
              </div>
              <Link
                to="/wecare4love?tab=doctors"
                className="text-xs font-bold text-[#D93829] hover:underline whitespace-nowrap shrink-0"
              >
                {t('Consult a Doctor →', 'डाक्टर छान्नुहोस् →')}
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Section 3: LinkedIn / Facebook Style 3-Column Network, Feed & Notices Hub */}
      <section className="bg-[#F5F8FC] border-b border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <div className="text-xs font-semibold text-[#159447]">
                {t('Partner Network · Official Bulletins · Video & Text Feed', 'साझेदार सञ्जाल · आधिकारिक बुलेटिन · भिडियो र लेख फिड')}
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mt-0.5">
                {t('Community Feed, Our Partner Q&A & Notices', 'सामुदायिक फिड, हाम्रो साझेदार प्रश्नोत्तर तथा सूचना')}
              </h2>
            </div>
            <Link
              to="/partners"
              className="text-sm font-semibold text-[#2385D1] hover:underline whitespace-nowrap"
            >
              {t('Open Full Our Partner Network →', 'पूर्ण साझेदार नेटवर्क खोल्नुहोस् →')}
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT SIDEBAR: Member Card & Quick Portals */}
            <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
              {/* Profile / Partner Quick Card */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="h-14 bg-gradient-to-r from-[#102A43] to-[#1B3B5A]" />
                <div className="px-4 pb-5 -mt-7">
                  {user && profile ? (
                    <div className="space-y-3">
                      <div className="flex items-end justify-between">
                        {getSafeUrl(profile.avatarUrl) ? (
                          <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white bg-white shadow-sm">
                            <SafeImage
                              src={getSafeUrl(profile.avatarUrl)}
                              alt={profile.fullName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-full border-2 border-white bg-[#159447] text-white font-display font-bold text-base flex items-center justify-center shadow-sm">
                            {userInitials || 'NS'}
                          </div>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#159447]">
                          <Award className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('Active Partner', 'सक्रिय साझेदार')}</span>
                        </span>
                      </div>

                      <div>
                        <Link
                          to={`/partners/${encodeURIComponent(profile.uid)}`}
                          className="font-display font-bold text-base text-[#102A43] hover:text-[#159447] hover:underline block"
                        >
                          {profile.fullName || 'NagrikSewa Partner'}
                        </Link>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                          {profile.partnerPosition ||
                            profile.headline ||
                            (profile.occupationType
                              ? `${profile.occupationType} · NagrikSewa Partner`
                              : t('Verified Partner Member', 'प्रमाणित साझेदार सदस्य'))}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                        <Link
                          to={`/partners/${encodeURIComponent(profile.uid)}`}
                          className="flex items-center justify-between py-1 text-[#2385D1] font-semibold hover:underline"
                        >
                          <span>{t('My Public Partner Profile', 'मेरो साझेदार प्रोफाइल')}</span>
                          <span>→</span>
                        </Link>
                        <Link
                          to="/dashboard/documents"
                          className="flex items-center justify-between py-1 text-[#102A43] hover:text-[#159447]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <FolderLock className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                            <span>{t('Citizen Document Wallet', 'कागजात वालेट')}</span>
                          </span>
                          <span>→</span>
                        </Link>
                        <Link
                          to="/dashboard/profile"
                          className="flex items-center justify-between py-1 text-[#102A43] hover:text-[#159447]"
                        >
                          <span>{t('Edit Profile & Partner Card', 'प्रोफाइल सम्पादन')}</span>
                          <span>→</span>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="w-14 h-14 rounded-full border-2 border-white bg-[#102A43] text-white flex items-center justify-center shadow-sm">
                        <Users className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="font-display font-bold text-base text-[#102A43]">
                          {t('Join Our Partner Network', 'हाम्रो साझेदार नेटवर्कमा जोडिनुहोस्')}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {t(
                            'Share video, photo & text updates, follow partners, and ask or answer questions.',
                            'भिडियो, फोटो र लेख पोस्ट गर्नुहोस्, साझेदार फलो गर्नुहोस् र प्रश्नोत्तर गर्नुहोस्।'
                          )}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Link
                          to="/login"
                          className="text-center py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                        >
                          {t('Sign In', 'लगइन')}
                        </Link>
                        <Link
                          to="/register"
                          className="text-center py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
                        >
                          {t('Register', 'दर्ता')}
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Tools & Portals Menu */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-display font-bold text-[#102A43] uppercase tracking-wider">
                  {t('Quick Citizen Tools', 'द्रुत नागरिक उपकरण')}
                </div>
                <nav className="space-y-1 text-xs font-medium">
                  {[
                    { to: '/partners', icon: Users, en: 'Our Partner & Q&A', ne: 'हाम्रो साझेदार र प्रश्नोत्तर' },
                    { to: '/vacancies', icon: Briefcase, en: 'Job Vacancy & Post Jobs', ne: 'रोजगारी विज्ञापन र पोस्ट' },
                    { to: '/wecare4love', icon: HeartPulse, en: 'Wecare4love Hospital & Care', ne: 'Wecare4love अस्पताल र स्वास्थ्य' },
                    { to: '/shop', icon: ShoppingBag, en: 'Shop Now (E-Commerce Store)', ne: 'अनलाइन पसल (Shop Now)' },
                    { to: '/business-near-me', icon: Store, en: 'Business Near Me & Local Stores', ne: 'नजिकैको व्यवसाय र पसल' },
                    { to: '/courses', icon: GraduationCap, en: 'Education Course Academy', ne: 'शिक्षा कोर्स एकेडेमी' },
                    { to: '/flights', icon: Plane, en: 'Flight Ticket Booking', ne: 'राष्ट्रिय/अन्तर्राष्ट्रिय उडान' },
                    { to: '/transport-booking', icon: Bus, en: 'Bus, EV & Whole Gadi Reserve', ne: 'बस, EV र पूरा गाडी रिजर्भ' },
                    { to: '/digital-marketing', icon: Megaphone, en: 'Digital Marketing & Ads', ne: 'डिजिटल मार्केटिङ बुकिङ' },
                    { to: '/education-abroad', icon: GraduationCap, en: 'Study Abroad (Any Country)', ne: 'विदेश अध्ययन परामर्श' },
                    { to: '/gov-billing', icon: Wallet, en: 'Gov Office Billing (eSewa)', ne: 'eSewa सरकारी कार्यालय बिल' },
                    { to: '/services', icon: Compass, en: 'All Citizen Services', ne: 'सबै नागरिक सेवा' },
                    { to: '/tools', icon: Calendar, en: 'BS/AD Date & PDF/JPG Tools', ne: 'मिति र PDF/JPG कन्भर्टर' },
                    { to: '/office-directory', icon: Building2, en: '77-District Office Directory', ne: 'कार्यालय निर्देशिका' },
                    { to: '/document-services', icon: FileEdit, en: 'Document Assistance Center', ne: 'कागजात सहायता केन्द्र' },
                    { to: '/reports', icon: ShieldAlert, en: 'Public Reports & Complaints', ne: 'सार्वजनिक गुनासो रिपोर्ट' },
                    { to: '/track-request', icon: Search, en: 'Track Reference No.', ne: 'सन्दर्भ नम्बर ट्र्याक' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#102A43] hover:bg-[#F5F8FC] hover:text-[#159447] transition-colors"
                      >
                        <Icon className="w-4 h-4 text-[#2385D1] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t(item.en, item.ne)}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* CENTER STREAM: LinkedIn/Facebook Combined Feed + Post Composer + Rich Notices */}
            <div className="lg:col-span-6">
              <CommunityFeedSection
                newsItems={news}
                showComposer={true}
                initialScope="all"
                compact={true}
                onFollowChange={() => loadMentors()}
              />
            </div>

            {/* RIGHT SIDEBAR: Our Partners to Follow + Rich Media Notices + Latest Vacancies */}
            <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
              {/* Our Partners to Follow Widget */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-[#102A43]">
                    {t('Our Partners to Follow', 'फलो गर्न सकिने साझेदार')}
                  </h3>
                  <Link to="/partners" className="text-xs font-semibold text-[#2385D1] hover:underline">
                    {t('See More →', 'थप हेर्नुहोस् →')}
                  </Link>
                </div>

                <div className="divide-y divide-slate-100">
                  {mentors.slice(0, 5).map((m) => (
                    <div key={m.uid} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                      <Link
                        to={`/partners/${encodeURIComponent(m.uid)}`}
                        className="min-w-0 flex-1 group"
                      >
                        <div className="font-semibold text-xs text-[#102A43] group-hover:text-[#159447] truncate">
                          {m.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {[m.partnerPosition, m.officeName].filter(Boolean).join(' · ') || m.headline}
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums mt-0.5 truncate">
                          {[m.officeAddress || m.location, `${m.followersCount} ${t('followers', 'फलोअर्स')}`]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </Link>
                      {(!profile || profile.uid !== m.uid) && (
                        <button
                          type="button"
                          onClick={() => handleQuickFollow(m.uid)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${
                            m.isFollowing
                              ? 'bg-[#F5F8FC] border border-slate-300 text-[#102A43]'
                              : 'bg-[#102A43] text-white hover:bg-[#1B3B5A]'
                          }`}
                        >
                          {m.isFollowing ? (
                            <span>{t('Following', 'फलो')}</span>
                          ) : (
                            <>
                              <UserPlus className="w-3 h-3" aria-hidden="true" />
                              <span>{t('Follow', 'फलो')}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Latest Verified Notices (with Media Thumbnails) */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-[#102A43] inline-flex items-center gap-1.5">
                    <Newspaper className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                    <span>{t('Latest Notices', 'ताजा सूचना')}</span>
                  </h3>
                  <Link to="/news" className="text-xs font-semibold text-[#2385D1] hover:underline">
                    {t('All →', 'सबै →')}
                  </Link>
                </div>

                <div className="space-y-3">
                  {news.slice(0, 3).map((item) => {
                    const img = getSafeUrl(item.imageUrl);
                    const hasVideo = Boolean(getSafeUrl(item.videoUrl));
                    return (
                      <Link
                        key={item.id}
                        to={`/news/${item.slug}`}
                        className="block group border border-slate-100 rounded-lg p-2.5 hover:border-[#2385D1] transition-colors"
                      >
                        {img && (
                          <div className="h-24 rounded-lg overflow-hidden bg-slate-100 mb-2 relative">
                            <SafeImage
                              src={img}
                              alt={t(item.titleEn, item.titleNe)}
                              className="w-full h-full object-cover"
                            />
                            {hasVideo && (
                              <span className="absolute bottom-1.5 right-1.5 bg-[#102A43]/90 text-white px-1.5 py-0.5 rounded text-[10px] inline-flex items-center gap-1">
                                <PlayCircle className="w-3 h-3" aria-hidden="true" />
                                Video
                              </span>
                            )}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500">
                          {item.category} · <span className="tabular-nums">{item.publishedDate}</span>
                        </div>
                        <div className="font-display font-semibold text-xs text-[#102A43] group-hover:text-[#159447] line-clamp-2 mt-0.5">
                          {t(item.titleEn, item.titleNe)}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Latest Vacancies Compact */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-[#102A43]">
                    {t(UI_COPY.latestVacancies.en, UI_COPY.latestVacancies.ne)}
                  </h3>
                  <Link to="/vacancies" className="text-xs font-semibold text-[#2385D1] hover:underline">
                    {t('All →', 'सबै →')}
                  </Link>
                </div>
                <div className="divide-y divide-slate-100">
                  {vacancies.slice(0, 3).map((vac) => (
                    <Link
                      key={vac.id}
                      to={`/vacancies/${vac.slug}`}
                      className="block py-2 first:pt-0 last:pb-0 group"
                    >
                      <div className="font-semibold text-xs text-[#102A43] group-hover:text-[#159447] line-clamp-1">
                        {t(vac.titleEn, vac.titleNe)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {t(vac.organizationEn, vac.organizationNe)} · {vac.deadline}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Section 3B: Commercial Job Vacancy & Career Marketplace Showcase */}
      {vacancies.length > 0 && (
        <section className="bg-white border-b border-slate-200 py-11">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] inline-flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t(
                      'Job Vacancy Portal · Photo, Video & Text Job Posts · Direct CV Apply',
                      'रोजगारी विज्ञापन पोर्टल · फोटो, भिडियो र लेख सहित विज्ञापन · प्रत्यक्ष आवेदन'
                    )}
                  </span>
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mt-1">
                  {t(
                    'Latest Job Vacancies & Hiring Across Nepal',
                    'नेपालभरका ताजा रोजगारी विज्ञापन तथा करियर अवसरहरू'
                  )}
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                  {t(
                    'Browse verified public & private openings, watch company hiring videos, apply directly with your CV, or publish your own job vacancy.',
                    'सरकारी तथा निजी संस्थाका रोजगारी विज्ञापन हेर्नुहोस्, सीधै बायोडाटा सहित आवेदन दिनुहोस् वा आफ्नो संस्थाको विज्ञापन पोस्ट गर्नुहोस्।'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to="/vacancies?post=1"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117a3a] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('+ Post Job Vacancy', '+ रोजगारी विज्ञापन पोस्ट')}</span>
                </Link>
                <Link
                  to="/vacancies"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <span>{t('Explore All Vacancies', 'सबै विज्ञापन हेर्नुहोस्')}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {vacancies.slice(0, 6).map((vac) => {
                const img = getSafeUrl(vac.imageUrl);
                const hasVideo = Boolean(getSafeUrl(vac.videoUrl));
                return (
                  <Link
                    key={vac.id}
                    to={`/vacancies/${vac.slug}`}
                    className="group bg-[#F5F8FC] hover:bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl overflow-hidden flex flex-col justify-between transition-all hover:shadow-md"
                  >
                    <div>
                      {img && (
                        <div className="h-36 bg-slate-100 relative overflow-hidden border-b border-slate-200">
                          <SafeImage
                            src={img}
                            alt={t(vac.titleEn, vac.titleNe)}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#102A43]/90 text-white text-[10px] font-bold">
                            {vac.employmentType || 'Full-Time'}
                          </span>
                          {hasVideo && (
                            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#D93829] text-white text-[10px] font-bold">
                              <PlayCircle className="w-3 h-3" aria-hidden="true" />
                              <span>{t('Video Pitch', 'भिडियो')}</span>
                            </span>
                          )}
                        </div>
                      )}
                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#2385D1]">{vac.category}</span>
                          <span className="text-slate-500 font-mono-tabular">
                            {vac.openingsCount || 1} {t('Openings', 'पद')}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base text-[#102A43] group-hover:text-[#1D4ED8] line-clamp-2 leading-snug">
                          {t(vac.titleEn, vac.titleNe)}
                        </h3>
                        <div className="text-xs font-semibold text-[#159447] truncate">
                          {t(vac.organizationEn, vac.organizationNe)}
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {t(vac.descriptionEn || vac.qualificationEn, vac.descriptionNe || vac.qualificationNe)}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 text-slate-600 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#2385D1] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t(vac.locationEn, vac.locationNe)}</span>
                      </span>
                      <span className="font-bold text-[#159447] shrink-0">
                        {t('Apply Now →', 'आवेदन दिनुहोस् →')}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Popular Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43]">
              {t(UI_COPY.popularServices.en, UI_COPY.popularServices.ne)}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t(
                'Direct procedural checklists, official links, and document requirements for citizens across Nepal.',
                'नेपालभरका नागरिकहरूका लागि प्रत्यक्ष प्रक्रिया सूची, आधिकारिक लिङ्क र कागजात जानकारी।'
              )}
            </p>
          </div>
          <Link
            to="/services"
            className="text-sm font-semibold text-[#2385D1] hover:underline whitespace-nowrap"
          >
            {t('Explore All Services →', 'सबै सेवाहरू हेर्नुहोस् →')}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {popularServices.map((svc) => {
            const videoLink = getSafeUrl(svc.youtubeUrl || siteSettings.defaultYoutubeUrl);
            const svcImg = getSafeUrl(svc.imageUrl);
            return (
              <div
                key={svc.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#2385D1] transition-colors flex flex-col justify-between"
              >
                <div>
                  {svcImg && (
                    <div className="h-32 bg-slate-100 border-b border-slate-100 overflow-hidden">
                      <SafeImage src={svcImg} alt={t(svc.titleEn, svc.titleNe)} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-5 pb-0">
                    <div className="text-xs text-slate-500 mb-1.5 flex items-center gap-1.5">
                      <span>{t(svc.authorityEn, svc.authorityNe)}</span>
                    </div>
                    <Link to={`/services/${svc.slug}`} className="block group">
                      <h3 className="font-display font-semibold text-base text-[#102A43] group-hover:text-[#159447] leading-snug">
                        {t(svc.titleEn, svc.titleNe)}
                      </h3>
                    </Link>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                      {t(svc.summaryEn, svc.summaryNe)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 p-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">
                    {svc.verificationStatus === 'verified'
                      ? t('Verified Reference', 'प्रमाणित सन्दर्भ')
                      : t('Pending Verification', 'प्रमाणीकरण बाँकी')}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {videoLink && (
                      <a
                        href={videoLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold"
                      >
                        <Youtube className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('YouTube', 'भिडियो')}</span>
                      </a>
                    )}
                    <Link
                      to={`/services/${svc.slug}`}
                      className="font-semibold text-[#159447] hover:underline"
                    >
                      {t('View Guide →', 'विवरण हेर्नुहोस् →')}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 5: Main Service Categories */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43]">
              {t(UI_COPY.mainCategories.en, UI_COPY.mainCategories.ne)}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t(
                'Browse specialized portals covering personal documents, employment, business, transport, land, agriculture, and health.',
                'व्यक्तिगत कागजात, रोजगारी, व्यवसाय, यातायात, भूमि, कृषि तथा स्वास्थ्य सेवाका विशेष पोर्टलहरू।'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {categories.map((cat) => {
              const IconComp = ICON_MAP[cat.icon] || FileText;
              const targetRoute = CATEGORY_ROUTE_MAP[cat.slug] || `/services?category=${cat.slug}`;
              return (
                <Link
                  key={cat.id}
                  to={targetRoute}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-5 hover:bg-white hover:border-[#159447] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#102A43] mb-3">
                      <IconComp className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display font-semibold text-base text-[#102A43]">
                      {t(cat.nameEn, cat.nameNe)}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {t(cat.descriptionEn, cat.descriptionNe)}
                    </p>
                  </div>
                  <div className="mt-4 text-xs font-semibold text-[#2385D1]">
                    {t('Open Category →', 'क्षेत्र खोल्नुहोस् →')}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 6: How NagrikSewa Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] mb-6">
          {t(UI_COPY.howItWorks.en, UI_COPY.howItWorks.ne)}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {howItWorksSteps.map((step) => (
            <div
              key={step.num}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="font-mono-tabular text-xs font-semibold text-[#159447] mb-2">
                  {step.num}
                </div>
                <h3 className="font-display font-semibold text-base text-[#102A43]">
                  {t(step.titleEn, step.titleNe)}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {t(step.descEn, step.descNe)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 7: Government Offices & Private Institutions Split */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-48 overflow-hidden border-b border-slate-200">
              <SafeImage
                src={getSafeUrl('/src/assets/images/office_directory_nepal_1796396250525.jpg')}
                alt={t('Nepal public service center building', 'नेपाल सार्वजनिक सेवा कार्यालय भवन')}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h2 className="font-display font-bold text-xl text-[#102A43]">
                  {t(UI_COPY.govInstitutions.en, UI_COPY.govInstitutions.ne)}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5">
                  {t(
                    'Explore Ministries, Departments, Public Commissions, and local offices across Nepal with verified portal links.',
                    'मन्त्रालय, विभाग, आयोग तथा स्थानीय कार्यालयहरूको प्रमाणित विवरण र पोर्टल लिङ्क खोज्नुहोस्।'
                  )}
                </p>
                <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
                  {offices.slice(0, 4).map((off) => (
                    <li key={off.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <Link
                        to={`/office-directory/${off.slug}`}
                        className="font-medium text-[#102A43] hover:text-[#159447] truncate"
                      >
                        {t(off.nameEn, off.nameNe)}
                      </Link>
                      <span className="text-xs text-slate-500 shrink-0">{off.officeType}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-5">
                <Link
                  to="/office-directory"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2385D1] hover:underline"
                >
                  {t('Browse Office Directory →', 'कार्यालय निर्देशिका हेर्नुहोस् →')}
                </Link>
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-48 overflow-hidden border-b border-slate-200">
              <SafeImage
                src={getSafeUrl('/src/assets/images/category_citizen_docs_1796396249539.jpg')}
                alt={t('Organized citizen documentation and banking folders', 'नागरिक कागजात तथा संस्थागत फाइलहरू')}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h2 className="font-display font-bold text-xl text-[#102A43]">
                  {t(UI_COPY.privateInstitutions.en, UI_COPY.privateInstitutions.ne)}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5">
                  {t(
                    'Banks, universities, hospitals, utility providers, insurance companies, cooperatives, and NGOs.',
                    'वाणिज्य बैंक, विश्वविद्यालय, अस्पताल, दूरसञ्चार, विद्युत, बीमा कम्पनी र सहकारी संस्थाहरू।'
                  )}
                </p>
                <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
                  {institutions.slice(0, 4).map((inst) => (
                    <li key={inst.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <Link
                        to={`/private-services/${inst.slug}`}
                        className="font-medium text-[#102A43] hover:text-[#159447] truncate"
                      >
                        {t(inst.nameEn, inst.nameNe)}
                      </Link>
                      <span className="text-xs text-slate-500 shrink-0">{inst.sector}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-5">
                <Link
                  to="/private-services"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2385D1] hover:underline"
                >
                  {t('Browse Non-Government Directory →', 'गैर-सरकारी निर्देशिका हेर्नुहोस् →')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Province and District Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43]">
              {t(UI_COPY.provinceDirectory.en, UI_COPY.provinceDirectory.ne)}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t(
                'Navigate Nepal’s federal directory from Province to District, Municipality/Rural Municipality, Ward, and Office.',
                'प्रदेशदेखि जिल्ला, नगरपालिका/गाउँपालिका, वडा र कार्यालयसम्मको संघीय निर्देशिका।'
              )}
            </p>
          </div>
          <Link to="/provinces" className="text-sm font-semibold text-[#2385D1] hover:underline">
            {t('Open Geographic Explorer →', 'भौगोलिक निर्देशिका खोल्नुहोस् →')}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {provinces.map((p) => (
            <Link
              key={p.id}
              to={`/districts?provinceId=${p.id}`}
              className="bg-white border border-slate-200 rounded-xl p-4 hover:border-[#2385D1] transition-colors"
            >
              <div className="text-xs font-mono-tabular text-slate-500">
                {p.code} · {p.districtCount} {t('Districts', 'जिल्ला')}
              </div>
              <div className="font-display font-semibold text-base text-[#102A43] mt-1">
                {t(p.nameEn, p.nameNe)}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {t('Capital:', 'राजधानी:')} {t(p.capitalEn, p.capitalNe)}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 9: Document Assistance Centre & Public Reporting */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-48 overflow-hidden border-b border-slate-200">
              <SafeImage
                src={getSafeUrl('/src/assets/images/document_assistance_center_1796396251172.jpg')}
                alt={t('Document preparation and digital scanning desk', 'कागजात तयारी तथा स्क्यानिङ सहायता केन्द्र')}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h2 className="font-display font-bold text-xl text-[#102A43]">
                  {t(UI_COPY.docPrepCenter.en, UI_COPY.docPrepCenter.ne)}
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {t(
                    'Need clean Nepali Unicode typing, formal applications, CVs, PDF compression, translation, or online form preparation? View transparent service charges and submit securely.',
                    'नेपाली युनिकोड टाइपिङ, निवेदन लेखन, बायोडाटा, पीडीएफ मिलाउने, अनुवाद वा अनलाइन फारम सहायता चाहिन्छ? पारदर्शी शुल्क हेरी सुरक्षित अनुरोध पठाउनुहोस्।'
                  )}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/document-services"
                  className="px-4 py-2 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-sm font-semibold rounded-lg"
                >
                  {t('View Service Charges', 'सेवा शुल्क सूची हेर्नुहोस्')}
                </Link>
                <Link
                  to="/request-service"
                  className="px-4 py-2 bg-white border border-slate-300 text-[#102A43] hover:border-[#102A43] text-sm font-semibold rounded-lg"
                >
                  {t('Request Assistance', 'सहायता अनुरोध')}
                </Link>
              </div>
            </div>
          </div>

          <div className="bg-[#102A43] text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs text-[#68D391] mb-3">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>{t('Civic Transparency & Feedback', 'नागरिक पारदर्शिता तथा गुनासो')}</span>
              </div>
              <h2 className="font-display font-bold text-2xl">
                {t(UI_COPY.publicReporting.en, UI_COPY.publicReporting.ne)}
              </h2>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                {t(
                  'Document issues across roads, water supply, electricity, healthcare, education, municipality services, or consumer protection with location context and receive a NagrikSewa tracking ID.',
                  'सडक, खानेपानी, विद्युत, स्वास्थ्य, शिक्षा, स्थानीय सेवा वा उपभोक्ता हित सम्बन्धी समस्या स्थान सहित रिपोर्ट गर्नुहोस् र सन्दर्भ नम्बर प्राप्त गर्नुहोस्।'
                )}
              </p>
              <p className="text-xs text-slate-400 mt-4 border-t border-white/10 pt-3">
                {t(
                  'Note: Submitting a report on NagrikSewa records your report for platform review and tracking; it is not an officially registered government complaint.',
                  'नोट: नागरिक सेवामा पेश गरिएको रिपोर्ट हाम्रो प्लेटफर्ममा समीक्षा र ट्र्याकिङका लागि मात्र दर्ता हुन्छ; यो सरकारी निकायमा आधिकारिक उजुरी दर्ता होइन।'
                )}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/reports"
                className="px-5 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg"
              >
                {t('Submit a Public Report', 'सार्वजनिक रिपोर्ट पठाउनुहोस्')}
              </Link>
              <Link
                to="/track-request"
                className="px-5 py-2.5 border border-white/25 hover:border-white text-white text-sm font-semibold rounded-lg"
              >
                {t('Check Report Status', 'रिपोर्ट स्थिति हेर्नुहोस्')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 10: Frequently Asked Questions & Contact Support */}
      <section className="bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <h2 className="font-display font-bold text-2xl text-[#102A43] mb-5">
              {t(UI_COPY.faqTitle.en, UI_COPY.faqTitle.ne)}
            </h2>
            <div className="space-y-2.5">
              {homeFaqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-4 font-medium text-sm text-[#102A43] hover:bg-slate-50"
                    >
                      <span>{t(faq.qEn, faq.qNe)}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {t(faq.aEn, faq.aNe)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-6 h-full flex flex-col justify-between">
              <div>
                <h2 className="font-display font-bold text-2xl text-[#102A43]">
                  {t(UI_COPY.contactSupport.en, UI_COPY.contactSupport.ne)}
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {t(
                    'Have a question about a service procedure, want to report outdated information, or need assistance with your NagrikSewa request?',
                    'कुनै सेवा प्रक्रियाबारे प्रश्न छ, गलत/पुरानो विवरण सच्याउन चाहनुहुन्छ वा अनुरोधमा सहयोग चाहिन्छ?'
                  )}
                </p>
                <div className="mt-5 space-y-2 text-sm text-[#102A43]">
                  <div>
                    <span className="text-slate-500">{t('Email:', 'इमेल:')} </span>
                    <span className="font-medium">{siteSettings.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">{t('Help Desk:', 'सहायता फोन:')} </span>
                    <span className="font-mono-tabular font-medium">{siteSettings.phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">{t('Hours:', 'कार्य समय:')} </span>
                    <span>{t(siteSettings.workingHoursEn, siteSettings.workingHoursNe)}</span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-slate-600">
                    {t('Connect on Social Apps & Play Store:', 'आधिकारिक एप र सामाजिक सञ्जालमा जोडिनुहोस्:')}
                  </div>
                  <SocialAppLinks variant="section" showLabels />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  className="px-5 py-2.5 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-sm font-semibold rounded-lg"
                >
                  {t('Contact Support', 'सम्पर्क फारम खोल्नुहोस्')}
                </Link>
                <Link
                  to="/faq"
                  className="px-5 py-2.5 bg-white border border-slate-300 text-[#102A43] text-sm font-semibold rounded-lg"
                >
                  {t('Read All FAQs', 'सबै प्रश्नोत्तर')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
