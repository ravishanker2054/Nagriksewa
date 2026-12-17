import { Link, useLocation } from 'react-router-dom';
import {
  ArrowUp,
  CheckCircle2,
  Home,
  Layers,
  LogIn,
  MapPin,
  MessageCircle,
  Smartphone,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useChromeVisibility } from '../context/ChromeVisibilityContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { user, unreadMessages } = useAuth();
  const { t } = useLanguage();
  const { chromeVisible, scrolledPastTop, nearBottomFooter } = useChromeVisibility();
  const { isInstalled, isMobile, canInstall, inIframe, installing, promptInstall } = usePWAInstall();

  const items = [
    {
      to: '/',
      labelEn: 'Home',
      labelNe: 'गृह',
      icon: Home,
      active: pathname === '/',
    },
    {
      to: '/services',
      labelEn: 'Services',
      labelNe: 'सेवाहरू',
      icon: Layers,
      active:
        pathname.startsWith('/services') ||
        pathname.startsWith('/government-services') ||
        pathname.startsWith('/request-service'),
    },
    {
      to: '/business-near-me',
      labelEn: 'Near Me',
      labelNe: 'नजिकै',
      icon: MapPin,
      active: pathname.startsWith('/business-near-me'),
    },
    {
      to: '/partners',
      labelEn: 'Partner',
      labelNe: 'साझेदार',
      icon: Users,
      active: pathname.startsWith('/partners') || pathname.startsWith('/mentors'),
    },
    {
      to: user ? '/dashboard' : '/login',
      labelEn: user ? 'Account' : 'Sign In',
      labelNe: user ? 'खाता' : 'लगइन',
      icon: user ? UserCheck : LogIn,
      active: user
        ? pathname.startsWith('/dashboard')
        : pathname.startsWith('/login') || pathname.startsWith('/register'),
    },
  ];

  const showDesktopFloatingFooter = chromeVisible && scrolledPastTop && !nearBottomFooter;

  return (
    <>
      {/* Mobile Bottom Navigation Bar — Crisp white bar with vibrant sky-blue active highlight */}
      <nav
        aria-label={t('Quick mobile navigation', 'मोबाइल छिटो नेभिगेसन')}
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#D3E5FA] shadow-[0_-6px_22px_rgba(11,45,107,0.1)] pb-[env(safe-area-inset-bottom)] transition-transform duration-300 ease-out ${
          chromeVisible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="grid grid-cols-5 h-[66px]">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11.5px] font-bold transition-colors ${
                  item.active ? 'text-[#0066FF]' : 'text-[#4B607F] hover:text-[#0B224B]'
                }`}
              >
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-3.5 right-3.5 h-[3.5px] rounded-b-full bg-[#0066FF]"
                  />
                )}
                <span
                  className={`relative p-1.5 rounded-xl transition-colors ${
                    item.active ? 'bg-[#E0F0FF] text-[#0066FF] shadow-2xs' : 'text-current'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="truncate max-w-full px-0.5">{t(item.labelEn, item.labelNe)}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop Floating Quick-Portal Bar */}
      <nav
        aria-label={t('Quick portal bar', 'द्रुत पोर्टल बार')}
        className={`hidden lg:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-40 items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 backdrop-blur-md border border-[#CED0D4] shadow-[0_10px_28px_rgba(0,0,0,0.16)] transition-all duration-300 ease-out ${
          showDesktopFloatingFooter
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-16 opacity-0 pointer-events-none'
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isServices = item.to === '/services';
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-[14px] font-bold transition-colors whitespace-nowrap ${
                item.active
                  ? 'bg-[#1877F2] text-white'
                  : isServices
                    ? 'bg-[#42B72A] hover:bg-[#36A420] text-white font-extrabold'
                    : 'bg-[#F0F2F5] text-[#050505] hover:bg-[#E4E6EB]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(item.labelEn, item.labelNe)}</span>
            </Link>
          );
        })}

        <Link
          to="/messages"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white text-[14px] font-bold whitespace-nowrap transition-colors"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {t('Inbox', 'इनबक्स')}
            {unreadMessages > 0 ? ` (${unreadMessages})` : ''}
          </span>
        </Link>

        {isInstalled ? (
          <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#ECFDF5] border border-[#16A34A]/40 text-[#15803D] text-[14px] font-extrabold whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('Already Installed', 'इन्स्टल भयो')}</span>
          </span>
        ) : inIframe && !canInstall ? (
          <a
            href={typeof window !== 'undefined' ? window.location.href : '/'}
            target="_top"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#159447] hover:bg-[#117A3B] text-white text-[14px] font-bold whitespace-nowrap transition-colors"
          >
            <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isMobile ? t('Install App', 'एप इन्स्टल') : t('Install Desktop', 'डेस्कटप एप')}</span>
          </a>
        ) : (
          <button
            type="button"
            disabled={installing}
            onClick={() => void promptInstall()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#159447] hover:bg-[#117A3B] text-white text-[14px] font-bold whitespace-nowrap transition-colors disabled:opacity-70"
          >
            <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {installing
                ? t('Installing...', 'इन्स्टल हुँदैछ...')
                : isMobile
                  ? t('Install App', 'एप इन्स्टल')
                  : t('Install Desktop', 'डेस्कटप एप')}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t('Back to top', 'माथि जानुहोस्')}
          title={t('Back to top', 'माथि जानुहोस्')}
          className="w-10 h-10 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] flex items-center justify-center transition-colors ml-0.5"
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
      </nav>
    </>
  );
}
