import { Link } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Handshake,
  Home,
  Layers,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Settings,
  ShieldCheck,
  Smartphone,
  Store,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { Logo } from './Logo';
import { SocialAppLinks } from './SocialAppLinks';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../context/DataContext';
import { useAiAssistant } from '../context/AiAssistantContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

const FOOTER_HIMALAYA_BG = '/src/assets/images/footer_himalaya_pagoda_bg_1797348407444.jpg';

export function Footer() {
  const { t } = useLanguage();
  const { siteSettings } = useData();
  const { isVisible: aiVisible, toggleVisibility: toggleAiVisibility, openAssistant } = useAiAssistant();
  const { isInstalled, isMobile, canInstall, inIframe, installing, promptInstall } = usePWAInstall();

  const cleanPhone = (siteSettings.phone || '+977-01-5970000').replace(/[^\d+]/g, '');

  const directoryLinks = [
    { to: '/services', en: 'Our Citizen Services', ne: 'हाम्रा नागरिक सेवाहरू', highlight: false },
    { to: '/bookings', en: 'Local Services & Providers', ne: 'स्थानीय सेवा र प्रदायक', highlight: false },
    { to: '/service-booking/register', en: 'Register Your Service', ne: 'आफ्नो सेवा दर्ता गर्नुहोस्', highlight: false },
    { to: '/business-near-me', en: 'Business Near Me Directory', ne: 'नजिकैको व्यवसाय निर्देशिका', highlight: true },
    { to: '/business-near-me/register', en: 'Register Business & Products', ne: 'व्यवसाय र सामान दर्ता', highlight: false },
    { to: '/office-directory', en: 'Office Directory', ne: 'कार्यालय निर्देशिका', highlight: false },
  ];

  const citizenToolsLinks = [
    { to: '/partners', en: 'Our Partner & Q&A', ne: 'हाम्रो साझेदार र प्रश्नोत्तर' },
    { to: '/provinces', en: '7 Provinces & 77 Districts', ne: '७ प्रदेश र ७७ जिल्ला' },
    { to: '/request-service', en: 'Request Assistance', ne: 'सेवा सहायता अनुरोध' },
    { to: '/track-request', en: 'Track Reference No.', ne: 'सन्दर्भ नम्बर ट्र्याक' },
    { to: '/reports', en: 'Public Reporting Portal', ne: 'सार्वजनिक रिपोर्टिङ' },
    { to: '/news', en: 'News & Notices', ne: 'समाचार तथा सूचना' },
  ];

  return (
    <footer className="relative mt-14 overflow-hidden bg-[#05153B] text-white border-t-2 border-[#FACC15]/75">
      {/* Himalayan Peaks & Pagoda Temple Backdrop */}
      <img
        src={FOOTER_HIMALAYA_BG}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#041130]/92 via-[#071D4E]/78 to-[#061842]/88"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-5 space-y-5">
        {/* 1. Independent Platform Notice Glass Card */}
        <div className="bg-[#082254]/80 backdrop-blur-md border border-[#FACC15]/70 rounded-2xl p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/50 flex items-center justify-center shrink-0 mt-0.5">
            <Megaphone className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
          </div>
          <div className="text-xs sm:text-sm text-white/95 leading-relaxed">
            <strong className="font-extrabold text-[#FACC15]">
              {t('Independent Platform Notice: ', 'स्वतन्त्र प्लेटफर्म सूचना: ')}
            </strong>
            <span className="text-blue-50/95">
              {t(siteSettings.disclaimerBannerEn, siteSettings.disclaimerBannerNe)}
            </span>
          </div>
        </div>

        {/* 2. Brand Showcase Card (Logo, Tagline, Contact & Follow Icons) */}
        <div className="bg-[#082254]/72 backdrop-blur-md border border-[#60A5FA]/40 rounded-3xl p-5 sm:p-7 shadow-[0_12px_32px_rgba(3,12,34,0.45)] space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 space-y-3.5">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-white p-1.5 shadow-[0_6px_18px_rgba(255,255,255,0.2)] border-2 border-[#FACC15]/80 shrink-0 flex items-center justify-center">
                  <Logo
                    className="w-full h-full"
                    bgColor={siteSettings.logoBgColor}
                    accentColor={siteSettings.logoAccentColor}
                    highlightColor={siteSettings.logoHighlightColor}
                  />
                </div>
                <div>
                  <div className="font-editorial font-bold text-2xl sm:text-3xl text-white leading-tight">
                    {t(siteSettings.brandNameEn, siteSettings.brandNameNe)}
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-[#FACC15] tracking-wide">
                    {siteSettings.domainName}
                  </div>
                </div>
              </div>

              <div className="h-0.5 w-28 bg-gradient-to-r from-[#FACC15] to-transparent rounded-full" aria-hidden="true" />

              <p className="text-sm sm:text-[15px] text-blue-50/90 leading-relaxed max-w-2xl">
                {t(siteSettings.taglineEn, siteSettings.taglineNe)}{' '}
                {t(siteSettings.footerDescriptionEn, siteSettings.footerDescriptionNe)}
              </p>
            </div>

            <div className="lg:col-span-5 space-y-3">
              {/* Location & Email Info Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 min-w-0">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#05163B]/70 border border-white/15 text-xs sm:text-sm text-blue-50 min-w-0 max-w-full">
                  <MapPin className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t(siteSettings.officeAddressEn, siteSettings.officeAddressNe)}</span>
                </div>
                <a
                  href={`mailto:${siteSettings.email}`}
                  className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#05163B]/70 border border-white/15 hover:border-[#FACC15]/60 text-xs sm:text-sm text-blue-50 transition-colors min-w-0 max-w-full"
                >
                  <Mail className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                  <span className="truncate">{siteSettings.email}</span>
                </a>
              </div>

              {/* Large Glossy Golden Phone CTA */}
              <a
                href={`tel:${cleanPhone}`}
                className="w-full min-h-[54px] inline-flex items-center justify-between gap-3 px-5 py-3 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-[#081C42] font-display font-black text-base sm:text-lg shadow-[0_8px_24px_rgba(250,204,21,0.35)] border border-white/70 transition-all"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="font-mono-tabular">{siteSettings.phone}</span>
                </span>
                <span className="w-8 h-8 rounded-full bg-[#081C42] text-[#FACC15] flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </a>
            </div>
          </div>

          {/* FOLLOW & CONNECT WITH US */}
          <div className="pt-2 space-y-3 text-center">
            <div className="flex items-center justify-center gap-3">
              <span className="h-px flex-1 max-w-[140px] bg-gradient-to-r from-transparent to-[#FACC15]/75" aria-hidden="true" />
              <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-[#FACC15]">
                {t('FOLLOW & CONNECT WITH US', 'आधिकारिक च्यानल र एप')}
              </span>
              <span className="h-px flex-1 max-w-[140px] bg-gradient-to-l from-transparent to-[#FACC15]/75" aria-hidden="true" />
            </div>
            <div className="flex justify-center">
              <SocialAppLinks variant="footer" />
            </div>
          </div>
        </div>

        {/* 3. Two Glassmorphic Directory Cards Side-by-Side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left Card: Citizen & Local Directories */}
          <div className="bg-[#082254]/75 backdrop-blur-md border border-[#FACC15]/45 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-white/15">
              <span className="w-8 h-8 rounded-full bg-[#FACC15] text-[#081C42] flex items-center justify-center shrink-0">
                <Settings className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="font-editorial font-bold text-base sm:text-lg text-[#FACC15]">
                {t('Service & Local Directories', 'सेवा र स्थानीय निर्देशिकाहरू')}
              </h3>
            </div>

            <ul className="space-y-1.5">
              {directoryLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
                      item.highlight
                        ? 'bg-gradient-to-r from-[#0D7C5F]/75 to-[#0B5C4A]/65 border border-[#34D399]/50 text-[#6EE7B7] hover:brightness-110'
                        : 'text-white/90 hover:text-[#FACC15] hover:bg-white/10'
                    }`}
                  >
                    <span>{t(item.en, item.ne)}</span>
                    <ChevronRight className="w-4 h-4 opacity-80 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Card: Citizen Tools & Portals */}
          <div className="bg-[#082254]/75 backdrop-blur-md border border-[#60A5FA]/40 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-white/15">
              <span className="w-8 h-8 rounded-full bg-[#FACC15] text-[#081C42] flex items-center justify-center shrink-0">
                <Handshake className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="font-editorial font-bold text-base sm:text-lg text-[#FACC15]">
                {t('Citizen Tools & Portals', 'नागरिक उपकरण तथा पोर्टलहरू')}
              </h3>
            </div>

            <ul className="space-y-1.5">
              {citizenToolsLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-white/90 hover:text-[#FACC15] hover:bg-white/10 transition-all"
                  >
                    <span>{t(item.en, item.ne)}</span>
                    <ChevronRight className="w-4 h-4 opacity-80 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 4. Compliance & Policies Glass Card */}
        <div className="bg-[#082254]/75 backdrop-blur-md border border-[#60A5FA]/40 rounded-2xl px-4 sm:px-6 py-4 shadow-lg text-center space-y-2.5">
          <div className="inline-flex items-center justify-center gap-2">
            <span className="w-7 h-7 rounded-full bg-[#FACC15] text-[#081C42] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-editorial font-bold text-base text-[#FACC15]">
              {t('Compliance & Policies', 'गोपनीयता र नीतिहरू')}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm text-white/90">
            <Link to="/about" className="hover:text-[#FACC15] transition-colors">
              {t('About NagrikSewa', 'नागरिक सेवाको बारेमा')}
            </Link>
            <span className="text-white/35" aria-hidden="true">|</span>
            <Link to="/privacy-policy" className="hover:text-[#FACC15] transition-colors">
              {t('Privacy Policy', 'गोपनीयता नीति')}
            </Link>
            <span className="text-white/35" aria-hidden="true">|</span>
            <Link to="/terms" className="hover:text-[#FACC15] transition-colors">
              {t('Terms & Conditions', 'नियम तथा सर्तहरू')}
            </Link>
            <span className="text-white/35" aria-hidden="true">|</span>
            <Link to="/disclaimer" className="hover:text-[#FACC15] transition-colors">
              {t('Non-Government Disclaimer', 'गैर-सरकारी अस्वीकरण')}
            </Link>
            <span className="text-white/35" aria-hidden="true">|</span>
            <Link to="/refund-policy" className="hover:text-[#FACC15] transition-colors">
              {t('Refund Policy', 'रकम फिर्ता नीति')}
            </Link>
            <span className="text-white/35" aria-hidden="true">|</span>
            <Link to="/security" className="hover:text-[#FACC15] transition-colors">
              {t('Security & Data Protection', 'सुरक्षा तथा डेटा संरक्षण')}
            </Link>
          </div>
        </div>

        {/* 5. Quick Access Portals + Interactive AI Assistant Show/Hide Button */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2 flex-1 min-w-0 w-full sm:w-auto sm:min-w-[260px]">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FACC15]">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('Quick Access Portals:', 'द्रुत पोर्टल पहुँच:')}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0D2B66]/90 hover:bg-[#143D8C] border border-white/25 text-white text-xs font-bold shadow-sm transition-all"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Home', 'गृहपृष्ठ')}</span>
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#FDE047] to-[#EAB308] hover:brightness-105 text-[#081C42] text-xs font-black shadow-md transition-all"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Our Services', 'हाम्रा सेवाहरू')}</span>
              </Link>
              <Link
                to="/business-near-me"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#18C634] to-[#0C9621] hover:brightness-105 text-white text-xs font-bold shadow-md transition-all"
              >
                <Store className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Business Near Me', 'नजिकैको व्यवसाय')}</span>
              </Link>
              <Link
                to="/partners"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0D2B66]/90 hover:bg-[#143D8C] border border-white/25 text-white text-xs font-bold shadow-sm transition-all"
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Our Partner', 'हाम्रो साझेदार')}</span>
              </Link>
              {isInstalled ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#15803D] border border-[#86EFAC]/50 text-white text-xs font-bold shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}</span>
                </span>
              ) : inIframe && !canInstall ? (
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '/'}
                  target="_top"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#133A85]/90 hover:bg-[#1C4CA8] border border-[#60A5FA]/45 text-white text-xs font-bold shadow-sm transition-all"
                >
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isMobile ? t('Install Mobile App', 'मोबाइल एप इन्स्टल') : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={installing}
                  onClick={() => void promptInstall()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#133A85]/90 hover:bg-[#1C4CA8] border border-[#60A5FA]/45 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-70"
                >
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {installing
                      ? t('Installing...', 'इन्स्टल हुँदैछ...')
                      : isMobile
                        ? t('Install Mobile App', 'मोबाइल एप इन्स्टल')
                        : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')}
                  </span>
                </button>
              )}
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0D2B66]/90 hover:bg-[#143D8C] border border-white/25 text-white text-xs font-bold shadow-sm transition-all"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Account', 'मेरो खाता')}</span>
              </Link>
            </div>
          </div>

          {/* Direct AI Assistant Open + Show/Hide Toggle Pill */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openAssistant}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#081F4A]/95 hover:bg-[#0E316D] border border-[#FACC15]/80 text-white text-xs sm:text-sm font-extrabold shadow-lg transition-all"
            >
              <Bot className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
              <span>{t('AI Assistant', 'AI सहायक')}</span>
            </button>
            <button
              type="button"
              onClick={toggleAiVisibility}
              title={
                aiVisible
                  ? t('Hide floating AI Assistant button', 'तैरने AI सहायक बटन लुकाउनुहोस्')
                  : t('Show floating AI Assistant button', 'तैरने AI सहायक बटन देखाउनुहोस्')
              }
              aria-label={
                aiVisible
                  ? t('Hide AI Assistant button', 'AI सहायक बटन लुकाउनुहोस्')
                  : t('Show AI Assistant button', 'AI सहायक बटन देखाउनुहोस्')
              }
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all shadow-md ${
                aiVisible
                  ? 'bg-[#15B82E] hover:bg-[#119E26] border-white/60 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/35 text-white/80'
              }`}
            >
              {aiVisible ? (
                <Eye className="w-4 h-4" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* 6. Bottom Copyright Bar */}
        <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-100/80 text-center">
          <span className="font-semibold text-white/95">
            © {new Date().getFullYear()} {siteSettings.domainName} — {t('All rights reserved.', 'सर्वाधिकार सुरक्षित।')}
          </span>
          <span>
            {t(
              'Independent citizen assistance platform · Not affiliated with the Government of Nepal.',
              'स्वतन्त्र नागरिक सहायता प्लेटफर्म · नेपाल सरकारसँग आबद्ध नभएको।'
            )}
          </span>
        </div>
      </div>
    </footer>
  );
}
