import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  FolderOpen,
  Laptop,
  MessageCircle,
  Phone,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { UI_COPY } from '../i18n/translations';
import { SeoHead } from '../components/SeoHead';
import { HomeSocialCommunitySection } from '../components/home/HomeSocialCommunitySection';
import { HomeConnectionsSection } from '../components/home/HomeConnectionsSection';
import { HomeReelsSection } from '../components/home/HomeReelsSection';
import { HomeNearMeSection } from '../components/home/HomeNearMeSection';
import { HomeServicesDirectorySection } from '../components/home/HomeServicesDirectorySection';
import { HomeHelpAssistBar } from '../components/home/HomeHelpAssistBar';

const HERO_HIMALAYA_BG = '/src/assets/images/hero_himalaya_royal_bg_1797348407760.jpg';

export function HomePage() {
  const { t } = useLanguage();
  const { user, profile, unreadMessages } = useAuth();
  const { provinces, siteSettings } = useData();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'service' | 'office' | 'location'>('service');
  const [selectedProvinceId, setSelectedProvinceId] = useState('');

  // Cross-section one-page modal & guided-mode coordination state
  const [externalProfileUid, setExternalProfileUid] = useState<string | null>(null);
  const [externalShopSlug, setExternalShopSlug] = useState<string | null>(null);
  const [guidedMode, setGuidedMode] = useState(false);

  const cleanHelpPhone = useMemo(
    () => (siteSettings.phone || '+977-01-5970000').replace(/[^\d+]/g, ''),
    [siteSettings.phone]
  );

  const handleSelectShopSlug = useCallback((slug: string) => {
    setExternalShopSlug(slug);
    document.getElementById('shops-near-me')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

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

  return (
    <div className="bg-[#F0F2F5] text-[#050505]">
      <SeoHead
        title="NagrikSewa · नागरिक सेवा — One Nepal. Every Service. One Trusted Platform."
        description="Your trusted digital partner for government and non-government services across Nepal. Find services, prepare documents, connect with local providers, and explore nearby businesses."
      />

      {/* 1. ROYAL HIMALAYAN HERO (Matched to Uploaded Mockup) */}
      <section className="relative overflow-hidden bg-[#06183D] text-white">
        {/* Himalayan Peaks, Nepal Flag & Pagoda Temple Backdrop */}
        <img
          src={HERO_HIMALAYA_BG}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#061A46]/80 via-[#08245E]/55 to-[#05153B]/95"
        />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-11 pb-12 sm:pb-14 text-center space-y-5">
          {/* Top Golden Glossy Brand Pill */}
          <div className="flex flex-col items-center gap-2.5">
            <div className="inline-flex items-center justify-center px-6 py-1.5 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#D99B26] text-[#081C42] font-display font-black text-xs sm:text-sm tracking-[0.12em] uppercase shadow-[0_6px_20px_rgba(250,204,21,0.38)] border border-white/60">
              NAGRIKSEWA · नागरिक सेवा
            </div>

            <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#F8FAFC]/95 tracking-wide">
              <span className="h-px w-8 sm:w-12 bg-[#FACC15]/75" aria-hidden="true" />
              <span>One Nepal. Every Service. One Trusted Platform.</span>
              <span className="h-px w-8 sm:w-12 bg-[#FACC15]/75" aria-hidden="true" />
            </div>
          </div>

          {/* High-Contrast Centerpiece Headline */}
          <div className="space-y-2 pt-1 max-w-3xl mx-auto">
            <h1 className="space-y-1 text-balance">
              <span className="block font-display font-black text-3xl sm:text-5xl text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.55)]">
                घरमै बस्नुहोस्,
              </span>
              <span className="block font-display font-black text-4xl sm:text-6xl bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] bg-clip-text text-transparent drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)] leading-tight py-0.5">
                काम गराउनुहोस्!
              </span>
              <span className="block font-display font-extrabold text-xl sm:text-3xl text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] pt-0.5">
                तपाईंको काम गर्ने जिम्मा, अब हाम्रो!
              </span>
            </h1>

            {/* Gold Diamond Divider */}
            <div className="flex items-center justify-center gap-3 py-1" aria-hidden="true">
              <span className="h-px w-16 sm:w-24 bg-gradient-to-r from-transparent to-[#FACC15]" />
              <span className="w-2.5 h-2.5 rotate-45 bg-[#FACC15] shadow-[0_0_10px_#FACC15]" />
              <span className="h-px w-16 sm:w-24 bg-gradient-to-l from-transparent to-[#FACC15]" />
            </div>

            <p className="text-sm sm:text-lg font-medium text-[#EFF6FF]/95 max-w-2xl mx-auto leading-relaxed drop-shadow-xs">
              {t(
                'Your trusted digital partner for government and non-government services across Nepal.',
                'नेपालभरका सरकारी तथा गैर-सरकारी अनलाइन सेवा, कागजात तयारी र स्थानीय सेवाका लागि तपाईंको भरपर्दो डिजिटल साझेदार।'
              )}
            </p>
          </div>

          {/* Centered Glossy Pill CTAs + Hotline */}
          <div className="flex flex-col items-center gap-3 pt-1">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-xl">
              <Link
                to="/services"
                className="w-full sm:w-auto sm:min-w-[260px] min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-[#081C42] font-display font-black text-base sm:text-lg shadow-[0_10px_28px_rgba(250,204,21,0.42)] border border-white/70 transition-all"
              >
                <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('Explore All Services', 'सम्पूर्ण सेवा हेर्नुहोस्')}</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </Link>

              <Link
                to="/contact"
                className="w-full sm:w-auto sm:min-w-[260px] min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-2.5 rounded-full bg-[#081F4A]/85 hover:bg-[#0D2E6B] border border-[#FACC15]/75 text-white font-display font-bold text-sm sm:text-base shadow-lg backdrop-blur-sm transition-all"
              >
                <Phone className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span>{t('Contact Us · सम्पर्क गर्नुहोस्', 'सम्पर्क गर्नुहोस्')}</span>
              </Link>
            </div>

            <a
              href={`tel:${cleanHelpPhone}`}
              className="inline-flex items-center gap-2 px-4 py-1 text-base sm:text-lg font-extrabold text-[#FACC15] hover:text-white transition-colors"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular tracking-wide">{siteSettings.phone}</span>
            </a>
          </div>

          {/* 3 Glassmorphic Quick-Service Cards (Form Filling / Documents / Online Apply) */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-3xl mx-auto pt-2">
            <Link
              to="/request-service#apply-form"
              className="group bg-[#08204D]/80 hover:bg-[#0C2D6B]/90 backdrop-blur-md border border-[#60A5FA]/55 hover:border-[#FACC15] rounded-2xl px-2.5 py-4 sm:p-5 flex flex-col items-center justify-center gap-2 shadow-[0_8px_24px_rgba(4,16,42,0.5)] transition-all hover:-translate-y-0.5"
            >
              <span className="w-11 h-11 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/50 flex items-center justify-center text-[#FACC15] group-hover:scale-105 transition-transform">
                <FileText className="w-6 h-6" aria-hidden="true" />
              </span>
              <span className="font-display font-extrabold text-xs sm:text-base text-white leading-snug">
                {t('फाराम भर्ने', 'फाराम भर्ने')}
              </span>
            </Link>

            <Link
              to="/services"
              className="group bg-[#08204D]/80 hover:bg-[#0C2D6B]/90 backdrop-blur-md border border-[#60A5FA]/55 hover:border-[#FACC15] rounded-2xl px-2.5 py-4 sm:p-5 flex flex-col items-center justify-center gap-2 shadow-[0_8px_24px_rgba(4,16,42,0.5)] transition-all hover:-translate-y-0.5"
            >
              <span className="w-11 h-11 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/50 flex items-center justify-center text-[#FACC15] group-hover:scale-105 transition-transform">
                <FolderOpen className="w-6 h-6" aria-hidden="true" />
              </span>
              <span className="font-display font-extrabold text-xs sm:text-base text-white leading-snug">
                {t('कागजात तथा दर्ता', 'कागजात तथा दर्ता')}
              </span>
            </Link>

            <Link
              to="/bookings"
              className="group bg-[#08204D]/80 hover:bg-[#0C2D6B]/90 backdrop-blur-md border border-[#60A5FA]/55 hover:border-[#FACC15] rounded-2xl px-2.5 py-4 sm:p-5 flex flex-col items-center justify-center gap-2 shadow-[0_8px_24px_rgba(4,16,42,0.5)] transition-all hover:-translate-y-0.5"
            >
              <span className="w-11 h-11 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/50 flex items-center justify-center text-[#FACC15] group-hover:scale-105 transition-transform">
                <Laptop className="w-6 h-6" aria-hidden="true" />
              </span>
              <span className="font-display font-extrabold text-xs sm:text-base text-white leading-snug">
                {t('अनलाइन आवेदन', 'अनलाइन आवेदन')}
              </span>
            </Link>
          </div>
        </div>

        {/* Smooth Curved Gold-Trimmed Wave Transition */}
        <svg
          className="block w-full h-8 sm:h-11 -mb-px"
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,18 Q720,76 1440,18 L1440,70 L0,70 Z"
            fill="#F0F2F5"
          />
          <path
            d="M0,18 Q720,76 1440,18"
            fill="none"
            stroke="#FACC15"
            strokeWidth="4"
          />
        </svg>
      </section>

      {/* Clean Trust Metadata Strip & Integrated Citizen Search Bar */}
      <section className="bg-[#F0F2F5] pb-6 pt-2 px-4 sm:px-6 border-b border-[#CED0D4]">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs sm:text-sm font-bold text-[#0B224B]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#159447]" aria-hidden="true" />
              {t('All 7 Provinces & 77 Districts', '७ प्रदेश र ७७ जिल्ला समेटिएको')}
            </span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span>{t('Form Filling & Document Prep', 'फाराम भर्ने र कागजात तयारी')}</span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span>{t('Local & Citizen Services', 'स्थानीय तथा नागरिक सेवाहरू')}</span>
          </div>

          <form
            onSubmit={handleHeroSearch}
            className="bg-white border border-[#D4E2F4] rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-[0_10px_28px_rgba(11,34,75,0.08)] text-[#10243A]"
          >
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Search type">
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
                  className={`px-4 py-1.5 text-[13.5px] font-bold rounded-lg transition-colors whitespace-nowrap ${
                    searchScope === mode.key
                      ? 'bg-[#1877F2] text-white border border-[#1877F2] shadow-xs'
                      : 'bg-[#F0F2F5] text-[#050505] border border-[#CED0D4] hover:border-[#1877F2] hover:text-[#1877F2]'
                  }`}
                >
                  {t(mode.en, mode.ne)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6 relative">
                <Search
                  className="w-5 h-5 text-[#173B5E] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(UI_COPY.searchPlaceholder.en, UI_COPY.searchPlaceholder.ne)}
                  className="w-full bg-[#F8FAFC] border border-[#DCE6F2] rounded-xl pl-11 pr-4 py-2.5 text-[15px] font-medium text-[#10243A] placeholder:text-[#526273] focus:outline-none focus:border-[#1877F2] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={selectedProvinceId}
                  onChange={(e) => setSelectedProvinceId(e.target.value)}
                  aria-label={t('Select Province', 'प्रदेश छान्नुहोस्')}
                  className="w-full bg-[#F8FAFC] border border-[#DCE6F2] rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-[#10243A] focus:outline-none focus:border-[#1877F2] focus:bg-white"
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
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[15px] shadow-sm transition-colors"
                >
                  {t('Search Services', 'सेवा खोज्नुहोस्')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Quick Section Navigator & Guided Mode Strip (Strictly AFTER Search Service) */}
      <div className="bg-white border-b border-[#CED0D4] shadow-xs">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label={t('Homepage quick sections', 'गृहपृष्ठ खण्ड नेभिगेसन')}
            className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
          >
            {[
              { href: '#community-feed', labelNe: 'समुदाय फिड', labelEn: 'Community Feed' },
              { href: '#batches-hub', labelNe: 'पेशागत ब्याच', labelEn: 'Occupational Batches' },
              { href: '#connections-hub', labelNe: 'साथी र साझेदार', labelEn: 'Friends & Partners' },
              { href: '#reels-section', labelNe: 'रिल्स र भिडियो', labelEn: 'Reels & Videos' },
              { href: '#products-near-me', labelNe: 'नजिकका सामान र सेवा', labelEn: 'Near Me' },
              { href: '#services-directory', labelNe: '१६ सेवाहरू', labelEn: '16 Services' },
              { href: '#help-support', labelNe: 'सहयोग केन्द्र', labelEn: 'Help Center' },
            ].map((navItem) => (
              <a
                key={navItem.href}
                href={navItem.href}
                className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-full bg-[#E4E6EB] hover:bg-[#1877F2] hover:text-white text-[14px] sm:text-[15px] font-bold text-[#050505] whitespace-nowrap transition-colors"
              >
                {t(navItem.labelEn, navItem.labelNe)}
              </a>
            ))}
            <Link
              to="/messages"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white text-[14px] sm:text-[15px] font-bold whitespace-nowrap transition-colors shadow-xs"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {t('Inbox', 'इनबक्स')}
                {unreadMessages > 0 ? ` (${unreadMessages})` : ''}
              </span>
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setGuidedMode((v) => !v)}
            aria-pressed={guidedMode}
            className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-[14px] sm:text-[15px] font-bold whitespace-nowrap transition-colors shadow-xs ${
              guidedMode
                ? 'bg-[#42B72A] hover:bg-[#36A420] text-white'
                : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {guidedMode
                ? t('Guided Mode: ON', 'सरल गाइड: चालु')
                : t('Simple Guided Mode', 'सरल गाइड मोड')}
            </span>
          </button>
        </div>
      </div>

      {/* SECTIONS B & C. COMMUNITY & SOCIAL FEED + STICKY CITIZEN SIDEBAR */}
      <section
        id="community-feed"
        className="bg-[#F0F2F5] border-b border-[#CED0D4] py-8 sm:py-10"
        aria-label={t('Community & Social Feed', 'समुदाय तथा सामाजिक फिड')}
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary 8-Column Social Feed & Post Composer */}
          <div className="lg:col-span-8 min-w-0">
            <HomeSocialCommunitySection
              onOpenAuthorProfile={(uid) => setExternalProfileUid(uid)}
              guidedMode={guidedMode}
            />
          </div>

          {/* Sticky 4-Column Citizen Utility Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-5">
            {/* Citizen Profile / Quick Action Desk */}
            <div className="bg-white border border-[#CED0D4] rounded-2xl p-6 shadow-sm space-y-5">
              {user && profile ? (
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-full bg-[#1877F2] text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                    {(profile.fullName || 'NS').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-lg text-[#050505] truncate">
                      {profile.fullName}
                    </div>
                    <div className="text-sm text-[#65676B] truncate">{profile.email}</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1877F2]">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>{t('Citizen Digital Desk', 'नागरिक डिजिटल डेस्क')}</span>
                  </div>
                  <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#050505]">
                    {t(
                      'Join NagrikSewa Community',
                      'नागरिक सेवा समुदायमा जोडिनुहोस्'
                    )}
                  </h3>
                  <p className="text-[15px] text-[#65676B] leading-relaxed">
                    {t(
                      'Sign in to post questions, follow verified partners, connect with friends, and upload documents.',
                      'प्रश्न सोध्न, साझेदार फलो गर्न, साथी जोड्न र कागजात सुरक्षित राख्न लगइन गर्नुहोस्।'
                    )}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {user ? (
                  <Link
                    to="/dashboard"
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[15px] font-bold transition-colors shadow-xs"
                  >
                    <UserCheck className="w-5 h-5" aria-hidden="true" />
                    <span>{t('My Account', 'मेरो खाता')}</span>
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[15px] font-bold transition-colors shadow-xs"
                  >
                    <span>{t('Sign In / Join', 'लगइन / दर्ता')}</span>
                  </Link>
                )}

                <Link
                  to="/request-service#apply-form"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-[15px] font-bold transition-colors shadow-xs"
                >
                  <FileText className="w-5 h-5" aria-hidden="true" />
                  <span>{t('Apply / Upload', 'आवेदन / अपलोड')}</span>
                </Link>
              </div>
            </div>

            {/* Direct Messages & Messenger Inbox Card */}
            <div className="bg-white border border-[#CED0D4] rounded-2xl p-6 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#1877F2]">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" />
                  <span>{t('Messenger & Inbox', 'सन्देश र इनबक्स')}</span>
                </div>
                {unreadMessages > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-bold">
                    {unreadMessages} {t('New', 'नयाँ')}
                  </span>
                )}
              </div>
              <h3 className="font-display font-extrabold text-xl text-[#050505] leading-snug">
                {t('Direct Chat with Partners & Citizens', 'साझेदार तथा नागरिकसँग प्रत्यक्ष सन्देश')}
              </h3>
              <p className="text-[14.5px] text-[#65676B] leading-relaxed">
                {t(
                  'Message any verified partner privately inside NagrikSewa and view all replies in your Inbox.',
                  'कुनै पनि प्रमाणित साझेदारलाई सुरक्षित रूपमा सन्देश पठाउनुहोस् र इनबक्समा जवाफ हेर्नुहोस्।'
                )}
              </p>
              <Link
                to="/messages"
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[15px] font-bold transition-colors shadow-xs"
              >
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
                <span>{t('Open Messages Inbox', 'सन्देश इनबक्स खोल्नुहोस्')}</span>
              </Link>
            </div>

            {/* Partners & Offices Quick Directory Card */}
            <div className="bg-gradient-to-br from-[#1877F2] to-[#0D5BBF] text-white rounded-2xl p-6 space-y-4 shadow-md">
              <div className="inline-flex items-center gap-2 text-sm font-extrabold text-white/95">
                <BadgeCheck className="w-5 h-5 text-white" aria-hidden="true" />
                <span>{t('Partner & Citizen Network', 'साझेदार र नागरिक सञ्जाल')}</span>
              </div>
              <h3 className="font-display font-extrabold text-xl sm:text-2xl leading-snug">
                {t(
                  'Connect with Verified Partners & Shops Across 77 Districts',
                  '७७ जिल्लाका प्रमाणित साझेदार र पसलहरूसँग जोडिनुहोस्'
                )}
              </h3>
              <p className="text-[15px] text-white/90 leading-relaxed">
                {t(
                  'Browse partner profiles, send friend requests, or open your own business shop listing on NagrikSewa.',
                  'साझेदार प्रोफाइल हेर्नुहोस्, साथी अनुरोध पठाउनुहोस् वा आफ्नो व्यवसाय पसल दर्ता गर्नुहोस्।'
                )}
              </p>
              <div className="pt-1">
                <Link
                  to="/partners"
                  className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#F0F2F5] text-[#1877F2] text-[15px] font-extrabold transition-colors shadow-sm"
                >
                  <Users className="w-5 h-5" aria-hidden="true" />
                  <span>{t('Open Partners Page', 'साझेदार पृष्ठ खोल्नुहोस्')}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* SECTION D. FRIEND REQUESTS & FOLLOW SUGGESTIONS + IN-PAGE PROFILE MODAL */}
      <div id="connections-hub">
        <HomeConnectionsSection
          externalProfileUid={externalProfileUid}
          onClearExternalProfile={() => setExternalProfileUid(null)}
          onSelectShopSlug={handleSelectShopSlug}
        />
      </div>

      {/* SECTION E. REELS & SHORT VIDEOS SECTION */}
      <div id="reels-section">
        <HomeReelsSection onOpenAuthorProfile={(uid) => setExternalProfileUid(uid)} />
      </div>

      {/* SECTIONS F & G. PRODUCTS NEAR ME & SHOPS NEAR ME (OPT-IN GPS + LIST/MAP) */}
      <HomeNearMeSection
        externalShopSlug={externalShopSlug}
        onClearExternalShop={() => setExternalShopSlug(null)}
      />

      {/* SECTION H. ALL 16 CITIZEN SERVICE CATEGORIES WITH PHOTOS & DIRECT UPLOAD/APPLY */}
      <div id="services-directory">
        <HomeServicesDirectorySection />
      </div>

      {/* SECTION J. HELP & SUPPORT, VOICE SEARCH, GUIDED MODE, HOW-TO GUIDES & FAQS */}
      <div id="help-support">
        <HomeHelpAssistBar
          guidedMode={guidedMode}
          onToggleGuidedMode={() => setGuidedMode((v) => !v)}
        />
      </div>
    </div>
  );
}
