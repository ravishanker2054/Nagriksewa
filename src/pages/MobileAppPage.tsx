import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Handshake,
  Laptop,
  MapPin,
  Settings,
  Smartphone,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../context/DataContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  parseSocialLinks,
  normalizeSocialUrl,
  DEFAULT_PLAYSTORE_PLACEHOLDER,
} from '../lib/socialLinks';
import { SeoHead } from '../components/SeoHead';

const APP_ICON_URL = '/assets/aistudio/file_000000005c588211b0239491058506d1_d0d688ee.jpg';

export function MobileAppPage() {
  const { t } = useLanguage();
  const { siteSettings } = useData();
  const {
    canInstall,
    isInstalled,
    isMobile,
    isAndroid,
    isIOS,
    inIframe,
    installing,
    promptInstall,
  } = usePWAInstall();

  const customPlayStoreUrl = useMemo(() => {
    const parsed = parseSocialLinks(siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl);
    const playItem = parsed.find((item) => item.platform === 'playstore' && item.isActive);
    if (!playItem) return '';
    const clean = normalizeSocialUrl('playstore', playItem.url);
    if (!clean || clean === '/mobile-app' || clean === DEFAULT_PLAYSTORE_PLACEHOLDER) {
      return '';
    }
    return clean;
  }, [siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl]);

  const platformBadgeLabel = isIOS
    ? t('NAGRIKSEWA MOBILE APP · IPHONE & IPAD', 'नागरिक सेवा मोबाइल एप · आईफोन र आईप्याड')
    : isMobile
      ? t('NAGRIKSEWA MOBILE APP · ANDROID & MOBILE', 'नागरिक सेवा मोबाइल एप · एन्ड्रोइड मोबाइल')
      : t('NAGRIKSEWA DESKTOP APP · WINDOWS, MAC & LINUX', 'नागरिक सेवा डेस्कटप एप · कम्प्युटर र ल्यापटप');

  const directInstallLabel = isMobile
    ? t('Install Mobile App', 'मोबाइल एप इन्स्टल गर्नुहोस्')
    : t('Install Desktop App', 'डेस्कटप एप इन्स्टल गर्नुहोस्');

  const handleInstallNow = async () => {
    const result = await promptInstall();
    if (result === 'unavailable' && isAndroid && customPlayStoreUrl) {
      window.location.assign(customPlayStoreUrl);
    }
  };

  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '/mobile-app';

  return (
    <div className="bg-[#05143B] min-h-screen py-6 sm:py-10 text-white">
      <SeoHead
        title="NagrikSewa App · Direct Install for Mobile & Desktop"
        description="Install the official NagrikSewa app directly on your mobile phone or desktop computer in one click."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061D59] via-[#0F4CD6] to-[#082468] border border-white/20 shadow-[0_24px_70px_rgba(0,0,0,0.45)] p-5 sm:p-9 lg:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#38BDF8]/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-[#FACC15]/15 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#09235E]/70 border border-white/25 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-white">
                {isMobile ? (
                  <Smartphone className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                ) : (
                  <Laptop className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                )}
                <span>{platformBadgeLabel}</span>
              </div>

              <h1 className="font-display font-black text-3xl sm:text-5xl leading-[1.1] tracking-tight text-white">
                <span className="block">
                  {isInstalled
                    ? t('App Ready on Your Device', 'एप तपाईंको डिभाइसमा तयार छ')
                    : isMobile
                      ? t('Install NagrikSewa Mobile App', 'नागरिक सेवा मोबाइल एप इन्स्टल')
                      : t('Install NagrikSewa Desktop App', 'नागरिक सेवा डेस्कटप एप इन्स्टल')}
                </span>
                <span className="block text-[#FACC15] drop-shadow-[0_4px_18px_rgba(250,204,21,0.35)] mt-1">
                  NagrikSewa · नागरिक सेवा
                </span>
              </h1>

              <p className="text-sm sm:text-base text-blue-100/95 max-w-xl leading-relaxed font-medium">
                {isInstalled
                  ? t(
                      'NagrikSewa is already installed on this device for instant Citizen Services, Business Near Me, Batches, and Private Messaging.',
                      'नागरिक सेवा एप तपाईंको डिभाइसमा पहिले नै इन्स्टल भइसकेको छ — नागरिक सेवा, नजिकैको व्यवसाय, ब्याच र सन्देशहरू तुरुन्त खोल्नुहोस्।'
                    )
                  : t(
                      'One tap installs NagrikSewa directly onto your mobile phone or desktop computer with instant access to Citizen Services, Occupational Batches, and Account Tracking.',
                      'एउटै क्लिकमा सिधै मोबाइल वा कम्प्युटरमा नागरिक सेवा एप इन्स्टल गर्नुहोस् — नागरिक सेवा, पेशागत ब्याच र खाता ट्र्याकिङ तुरुन्त उपलब्ध।'
                    )}
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                {isInstalled ? (
                  <div className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#16A34A] text-white font-black text-sm sm:text-base shadow-xl border-2 border-white/40">
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}</span>
                  </div>
                ) : inIframe && !canInstall ? (
                  <a
                    href={standaloneUrl}
                    target="_top"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center justify-between sm:justify-center gap-3 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#09183A] font-black text-sm sm:text-base shadow-[0_12px_30px_rgba(250,204,21,0.38)] border-2 border-[#FEF08A] transition-all"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Download className="w-5 h-5 text-[#09183A] shrink-0" aria-hidden="true" />
                      <span>{directInstallLabel}</span>
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#09183A] text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleInstallNow}
                    disabled={installing}
                    className="group inline-flex items-center justify-between sm:justify-center gap-3 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#09183A] font-black text-sm sm:text-base shadow-[0_12px_30px_rgba(250,204,21,0.38)] border-2 border-[#FEF08A] transition-all disabled:opacity-75"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Download className="w-5 h-5 text-[#09183A] shrink-0" aria-hidden="true" />
                      <span>
                        {installing
                          ? t('Installing...', 'इन्स्टल हुँदैछ...')
                          : directInstallLabel}
                      </span>
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#09183A] text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </button>
                )}

                {customPlayStoreUrl && !isInstalled && (
                  <a
                    href={customPlayStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm sm:text-base shadow-md border border-white/35 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('Google Play Store', 'गुगल प्ले स्टोर')}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="relative w-60 sm:w-64 aspect-[9/17] rounded-[2.6rem] bg-gradient-to-b from-[#1E293B] to-[#0F172A] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] border-[3px] border-white/35">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full border-2 border-[#FACC15]/45 -rotate-12"
                />
                <div className="mx-auto w-20 h-4 bg-[#0B1220] rounded-b-xl mb-1" />
                <div className="relative h-[calc(100%-1.25rem)] rounded-[2rem] overflow-hidden bg-gradient-to-b from-[#F8FBFF] via-[#EBF3FF] to-[#BFD8FF] flex flex-col items-center justify-between py-8 px-4 text-center">
                  <div className="space-y-3 mt-4">
                    <div className="mx-auto w-28 h-28 rounded-3xl p-1.5 bg-white shadow-xl border-2 border-[#1877F2]/25">
                      <img
                        src={APP_ICON_URL}
                        alt="NagrikSewa Mobile App"
                        className="w-full h-full object-cover rounded-2xl"
                      />
                    </div>
                    <div className="font-display font-black text-base text-[#0B2D6B]">
                      सहज सेवा, समृद्ध नागरिक
                    </div>
                  </div>

                  <div className="w-full pt-4 border-t border-[#1877F2]/20 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#1877F2]">
                      {t('All-in-One Nepal Citizen App', 'नेपालको सम्पूर्ण नागरिक एप')}
                    </div>
                    <div className="flex items-center justify-center gap-2 text-[10px] font-extrabold text-[#0B2D6B]/80">
                      <span>Services</span>
                      <span>·</span>
                      <span>Near Me</span>
                      <span>·</span>
                      <span>Batches</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 sm:mt-10 rounded-2xl sm:rounded-3xl bg-[#072264]/75 backdrop-blur-md border border-white/25 p-4 sm:p-6 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4 sm:gap-5">
                <img
                  src={APP_ICON_URL}
                  alt="NagrikSewa App Icon"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#FACC15] shadow-lg object-cover bg-white shrink-0"
                />
                <div className="h-12 w-px bg-white/25 hidden sm:block" aria-hidden="true" />
                <div>
                  <div className="font-display font-black text-lg sm:text-2xl text-white leading-tight">
                    NagrikSewa · नागरिक सेवा
                  </div>
                  <div className="text-xs sm:text-sm font-mono-tabular text-blue-100/85 mt-1">
                    {isInstalled
                      ? t('Installed · Standalone App Ready', 'इन्स्टल भइसकेको छ · एप तयार')
                      : isMobile
                        ? t('Mobile App · Direct 1-Tap Install', 'मोबाइल एप · १-ट्याप इन्स्टल')
                        : t('Desktop App · Direct 1-Click Install', 'डेस्कटप एप · १-क्लिक इन्स्टल')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-6 border-t md:border-t-0 md:border-l border-white/20 pt-4 md:pt-0 md:pl-6">
                <Link
                  to="/services"
                  className="group flex flex-col items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <Settings
                    className="w-6 h-6 text-[#FACC15] group-hover:rotate-45 transition-transform"
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {t('Services', 'सेवाहरू')}
                  </span>
                </Link>

                <Link
                  to="/business-near-me"
                  className="group flex flex-col items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <MapPin
                    className="w-6 h-6 text-[#FACC15] group-hover:-translate-y-0.5 transition-transform"
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {t('Near Me', 'नजिकैको व्यवसाय')}
                  </span>
                </Link>

                <Link
                  to="/partners"
                  className="group flex flex-col items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <Handshake
                    className="w-6 h-6 text-[#FACC15] group-hover:scale-110 transition-transform"
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {t('Partner & Batches', 'साझेदार र ब्याच')}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
