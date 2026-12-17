import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  Home,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Phone,
  Search,
  Shield,
  Smartphone,
  Store,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { NepalFlag } from './NepalFlag';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useChromeVisibility } from '../context/ChromeVisibilityContext';
import { useAiAssistant } from '../context/AiAssistantContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { UI_COPY } from '../i18n/translations';
import { CallNowModal } from './CallNowModal';

export function Header() {
  const { pathname } = useLocation();
  const { lang, setLang, t } = useLanguage();
  const { user, profile, unreadNotifications, unreadMessages, signOut } = useAuth();
  const { siteSettings } = useData();
  const { chromeVisible, setLock } = useChromeVisibility();
  const { isVisible: aiVisible, toggleVisibility: toggleAiVisibility, openAssistant } = useAiAssistant();
  const { canInstall, isInstalled, isMobile, inIframe, installing, promptInstall } = usePWAInstall();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalsMenuOpen, setPortalsMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [callModalOpen, setCallModalOpen] = useState(false);

  const isAdminStaff =
    profile &&
    ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(profile.role);

  useEffect(() => {
    setLock('header-overlay', Boolean(mobileOpen || portalsMenuOpen || mobileSearchOpen || callModalOpen));
  }, [mobileOpen, portalsMenuOpen, mobileSearchOpen, callModalOpen, setLock]);

  useEffect(() => {
    setMobileOpen(false);
    setPortalsMenuOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setMobileSearchOpen(false);
    setPortalsMenuOpen(false);
    navigate(`/services?q=${encodeURIComponent(searchTerm.trim())}`);
    setSearchTerm('');
  };

  const centerNavTabs = [
    {
      to: '/',
      en: 'Home',
      ne: 'गृहपृष्ठ',
      icon: Home,
      active: pathname === '/',
      featured: false,
    },
    {
      to: '/services',
      en: 'Our Services',
      ne: 'हाम्रा सेवाहरू',
      icon: Layers,
      active:
        pathname.startsWith('/services') ||
        pathname.startsWith('/government-services') ||
        pathname.startsWith('/request-service'),
      featured: true,
    },
    {
      to: '/business-near-me',
      en: 'Business Near Me',
      ne: 'नजिकैको व्यवसाय',
      icon: Store,
      active: pathname.startsWith('/business-near-me'),
      featured: false,
    },
    {
      to: '/partners',
      en: 'Our Partner',
      ne: 'हाम्रो साझेदार',
      icon: Users,
      active: pathname.startsWith('/partners') || pathname.startsWith('/mentors'),
      featured: false,
    },
  ];

  const bookingMenuLinks = [
    { to: '/services', en: 'All Citizen Services & Document Vault', ne: 'सबै नागरिक सेवा र कागजात भण्डार' },
    { to: '/bookings', en: 'Local Services Marketplace (Call Now)', ne: 'स्थानीय सेवा बजार (सीधा फोन)' },
    { to: '/service-booking/register', en: 'Register Your Service (Provider)', ne: 'आफ्नो सेवा दर्ता गर्नुहोस्' },
    { to: '/services?group=identity', en: 'Citizenship, NID & Passport', ne: 'नागरिकता, परिचयपत्र र राहदानी' },
    { to: '/services?group=transport_land', en: 'Driving License, Bluebook & Land', ne: 'लाइसेन्स, ब्लुबुक र मालपोत' },
    { to: '/request-service', en: 'Apply Now / Request Assistance →', ne: 'सिधै आवेदन दिनुहोस् →' },
  ];

  const serviceMenuLinks = [
    { to: '/government-services', en: 'Government Services', ne: 'सरकारी सेवाहरू' },
    { to: '/private-services', en: 'Non-Government Services', ne: 'गैर-सरकारी सेवाहरू' },
    { to: '/business-tax', en: 'Business & Tax', ne: 'व्यवसाय र कर' },
    { to: '/land-property', en: 'Land & Property', ne: 'भूमि तथा सम्पत्ति' },
    { to: '/transport', en: 'Transport & Licence', ne: 'यातायात तथा लाइसेन्स' },
    { to: '/foreign-employment', en: 'Foreign Employment & NOC', ne: 'वैदेशिक रोजगार र एनओसी' },
    { to: '/agriculture', en: 'Agriculture & Livestock', ne: 'कृषि तथा पशुपालन' },
    { to: '/health', en: 'Health & Social Services', ne: 'स्वास्थ्य तथा सामाजिक सेवा' },
    { to: '/legal-services', en: 'Legal & Affidavits', ne: 'कानुनी तथा निवेदन सेवा' },
    { to: '/document-services', en: 'Document Assistance Centre', ne: 'कागजात सहायता केन्द्र' },
  ];

  const directoryAndPortalLinks = [
    { to: '/news', en: 'News & Official Notices', ne: 'समाचार तथा सूचना' },
    { to: '/office-directory', en: 'Office Directory', ne: 'कार्यालय निर्देशिका' },
    { to: '/provinces', en: '7 Provinces Directory', ne: '७ प्रदेश निर्देशिका' },
    { to: '/districts', en: '77 Districts Directory', ne: '७७ जिल्ला निर्देशिका' },
    { to: '/municipalities', en: 'Municipalities & Wards', ne: 'नगरपालिका तथा वडा' },
    { to: '/tools', en: 'Date & File Converter Tools', ne: 'मिति र फाइल कन्भर्टर उपकरण' },
    { to: '/reports', en: 'Reports & Complaints', ne: 'गुनासो तथा रिपोर्टिङ' },
    { to: '/track-request', en: 'Track Request / Report', ne: 'अनुरोध ट्र्याक गर्नुहोस्' },
    { to: '/mobile-app', en: 'Mobile App & Play Store', ne: 'मोबाइल एप / प्ले स्टोर' },
    { to: '/request-service', en: 'Request Assistance', ne: 'सहायता अनुरोध' },
    { to: '/about', en: 'About Us', ne: 'हाम्रो बारेमा' },
    { to: '/contact', en: 'Contact Us', ne: 'सम्पर्क गर्नुहोस्' },
  ];

  return (
    <>
    <header
      className={`fixed top-0 left-0 right-0 z-40 bg-gradient-to-r from-[#0A2E7A] via-[#1565D8] to-[#0E83E8] text-white border-b-2 border-[#FFD000]/90 shadow-[0_4px_20px_rgba(10,46,122,0.28)] transition-transform duration-300 ease-out ${
        chromeVisible ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left Zone: Brand Lockup + Compact Search */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-[#FFD000]"
          >
            <div className="rounded-xl p-0.5 bg-white/95 shadow-sm">
              <Logo
                className="w-9 h-9 shrink-0"
                bgColor={siteSettings.logoBgColor}
                accentColor={siteSettings.logoAccentColor}
                highlightColor={siteSettings.logoHighlightColor}
              />
            </div>
            <div className="leading-none">
              <span className="font-editorial font-extrabold text-[17px] sm:text-xl tracking-wide text-white block drop-shadow-xs">
                {lang === 'ne' ? siteSettings.brandNameNe : siteSettings.brandNameEn}
              </span>
              <span className="hidden sm:block text-[10.5px] font-bold text-[#DBEAFE] tracking-wide mt-0.5">
                {lang === 'ne' ? 'One Nepal · Every Service' : 'नागरिक सेवा · nagriksewa.com'}
              </span>
            </div>
          </Link>

          {/* Desktop Search Pill */}
          <form onSubmit={handleQuickSearch} className="hidden md:flex items-center relative">
            <Search
              className="w-4 h-4 text-[#0B3B8C] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('Search services, offices...', 'सेवा, कार्यालय खोज्नुहोस्...')}
              className="w-44 xl:w-56 bg-white/95 hover:bg-white focus:bg-white border-2 border-white/60 focus:border-[#FFD000] rounded-full pl-9 pr-4 py-2 text-[13.5px] font-semibold text-[#0B224B] placeholder:text-[#4B6484] focus:outline-none shadow-xs transition-colors"
            />
          </form>
        </div>

        {/* Center Zone: Clean Single-Line Highlighted Navigation */}
        <nav
          className="hidden lg:flex items-stretch h-16 gap-1 xl:gap-1.5"
          aria-label={t('Primary navigation', 'मुख्य नेभिगेसन')}
        >
          {centerNavTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                title={t(tab.en, tab.ne)}
                className={`relative flex items-center gap-1.5 px-3.5 xl:px-4 my-2 rounded-xl text-[13.5px] transition-all whitespace-nowrap shrink-0 ${
                  tab.active
                    ? 'bg-[#FFD000] text-[#0B224B] font-black shadow-md border border-white/70'
                    : tab.featured
                      ? 'bg-[#15B82E] hover:bg-[#119E26] text-white font-extrabold border border-white/45 shadow-sm'
                      : 'text-white/95 hover:bg-white/20 hover:text-white font-bold'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    tab.active ? 'text-[#0B224B]' : 'text-white'
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden xl:inline">{t(tab.en, tab.ne)}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Zone: Search Toggle, Portals Menu, Inbox, Account & 3-Line Menu (Language inside 3-line) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label={t('Search', 'खोज्नुहोस्')}
            className="md:hidden w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 border border-white/40 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <Search className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>

          {/* All Portals & Language 3-Line Menu (Desktop) */}
          <button
            type="button"
            onClick={() => setPortalsMenuOpen((v) => !v)}
            aria-expanded={portalsMenuOpen}
            aria-label={t('All Portals Menu', 'सबै पोर्टल मेनु')}
            title={t('All Portals, EN/नेपाली, Bills & App', 'सबै पोर्टल, भाषा, बिल र एप')}
            className={`hidden lg:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border text-[13px] font-bold transition-colors shrink-0 ${
              portalsMenuOpen
                ? 'bg-[#FFD000] text-[#0B224B] border-white shadow-sm'
                : 'bg-white/20 hover:bg-white/30 text-white border-white/40'
            }`}
          >
            <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">{t('Menu', 'मेनु')}</span>
          </button>

          {/* Inbox Messenger Button (always visible) */}
          <Link
            to="/messages"
            aria-label={t('Messages Inbox', 'सन्देश इनबक्स')}
            title={t('Messages Inbox', 'सन्देश इनबक्स')}
            className={`relative inline-flex items-center gap-1.5 h-10 px-3 rounded-full text-[13px] font-extrabold transition-colors whitespace-nowrap shrink-0 border ${
              pathname.startsWith('/messages')
                ? 'bg-[#FFD000] text-[#0B224B] border-white shadow-sm'
                : 'bg-white hover:bg-[#EFF6FF] text-[#0B4EC4] border-white shadow-sm'
            }`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">{t('Inbox', 'इनबक्स')}</span>
            {unreadMessages > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[11px] font-extrabold font-mono-tabular">
                {unreadMessages}
              </span>
            )}
          </Link>

          {/* Account Controls */}
          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 h-10 px-3 sm:px-3.5 rounded-full bg-[#15B82E] hover:bg-[#119E26] text-white text-[13px] sm:text-[13.5px] font-extrabold border border-white/50 shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-4 h-4 text-[#FFD000] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t('Account', 'खाता')}</span>
                {unreadNotifications > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#FFD000] text-[#0B224B] text-[11px] font-black font-mono-tabular">
                    {unreadNotifications}
                  </span>
                )}
              </Link>

              {isAdminStaff && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-[13px] font-bold border border-white/40 transition-colors whitespace-nowrap shrink-0"
                >
                  <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">{t(UI_COPY.adminPanel.en, UI_COPY.adminPanel.ne)}</span>
                  <span className="xl:hidden">{t('Admin', 'एडमिन')}</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => signOut()}
                title={t(UI_COPY.signOut.en, UI_COPY.signOut.ne)}
                aria-label={t(UI_COPY.signOut.en, UI_COPY.signOut.ne)}
                className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-white/15 hover:bg-[#DC2626] text-white border border-white/40 text-[13px] font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden 2xl:inline">{t(UI_COPY.signOut.en, UI_COPY.signOut.ne)}</span>
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#FFD000] hover:bg-[#FFC400] text-[#0B224B] text-[13.5px] font-black border border-white/60 shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('Sign In', 'लगइन')}</span>
              </Link>
              <Link
                to="/register"
                className="hidden xl:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-[#15B82E] hover:bg-[#119E26] border border-white/45 text-white text-[13.5px] font-extrabold transition-colors whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('Register', 'दर्ता')}</span>
              </Link>
            </div>
          )}

          {/* 3-Line Menu Drawer Trigger (Houses EN / नेपाली Language Option & All Quick Links) */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`lg:hidden w-10 h-10 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
              mobileOpen
                ? 'bg-[#FFD000] text-[#0B224B] border-white'
                : 'bg-white/20 hover:bg-white/30 border-white/45 text-white'
            }`}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* All Portals & Menu Mega Popover */}
      {portalsMenuOpen && (
        <div className="hidden sm:block absolute left-0 right-0 top-full bg-[#EFF6FF] border-b-2 border-[#1877F2] shadow-2xl z-50 max-h-[82vh] overflow-y-auto">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#D3E5FA] rounded-2xl p-4 shadow-xs">
              <div className="flex flex-wrap items-center gap-3">
                {/* Language Switcher Inside Desktop Menu */}
                <div
                  className="inline-flex items-center rounded-xl bg-[#EEF4FF] p-1 border border-[#C6DDF9]"
                  role="group"
                  aria-label="Language selector"
                >
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-3 py-1.5 rounded-lg text-[13px] font-extrabold transition-colors whitespace-nowrap ${
                      lang === 'en'
                        ? 'bg-[#1877F2] text-white shadow-xs'
                        : 'text-[#0B224B] hover:bg-white'
                    }`}
                  >
                    English (EN)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('ne')}
                    className={`px-3 py-1.5 rounded-lg text-[13px] font-extrabold transition-colors whitespace-nowrap ${
                      lang === 'ne'
                        ? 'bg-[#1877F2] text-white shadow-xs'
                        : 'text-[#0B224B] hover:bg-white'
                    }`}
                  >
                    नेपाली (NE)
                  </button>
                </div>

                <a
                  href={`tel:${siteSettings.phone.replace(/[^\d+]/g, '')}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F0F6FF] border border-[#C6DDF9] text-[#0B224B] text-[14px] font-bold hover:border-[#1877F2]"
                >
                  <Phone className="w-4 h-4 text-[#15B82E]" aria-hidden="true" />
                  <span className="tabular-nums">{siteSettings.phone}</span>
                  <NepalFlag className="w-4 h-4" />
                </a>
                {isInstalled ? (
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ECFDF5] border border-[#16A34A]/40 text-[#15803D] text-[14px] font-extrabold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}</span>
                  </span>
                ) : inIframe && !canInstall ? (
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '/'}
                    target="_top"
                    rel="noopener noreferrer"
                    onClick={() => setPortalsMenuOpen(false)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#15B82E] to-[#0A9922] hover:from-[#129E26] hover:to-[#08801C] text-white text-[14px] font-bold transition-colors"
                  >
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isMobile
                        ? t('Install Mobile App', 'मोबाइल एप इन्स्टल')
                        : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')}
                    </span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={installing}
                    onClick={async () => {
                      setPortalsMenuOpen(false);
                      await promptInstall();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#15B82E] to-[#0A9922] hover:from-[#129E26] hover:to-[#08801C] text-white text-[14px] font-bold transition-colors disabled:opacity-70"
                  >
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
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
                  to="/request-service"
                  onClick={() => setPortalsMenuOpen(false)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFD000] hover:bg-[#FFC400] text-[#0B224B] text-[14px] font-black transition-colors"
                >
                  <span>{t(UI_COPY.requestAssistance.en, UI_COPY.requestAssistance.ne)}</span>
                </Link>
                <button
                  type="button"
                  onClick={toggleAiVisibility}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13.5px] font-extrabold border transition-colors ${
                    aiVisible
                      ? 'bg-[#0B224B] text-[#FFD000] border-[#0B224B]'
                      : 'bg-white text-[#0B224B] border-[#C6DDF9] hover:border-[#0B224B]'
                  }`}
                >
                  {aiVisible ? <Eye className="w-4 h-4" aria-hidden="true" /> : <EyeOff className="w-4 h-4" aria-hidden="true" />}
                  <span>
                    {aiVisible
                      ? t('AI Assistant: Shown (Hide)', 'AI सहायक: चालु (लुकाउनुहोस्)')
                      : t('AI Assistant: Hidden (Show)', 'AI सहायक: लुकेको (देखाउनुहोस्)')}
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPortalsMenuOpen(false)}
                className="w-9 h-9 rounded-full bg-[#EFF6FF] hover:bg-[#1877F2] hover:text-white border border-[#C6DDF9] text-[#0B224B] flex items-center justify-center transition-colors"
                aria-label="Close portals menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E7E3DA] rounded-2xl p-4 shadow-xs">
                <h3 className="font-editorial font-bold text-[16px] text-[#10243A] mb-2.5 pb-2 border-b border-[#E7E3DA]">
                  {t('Our Services & Local Desk', 'हाम्रा सेवा तथा स्थानीय डेस्क')}
                </h3>
                <div className="space-y-1">
                  {bookingMenuLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setPortalsMenuOpen(false)}
                      className="block px-3 py-2 rounded-lg hover:bg-[#F8F6F0] text-[14px] font-medium text-[#10243A] hover:text-[#173B5E]"
                    >
                      {t(item.en, item.ne)}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E7E3DA] rounded-2xl p-4 shadow-xs">
                <h3 className="font-editorial font-bold text-[16px] text-[#10243A] mb-2.5 pb-2 border-b border-[#E7E3DA]">
                  {t('Citizen Service Sectors', 'नागरिक सेवा क्षेत्रहरू')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {serviceMenuLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setPortalsMenuOpen(false)}
                      className="block px-3 py-2 rounded-lg hover:bg-[#F8F6F0] text-[13px] font-medium text-[#10243A] hover:text-[#167B62]"
                    >
                      {t(item.en, item.ne)}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E7E3DA] rounded-2xl p-4 shadow-xs">
                <h3 className="font-editorial font-bold text-[16px] text-[#10243A] mb-2.5 pb-2 border-b border-[#E7E3DA]">
                  {t('Directories, Tools & Notices', 'निर्देशिका, उपकरण र सूचना')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {directoryAndPortalLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setPortalsMenuOpen(false)}
                      className="block px-3 py-2 rounded-lg hover:bg-[#F8F6F0] text-[13px] font-medium text-[#10243A] hover:text-[#173B5E]"
                    >
                      {t(item.en, item.ne)}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Search Bar Overlay */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-[#E7E3DA] bg-[#F8F6F0]">
          <form onSubmit={handleQuickSearch} className="max-w-4xl mx-auto px-3 py-3 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#526273] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t(UI_COPY.searchPlaceholder.en, UI_COPY.searchPlaceholder.ne)}
              className="flex-1 bg-white border border-[#E7E3DA] rounded-full px-4 py-2 text-[15px] text-[#10243A] focus:outline-none focus:border-[#C9A45C]"
              autoFocus
            />
            <button
              type="submit"
              className="px-4 py-2 text-[14px] font-bold text-[#10243A] bg-[#C9A45C] hover:bg-[#D6B46E] rounded-full whitespace-nowrap"
            >
              {t('Search', 'खोज्नुहोस्')}
            </button>
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="p-2 text-[#526273] hover:text-[#10243A]"
              aria-label="Close search"
            >
              <X className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Expandable Drawer (3-line Menu) */}
      {mobileOpen && (
        <div className="lg:hidden border-t-2 border-[#FFD000] bg-gradient-to-b from-[#E7F3FF] via-[#F4F9FF] to-[#FFFFFF] max-h-[84vh] overflow-y-auto px-4 py-5 space-y-4 shadow-2xl">
          {/* English / नेपाली Language Switcher Inside 3-Line Menu */}
          <div className="bg-white border-2 border-[#C6DDF9] rounded-2xl p-2.5 shadow-sm">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Language selector">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-[14px] font-black transition-all ${
                  lang === 'en'
                    ? 'bg-gradient-to-r from-[#005CE6] to-[#1877F2] text-white shadow-md'
                    : 'bg-[#F0F6FF] text-[#0B224B] hover:bg-[#E0EEFF]'
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => setLang('ne')}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-[14px] font-black transition-all ${
                  lang === 'ne'
                    ? 'bg-gradient-to-r from-[#005CE6] to-[#1877F2] text-white shadow-md'
                    : 'bg-[#F0F6FF] text-[#0B224B] hover:bg-[#E0EEFF]'
                }`}
              >
                नेपाली (Nepali)
              </button>
            </div>
          </div>

          {user ? (
            <div className="flex flex-wrap items-stretch justify-between gap-2.5">
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex-1 min-w-[140px] min-h-[52px] inline-flex items-center justify-between gap-2 px-4 py-3 text-[15px] font-black text-white bg-gradient-to-r from-[#0B2D6B] via-[#134E9B] to-[#1D4ED8] rounded-2xl border-2 border-[#FACC15]/80 shadow-md hover:shadow-lg active:scale-[0.98] transition-all"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <LayoutDashboard className="w-5 h-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t(UI_COPY.myDashboard.en, UI_COPY.myDashboard.ne)}</span>
                </span>
              </Link>
              {isAdminStaff && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 min-w-[130px] min-h-[52px] inline-flex items-center justify-between gap-2 px-4 py-3 text-[15px] font-black text-white bg-gradient-to-r from-[#159447] to-[#0D9488] rounded-2xl border-2 border-white/40 shadow-md hover:shadow-lg active:scale-[0.98] transition-all"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Shield className="w-5 h-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                    <span className="truncate">{t(UI_COPY.adminPanel.en, UI_COPY.adminPanel.ne)}</span>
                  </span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  signOut();
                }}
                className="flex-1 min-w-[120px] min-h-[52px] inline-flex items-center justify-center gap-2 px-4 py-3 text-[15px] font-black text-white bg-gradient-to-r from-[#DC2626] to-[#E66A42] rounded-2xl shadow-md hover:shadow-lg active:scale-[0.98] transition-all"
              >
                <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t(UI_COPY.signOut.en, UI_COPY.signOut.ne)}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-stretch justify-between gap-3">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 min-h-[54px] inline-flex items-center justify-center gap-2.5 px-4 py-3 text-[16px] font-black text-white bg-gradient-to-r from-[#0B2D6B] via-[#134E9B] to-[#1D4ED8] rounded-2xl border-2 border-[#FACC15] shadow-lg active:scale-[0.98] transition-all"
              >
                <LogIn className="w-5 h-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span>{t('Sign In', 'लगइन गर्नुहोस्')}</span>
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 min-h-[54px] inline-flex items-center justify-center gap-2.5 px-4 py-3 text-[16px] font-black text-white bg-gradient-to-r from-[#159447] via-[#10B981] to-[#0D9488] rounded-2xl border-2 border-white/40 shadow-lg active:scale-[0.98] transition-all"
              >
                <UserPlus className="w-5 h-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span>{t('Register', 'दर्ता गर्नुहोस्')}</span>
              </Link>
            </div>
          )}

          {/* Colorful Modern Justified Portal Action Grid */}
          <div className="grid grid-cols-2 gap-3">
            {centerNavTabs.map((tab, idx) => {
              const Icon = tab.icon;
              const tileStyles = [
                'from-[#0B2D6B] to-[#1E40AF] text-white border-[#60A5FA]/40',
                'from-[#EA580C] via-[#F97316] to-[#D97706] text-white border-[#FACC15]/70',
                'from-[#2385D1] to-[#0284C7] text-white border-white/30',
                'from-[#7C3AED] to-[#4F46E5] text-white border-white/30',
              ];
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between gap-2.5 min-h-[60px] px-4 py-3.5 rounded-2xl border-2 bg-gradient-to-br ${
                    tileStyles[idx % tileStyles.length]
                  } text-[15px] font-black shadow-md hover:shadow-lg active:scale-[0.98] transition-all`}
                >
                  <span className="leading-snug truncate">{t(tab.en, tab.ne)}</span>
                  <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}

            <Link
              to="/messages"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between gap-2.5 min-h-[60px] px-4 py-3.5 rounded-2xl border-2 border-[#1877F2] bg-[#1877F2] hover:bg-[#166FE5] text-white text-[15px] font-black shadow-lg hover:shadow-xl active:scale-[0.98] transition-all text-left"
            >
              <span className="leading-snug truncate">
                {t('Inbox', 'इनबक्स')}
                {unreadMessages > 0 ? ` (${unreadMessages})` : ''}
              </span>
              <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-white" aria-hidden="true" />
              </span>
            </Link>

            {isInstalled ? (
              <div className="flex items-center justify-between gap-2.5 min-h-[60px] px-4 py-3.5 rounded-2xl border-2 border-[#86EFAC] bg-[#ECFDF5] text-[#15803D] text-[15px] font-black shadow-sm">
                <span className="leading-snug truncate">{t('Already Installed', 'इन्स्टल भइसकेको छ')}</span>
                <span className="w-9 h-9 rounded-xl bg-[#16A34A] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-white" aria-hidden="true" />
                </span>
              </div>
            ) : inIframe && !canInstall ? (
              <a
                href={typeof window !== 'undefined' ? window.location.href : '/'}
                target="_top"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between gap-2.5 min-h-[60px] px-4 py-3.5 rounded-2xl border-2 border-[#A7F3D0]/60 bg-gradient-to-r from-[#159447] via-[#10B981] to-[#0D9488] text-white text-[15px] font-black shadow-lg hover:shadow-xl active:scale-[0.98] transition-all text-left"
              >
                <span className="leading-snug truncate">
                  {isMobile ? t('Install Mobile App', 'मोबाइल एप इन्स्टल') : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')}
                </span>
                <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                </span>
              </a>
            ) : (
              <button
                type="button"
                disabled={installing}
                onClick={async () => {
                  setMobileOpen(false);
                  await promptInstall();
                }}
                className="flex items-center justify-between gap-2.5 min-h-[60px] px-4 py-3.5 rounded-2xl border-2 border-[#A7F3D0]/60 bg-gradient-to-r from-[#159447] via-[#10B981] to-[#0D9488] text-white text-[15px] font-black shadow-lg hover:shadow-xl active:scale-[0.98] transition-all text-left disabled:opacity-70"
              >
                <span className="leading-snug truncate">
                  {installing
                    ? t('Installing...', 'इन्स्टल हुँदैछ...')
                    : isMobile
                      ? t('Install Mobile App', 'मोबाइल एप इन्स्टल')
                      : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')}
                </span>
                <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (aiVisible) {
                  toggleAiVisibility();
                } else {
                  openAssistant();
                }
              }}
              className="col-span-2 flex items-center justify-between gap-2.5 min-h-[56px] px-4 py-3 rounded-2xl border-2 border-[#0B224B]/20 bg-[#0B224B] hover:bg-[#11316B] text-white text-[14.5px] font-black shadow-lg active:scale-[0.98] transition-all text-left"
            >
              <span className="inline-flex items-center gap-2 leading-snug truncate">
                <Bot className="w-5 h-5 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {aiVisible
                    ? t('Hide AI Assistant Button', 'AI सहायक बटन लुकाउनुहोस्')
                    : t('Show & Open AI Assistant', 'AI सहायक देखाउनुहोस् र खोल्नुहोस्')}
                </span>
              </span>
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                {aiVisible ? (
                  <EyeOff className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setCallModalOpen(true);
              }}
              className="col-span-2 flex items-center justify-between gap-2.5 min-h-[58px] px-4 py-3 rounded-2xl border-2 border-[#FACC15] bg-gradient-to-r from-[#FACC15] via-[#FDE047] to-[#F59E0B] text-[#0B2D6B] text-[15px] font-black shadow-lg hover:shadow-xl active:scale-[0.98] transition-all text-left"
            >
              <span className="leading-snug truncate">{t('Call Now · Official Support', 'फोन गर्नुहोस् · आधिकारिक सहायता')}</span>
              <span className="w-9 h-9 rounded-xl bg-[#0B2D6B] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      )}
    </header>

    <CallNowModal open={callModalOpen} onClose={() => setCallModalOpen(false)} />
    </>
  );
}
