import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ChevronDown,
  Globe,
  GraduationCap,
  HeartPulse,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Phone,
  Search,
  Shield,
  ShoppingBag,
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
import { useCart } from '../context/CartContext';
import { UI_COPY } from '../i18n/translations';

export function Header() {
  const { lang, setLang, t } = useLanguage();
  const { user, profile, unreadNotifications, signOut } = useAuth();
  const { siteSettings } = useData();
  const { totalCount } = useCart();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'services' | 'bookings' | 'directory' | 'portals' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isAdminStaff =
    profile &&
    ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(profile.role);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    navigate(`/services?q=${encodeURIComponent(searchTerm.trim())}`);
    setSearchTerm('');
  };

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

  const bookingMenuLinks = [
    { to: '/flights', en: 'Flight Tickets (Domestic & Intl)', ne: 'राष्ट्रिय र अन्तर्राष्ट्रिय उडान टिकट' },
    { to: '/transport-booking', en: 'Bus / EV Gadi & Whole Gadi Charter', ne: 'बस / EV टिकट र पूरा गाडी रिजर्भ' },
    { to: '/digital-marketing', en: 'Digital Marketing & Ads Booking', ne: 'डिजिटल मार्केटिङ तथा विज्ञापन बुकिङ' },
    { to: '/education-abroad', en: 'Study Abroad Consultant (Any Country)', ne: 'विदेश अध्ययन परामर्श (कुनै पनि देश)' },
    { to: '/gov-billing', en: 'All Gov Office Billing (eSewa)', ne: 'सबै सरकारी कार्यालय बिल (eSewa)' },
    { to: '/book-services', en: 'All Bookings & eSewa Portal →', ne: 'सबै बुकिङ र eSewa पोर्टल →' },
  ];

  const directoryMenuLinks = [
    { to: '/office-directory', en: 'Office Directory', ne: 'कार्यालय निर्देशिका' },
    { to: '/provinces', en: '7 Provinces Directory', ne: '७ प्रदेश निर्देशिका' },
    { to: '/districts', en: '77 Districts Directory', ne: '७७ जिल्ला निर्देशिका' },
    { to: '/municipalities', en: 'Municipalities & Wards', ne: 'नगरपालिका तथा वडा' },
    { to: '/private-services', en: 'Banks, Hospitals & NGOs', ne: 'बैंक, अस्पताल र संस्थाहरू' },
  ];

  const portalMenuLinks = [
    { to: '/business-near-me', en: 'Business Near Me', ne: 'नजिकैको व्यवसाय' },
    { to: '/partners', en: 'Our Partner', ne: 'हाम्रो साझेदार' },
    { to: '/vacancies', en: 'Job Vacancy Portal', ne: 'रोजगारी विज्ञापन पोर्टल' },
    { to: '/education', en: 'Education Portal', ne: 'शिक्षा पोर्टल' },
    { to: '/employment', en: 'Employment Portal', ne: 'रोजगारी पोर्टल' },
    { to: '/news', en: 'News & Notices', ne: 'समाचार तथा सूचना' },
    { to: '/reports', en: 'Reports & Complaints', ne: 'गुनासो तथा रिपोर्टिङ' },
    { to: '/tools', en: 'Date & File Converter Tools', ne: 'मिति र फाइल कन्भर्टर उपकरण' },
    { to: '/track-request', en: 'Track Request / Report', ne: 'अनुरोध ट्र्याक गर्नुहोस्' },
    { to: '/about', en: 'About Us', ne: 'हाम्रो बारेमा' },
    { to: '/contact', en: 'Contact Us', ne: 'सम्पर्क गर्नुहोस्' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {/* Top Utility & Quick-Portal Bar (Single Clean Line) */}
      <div
        className="text-white/90 text-xs border-b border-white/10"
        style={{ backgroundColor: siteSettings.headerTopBarBgColor }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-nowrap items-center justify-start lg:justify-end gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div
            className="inline-flex items-center rounded border border-white/25 overflow-hidden bg-white/5 shrink-0"
            role="group"
            aria-label="Language selector"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-0.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-[#102A43]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('ne')}
              className={`px-2 py-0.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                lang === 'ne'
                  ? 'bg-white text-[#102A43]'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              नेपाली
            </button>
          </div>

          <a
            href={`tel:${siteSettings.phone.replace(/[^\d+]/g, '')}`}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 whitespace-nowrap text-white transition-colors shrink-0"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: '#68D391' }} aria-hidden="true" />
            <span className="tabular-nums font-semibold">
              {siteSettings.phone}
              <span className="hidden 2xl:inline text-white/75 font-normal"> ({siteSettings.phoneLabelEn})</span>
            </span>
            <NepalFlag className="w-4 h-4 shrink-0 ml-0.5" />
          </a>

          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#159447] hover:bg-[#19ad53] text-white font-semibold text-xs shadow-sm border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('Shop Now', 'अहिले किन्नुहोस्')}</span>
            {totalCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-white text-[#102A43] text-[10px] font-bold font-mono-tabular">
                {totalCount}
              </span>
            )}
          </Link>

          <Link
            to="/business-near-me"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EA580C] hover:bg-[#c2410c] text-white font-semibold text-xs shadow-sm border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            <Store className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('Business Near Me', 'नजिकैको व्यवसाय')}</span>
          </Link>

          <Link
            to="/vacancies"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs shadow-sm border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('Job Vacancy', 'रोजगारी विज्ञापन')}</span>
          </Link>

          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-xs shadow-sm border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('All Services', 'सबै सेवाहरू')}</span>
          </Link>

          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold text-xs shadow-sm border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('Education Course', 'शिक्षा कोर्स')}</span>
          </Link>

          <Link
            to="/wecare4love"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D93829] hover:bg-[#b92c20] text-white font-semibold text-xs shadow-sm border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            <HeartPulse className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Wecare4love</span>
          </Link>

          <Link
            to="/partners"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F766E] hover:bg-[#0D625B] text-white font-semibold text-xs shadow-sm border border-white/15 transition-colors whitespace-nowrap shrink-0"
          >
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('Our Partner', 'हाम्रो साझेदार')}</span>
          </Link>
        </div>
      </div>

      {/* Main 3-Zone Navigation Bar */}
      <div
        className="border-b border-slate-200 relative"
        style={{ backgroundColor: siteSettings.headerBgColor, color: siteSettings.headerTextColor }}
        onMouseLeave={() => setOpenMenu(null)}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 xl:gap-5">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2385D1] rounded"
          >
            <Logo
              className="w-9 h-9 shrink-0"
              bgColor={siteSettings.logoBgColor}
              accentColor={siteSettings.logoAccentColor}
              highlightColor={siteSettings.logoHighlightColor}
            />
            <span
              className="font-display font-bold text-base xl:text-lg tracking-tight"
              style={{ color: siteSettings.headerTextColor }}
            >
              {lang === 'ne' ? siteSettings.brandNameNe : siteSettings.brandNameEn}
            </span>
          </Link>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            className="hidden lg:flex items-center gap-1 xl:gap-3 text-xs xl:text-sm font-semibold"
            style={{ color: siteSettings.headerTextColor }}
            aria-label="Main navigation"
          >
            <Link
              to="/"
              className="px-2 py-1.5 rounded-md hover:bg-slate-100 hover:text-[#159447] transition-colors whitespace-nowrap shrink-0"
            >
              {t('Home', 'गृहपृष्ठ')}
            </Link>

            <button
              type="button"
              onMouseEnter={() => setOpenMenu('bookings')}
              onClick={() => setOpenMenu(openMenu === 'bookings' ? null : 'bookings')}
              className="inline-flex items-center gap-1 px-2 xl:px-2.5 py-1.5 rounded-md bg-[#ECFDF5] text-[#159447] hover:bg-[#D1FAE5] transition-colors whitespace-nowrap shrink-0"
            >
              <span className="xl:hidden">{t('Bookings', 'बुकिङ')}</span>
              <span className="hidden xl:inline">{t('Bookings & eSewa', 'बुकिङ र eSewa')}</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onMouseEnter={() => setOpenMenu('services')}
              onClick={() => setOpenMenu(openMenu === 'services' ? null : 'services')}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-slate-100 hover:text-[#159447] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('Services', 'सेवाहरू')}</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onMouseEnter={() => setOpenMenu('directory')}
              onClick={() => setOpenMenu(openMenu === 'directory' ? null : 'directory')}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-slate-100 hover:text-[#159447] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('Directory', 'निर्देशिका')}</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onMouseEnter={() => setOpenMenu('portals')}
              onClick={() => setOpenMenu(openMenu === 'portals' ? null : 'portals')}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-slate-100 hover:text-[#159447] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('Portals', 'पोर्टल')}</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <Link
              to="/tools"
              className="hidden xl:inline-flex items-center px-2 py-1.5 rounded-md hover:bg-slate-100 hover:text-[#159447] transition-colors whitespace-nowrap shrink-0"
            >
              {t('Date & File Tools', 'कन्भर्टर')}
            </Link>
          </nav>

          {/* Zone 3: Highlighted Account Controls (Sign In / Dashboard / Sign Out), Search & Primary CTA */}
          <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t('Search Services', 'सेवा खोज्नुहोस्')}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#102A43] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
              <span className="hidden 2xl:inline">{t('Search', 'खोज')}</span>
            </button>

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-lg bg-[#2385D1] hover:bg-[#1B6FB1] text-white text-xs xl:text-sm font-bold shadow-sm ring-2 ring-[#2385D1]/20 transition-all whitespace-nowrap shrink-0"
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="xl:hidden">{t('Dashboard', 'ड्यासबोर्ड')}</span>
                  <span className="hidden xl:inline">{t(UI_COPY.myDashboard.en, UI_COPY.myDashboard.ne)}</span>
                  {unreadNotifications > 0 && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-400 text-[#102A43] text-[10px] font-extrabold font-mono-tabular">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                {isAdminStaff && (
                  <Link
                    to="/admin"
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-[#68D391] text-xs xl:text-sm font-bold shadow-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden 2xl:inline">{t(UI_COPY.adminPanel.en, UI_COPY.adminPanel.ne)}</span>
                    <span className="2xl:hidden">{t('Admin', 'एडमिन')}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-300 text-xs xl:text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{t(UI_COPY.signOut.en, UI_COPY.signOut.ne)}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#102A43] text-xs xl:text-sm font-extrabold shadow-sm border border-amber-500/40 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('Sign In', 'लगइन')}</span>
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#102A43]/25 bg-[#F5F8FC] hover:bg-slate-200/70 text-[#102A43] text-xs xl:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4 shrink-0 text-[#2385D1]" aria-hidden="true" />
                  <span>{t('Register', 'दर्ता')}</span>
                </Link>
              </div>
            )}

            <Link
              to="/request-service"
              className="hidden md:inline-flex items-center px-3 xl:px-3.5 py-2 text-xs xl:text-sm font-semibold text-white rounded-lg shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
              style={{ backgroundColor: siteSettings.primaryColor }}
            >
              <span className="xl:hidden">{t('Get Help', 'सहायता')}</span>
              <span className="hidden xl:inline">{t(UI_COPY.requestAssistance.en, UI_COPY.requestAssistance.ne)}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#102A43]"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Dropdown */}
        {openMenu && (
          <div className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-slate-200 shadow-lg z-50">
            <div className="max-w-7xl mx-auto px-6 py-6">
              {openMenu === 'bookings' && (
                <div className="grid grid-cols-3 gap-4">
                  {bookingMenuLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpenMenu(null)}
                      className="p-3 rounded-lg bg-[#F5F8FC] hover:bg-[#102A43] hover:text-white text-sm font-semibold text-[#102A43] transition-colors"
                    >
                      {t(item.en, item.ne)}
                    </Link>
                  ))}
                </div>
              )}

              {openMenu === 'services' && (
                <div className="grid grid-cols-3 gap-4">
                  {serviceMenuLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpenMenu(null)}
                      className="p-2.5 rounded-lg hover:bg-[#F5F8FC] text-sm font-medium text-[#102A43] hover:text-[#159447] transition-colors"
                    >
                      {t(item.en, item.ne)}
                    </Link>
                  ))}
                  <Link
                    to="/services"
                    onClick={() => setOpenMenu(null)}
                    className="p-2.5 rounded-lg bg-[#F5F8FC] text-sm font-semibold text-[#2385D1] hover:underline"
                  >
                    {t('View Complete Service Catalogue →', 'सम्पूर्ण सेवा सूची हेर्नुहोस् →')}
                  </Link>
                </div>
              )}

              {openMenu === 'directory' && (
                <div className="grid grid-cols-3 gap-4">
                  {directoryMenuLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpenMenu(null)}
                      className="p-2.5 rounded-lg hover:bg-[#F5F8FC] text-sm font-medium text-[#102A43] hover:text-[#159447] transition-colors"
                    >
                      {t(item.en, item.ne)}
                    </Link>
                  ))}
                </div>
              )}

              {openMenu === 'portals' && (
                <div className="grid grid-cols-4 gap-4">
                  {portalMenuLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpenMenu(null)}
                      className="p-2.5 rounded-lg hover:bg-[#F5F8FC] text-sm font-medium text-[#102A43] hover:text-[#159447] transition-colors"
                    >
                      {t(item.en, item.ne)}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick Search Bar Overlay */}
        {searchOpen && (
          <div className="border-t border-slate-200 bg-[#F5F8FC]">
            <form
              onSubmit={handleQuickSearch}
              className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-2"
            >
              <Search className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t(UI_COPY.searchPlaceholder.en, UI_COPY.searchPlaceholder.ne)}
                className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                autoFocus
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#102A43] hover:bg-[#1B3B5A] rounded-lg whitespace-nowrap"
              >
                {t('Search', 'खोज्नुहोस्')}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 text-slate-500 hover:text-[#102A43]"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Expandable Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white max-h-[75vh] overflow-y-auto px-4 py-4 space-y-4">
            {/* Account Actions Strip */}
            {user ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-2 border-b border-slate-100">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-bold text-white bg-[#2385D1] rounded-lg"
                >
                  <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                  <span>{t(UI_COPY.myDashboard.en, UI_COPY.myDashboard.ne)}</span>
                </Link>
                {isAdminStaff && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-bold text-[#68D391] bg-[#102A43] rounded-lg"
                  >
                    <Shield className="w-4 h-4" aria-hidden="true" />
                    <span>{t(UI_COPY.adminPanel.en, UI_COPY.adminPanel.ne)}</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    signOut();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-bold text-rose-700 bg-rose-50 border border-rose-300 rounded-lg"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>{t(UI_COPY.signOut.en, UI_COPY.signOut.ne)}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pb-2 border-b border-slate-100">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-extrabold text-[#102A43] bg-amber-400 rounded-lg"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Sign In', 'लगइन')}</span>
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-bold text-[#102A43] bg-[#F5F8FC] border border-slate-300 rounded-lg"
                >
                  <UserPlus className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
                  <span>{t('Register', 'दर्ता')}</span>
                </Link>
              </div>
            )}

            {/* Quick Service Portals Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-2 border-b border-slate-100">
              <Link
                to="/shop"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold text-white bg-[#159447] rounded-lg"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>{t('Shop Now', 'अहिले किन्नुहोस्')}</span>
              </Link>
              <Link
                to="/business-near-me"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-lg"
              >
                <Store className="w-4 h-4" aria-hidden="true" />
                <span>{t('Business Near Me', 'नजिकैको व्यवसाय')}</span>
              </Link>
              <Link
                to="/vacancies"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg"
              >
                <Briefcase className="w-4 h-4" aria-hidden="true" />
                <span>{t('Job Vacancy', 'रोजगारी विज्ञापन')}</span>
              </Link>
              <Link
                to="/services"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] rounded-lg"
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>{t('All Services', 'सबै सेवाहरू')}</span>
              </Link>
              <Link
                to="/courses"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg"
              >
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                <span>{t('Education Course', 'शिक्षा कोर्स')}</span>
              </Link>
              <Link
                to="/wecare4love"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold text-white bg-[#D93829] rounded-lg"
              >
                <HeartPulse className="w-4 h-4" aria-hidden="true" />
                <span>Wecare4love</span>
              </Link>
              <Link
                to="/partners"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] rounded-lg"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>{t('Our Partner', 'हाम्रो साझेदार')}</span>
              </Link>
              <Link
                to="/request-service"
                onClick={() => setMobileOpen(false)}
                className="col-span-2 sm:col-span-3 text-center py-2.5 text-sm font-semibold text-white bg-[#102A43] rounded-lg"
              >
                {t(UI_COPY.requestAssistance.en, UI_COPY.requestAssistance.ne)}
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm">
              {[...bookingMenuLinks, ...serviceMenuLinks, ...directoryMenuLinks, ...portalMenuLinks].map((item) => (
                <Link
                  key={`${item.to}-${item.en}`}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg hover:bg-[#F5F8FC] text-[#102A43] font-medium"
                >
                  {t(item.en, item.ne)}
                </Link>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                {t('Private Independent Platform', 'स्वतन्त्र निजी प्लेटफर्म')}
              </span>
              <Link to="/help" onClick={() => setMobileOpen(false)} className="text-[#2385D1]">
                {t('Help Center', 'सहायता केन्द्र')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
