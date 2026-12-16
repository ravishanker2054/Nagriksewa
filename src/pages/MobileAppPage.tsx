import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Handshake,
  MapPin,
  Settings,
  Share,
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
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();

  const [installFeedback, setInstallFeedback] = useState('');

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

  const handleInstallNow = async () => {
    setInstallFeedback('');
    const result = await promptInstall();
    if (result === 'accepted') {
      setInstallFeedback(
        t(
          'NagrikSewa App is installing! Check your phone home screen or app drawer.',
          'नागरिक सेवा एप इन्स्टल हुँदैछ! तपाईंको मोबाइलको होम स्क्रिन हेर्नुहोस्।'
        )
      );
    } else if (result === 'dismissed') {
      setInstallFeedback(
        t(
          'Installation cancelled. You can tap Install App anytime.',
          'इन्स्टल रद्द भयो। तपाईं जुनसुकै बेला पुनः प्रयास गर्न सक्नुहुन्छ।'
        )
      );
    } else {
      setInstallFeedback(
        t(
          'Follow the quick 1-step browser menu guide below to add NagrikSewa straight to your Home Screen.',
          'तलको सरल १-चरण गाइड प्रयोग गरी सिधै होम स्क्रिनमा एप राख्नुहोस्।'
        )
      );
    }
  };

  return (
    <div className="bg-[#05143B] min-h-screen py-6 sm:py-10 text-white">
      <SeoHead
        title="NagrikSewa Mobile App · Download & Install in 1 Tap"
        description="Install the official NagrikSewa Android & iOS mobile app directly with one tap — instant access to Citizen Services, Business Near Me, Local Services, and Partners."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
        {/* Hero Card matching uploaded design */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061D59] via-[#0F4CD6] to-[#082468] border border-white/20 shadow-[0_24px_70px_rgba(0,0,0,0.45)] p-5 sm:p-9 lg:p-12">
          {/* Atmospheric Blue Glow & Nepal Architectural Accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#38BDF8]/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-[#FACC15]/15 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Headline + Golden 1-Tap Pill CTA */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#09235E]/70 border border-white/25 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-white">
                <Smartphone className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span>
                  {t(
                    'NAGRIKSEWA MOBILE APP · ANDROID | IOS | DESKTOP',
                    'नागरिक सेवा मोबाइल एप · एन्ड्रोइड | आईफोन | डेस्कटप'
                  )}
                </span>
              </div>

              <h1 className="font-display font-black text-3xl sm:text-5xl leading-[1.1] tracking-tight text-white">
                <span className="block">{t('Download & Install', 'डाउनलोड र इन्स्टल')}</span>
                <span className="block text-[#FACC15] drop-shadow-[0_4px_18px_rgba(250,204,21,0.35)]">
                  NagrikSewa
                </span>
                <span className="block">{t('Mobile App Directly', 'मोबाइल एप सिधै')}</span>
                <span className="block mt-1">
                  {t('in ', '')}
                  <span className="text-[#FACC15] underline decoration-[#FACC15] decoration-4 underline-offset-8">
                    {t('1 Tap', '१ क्लिकमै')}
                  </span>
                </span>
              </h1>

              <p className="text-sm sm:text-base text-blue-100/95 max-w-xl leading-relaxed font-medium">
                {t(
                  'Install NagrikSewa directly onto your Android phone, iPhone, or laptop for instant access to Citizen Services, Business Near Me, Local Services, and Account Tracking.',
                  'कुनै झन्झट बिना सिधै एन्ड्रोइड, आईफोन वा कम्प्युटरमा नागरिक सेवा एप इन्स्टल गर्नुहोस् — नागरिक सेवा, नजिकैको व्यवसाय, स्थानीय सेवा र खाता विवरण एउटै एपमा।'
                )}
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                {isInstalled ? (
                  <div className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#22C55E] text-white font-black text-sm sm:text-base shadow-xl border-2 border-white/40">
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('NagrikSewa App Installed', 'नागरिक सेवा एप इन्स्टल भइसकेको छ')}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleInstallNow}
                    className="group inline-flex items-center justify-between sm:justify-center gap-3 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#09183A] font-black text-sm sm:text-base shadow-[0_12px_30px_rgba(250,204,21,0.38)] border-2 border-[#FEF08A] transition-all"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Download className="w-5 h-5 text-[#09183A] shrink-0" aria-hidden="true" />
                      <span>
                        {canInstall
                          ? t('Install App on Your Device', 'आफ्नो डिभाइसमा एप इन्स्टल गर्नुहोस्')
                          : t('Install App on Your Device', 'आफ्नो डिभाइसमा एप इन्स्टल गर्नुहोस्')}
                      </span>
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#09183A] text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </button>
                )}

                {customPlayStoreUrl && (
                  <a
                    href={customPlayStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm sm:text-base shadow-md border border-white/35 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('Open Google Play Store', 'गुगल प्ले स्टोर खोल्नुहोस्')}</span>
                  </a>
                )}
              </div>

              {installFeedback && (
                <div className="p-3.5 rounded-2xl bg-white/15 border border-[#FACC15]/60 text-xs sm:text-sm font-semibold text-[#FEF08A]">
                  {installFeedback}
                </div>
              )}
            </div>

            {/* Right Column: Sleek Phone Frame Preview matching photo */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="relative w-60 sm:w-64 aspect-[9/17] rounded-[2.6rem] bg-gradient-to-b from-[#1E293B] to-[#0F172A] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] border-[3px] border-white/35">
                {/* Golden Orbital Ring Accent */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full border-2 border-[#FACC15]/45 -rotate-12"
                />
                {/* Notch */}
                <div className="mx-auto w-20 h-4 bg-[#0B1220] rounded-b-xl mb-1" />
                {/* Screen */}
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

                  {/* Subtle Bottom Skyline Silhouette Inside Phone Screen */}
                  <div className="w-full pt-4 border-t border-[#1877F2]/20 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#1877F2]">
                      {t('All-in-One Nepal Citizen App', 'नेपालको सम्पूर्ण नागरिक एप')}
                    </div>
                    <div className="flex items-center justify-center gap-2 text-[10px] font-extrabold text-[#0B2D6B]/80">
                      <span>Services</span>
                      <span>·</span>
                      <span>Near Me</span>
                      <span>·</span>
                      <span>Partner</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Glassmorphic Horizontal App Identity & 3 Quick Links Bar (Matches uploaded image) */}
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
                    com.nagriksewa.app &nbsp;·&nbsp; v1.0 Standalone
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
                    {t('Partner', 'साझेदार')}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Clean 3-Card Device Instructions (Android / iPhone / Desktop) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <div className="bg-white/10 backdrop-blur-md border border-white/20 border-t-4 border-t-[#22C55E] rounded-2xl p-5 space-y-2.5 text-white">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#4ADE80]">
              {t('Android (Chrome / Edge / Samsung)', 'एन्ड्रोइड मोबाइल')}
            </div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              {t('Direct App Install', 'सिधै एन्ड्रोइड एप इन्स्टल')}
            </h2>
            <p className="text-xs sm:text-[13px] text-blue-100/90 leading-relaxed">
              {t(
                'Tap "Install App on Your Device" above — Chrome installs NagrikSewa onto your Android home screen and app drawer with full-screen launch.',
                'माथि "आफ्नो डिभाइसमा एप इन्स्टल गर्नुहोस्" थिच्नुहोस् वा Chrome मेनु (⋮) → "Install app / Add to Home screen" थिच्नुहोस्।'
              )}
            </p>
          </div>

          <div
            className={`bg-white/10 backdrop-blur-md border border-white/20 border-t-4 border-t-[#FACC15] rounded-2xl p-5 space-y-2.5 text-white ${
              isIOS ? 'ring-2 ring-[#FACC15]/60' : ''
            }`}
          >
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#FDE047]">
              {t('iPhone & iPad (Safari)', 'आईफोन र आईप्याड (Safari)')}
            </div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white inline-flex items-center gap-1.5">
              <Share className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
              <span>{t('Share → Add to Home Screen', 'Share → Add to Home Screen')}</span>
            </h2>
            <p className="text-xs sm:text-[13px] text-blue-100/90 leading-relaxed">
              {t(
                'Open NagrikSewa in Safari, tap the Share button at the bottom, and choose "Add to Home Screen". It launches cleanly as a standalone app.',
                'Safari ब्राउजरमा तल्लो Share आइकन थिचेर "Add to Home Screen" छान्नुहोस् र तुरुन्त होम स्क्रिनबाट खोल्नुहोस्।'
              )}
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 border-t-4 border-t-[#38BDF8] rounded-2xl p-5 space-y-2.5 text-white">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#7DD3FC]">
              {t('Desktop & Laptop', 'कम्प्युटर / ल्यापटप')}
            </div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              {t('One-Click App Window', 'डेस्कटप एप विन्डो')}
            </h2>
            <p className="text-xs sm:text-[13px] text-blue-100/90 leading-relaxed">
              {t(
                'Click the install button above or the Install icon in your browser address bar to pin NagrikSewa directly to your taskbar or dock.',
                'एड्रेस बारको इन्स्टल आइकन वा माथिको बटन थिची ल्यापटपको टास्कबारमा राख्नुहोस्।'
              )}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
