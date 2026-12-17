import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Laptop,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getSafeUrl, withBasePath } from '../lib/media';
import { SafeImage } from './SafeImage';

interface DownloadAppModalProps {
  open: boolean;
  onClose: () => void;
}

const APP_ICON_SRC = withBasePath(
  '/assets/aistudio/file_000000005c588211b0239491058506d1_d0d688ee.jpg'
);

export function DownloadAppModal({ open, onClose }: DownloadAppModalProps) {
  const { t } = useLanguage();
  const { siteSettings } = useData();
  const {
    canInstall,
    isInstalled,
    isMobile,
    isAndroid,
    inIframe,
    installing,
    promptInstall,
  } = usePWAInstall();

  const playStoreUrl = useMemo(() => {
    try {
      if (!siteSettings.socialLinksJson) return '';
      const parsed = JSON.parse(siteSettings.socialLinksJson) as Record<string, string>;
      return (
        getSafeUrl(parsed.playStore || parsed.androidApp || parsed.appUrl || '') || ''
      );
    } catch {
      return '';
    }
  }, [siteSettings.socialLinksJson]);

  if (!open) return null;

  const installedNow = isInstalled;
  const standaloneHref = typeof window !== 'undefined' ? window.location.href : '/';

  const handleInstallClick = async () => {
    const outcome = await promptInstall();
    if (outcome === 'unavailable' && isAndroid && playStoreUrl) {
      window.location.assign(playStoreUrl);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#0B2D6B]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('Install NagrikSewa App', 'नागरिक सेवा एप इन्स्टल गर्नुहोस्')}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border-2 border-[#FACC15] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-br from-[#0B2D6B] via-[#134E9B] to-[#159447] text-white p-6 border-b-4 border-[#FACC15] flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#FACC15] bg-white shadow-lg shrink-0">
              <SafeImage src={APP_ICON_SRC} alt="NagrikSewa App" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#FACC15]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isMobile
                    ? t('Mobile App', 'मोबाइल एप')
                    : t('Desktop App', 'डेस्कटप एप')}
                </span>
              </div>
              <h2 className="font-display font-black text-xl sm:text-2xl leading-tight mt-0.5">
                {installedNow
                  ? t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')
                  : isMobile
                    ? t('Install Mobile App', 'मोबाइल एप इन्स्टल गर्नुहोस्')
                    : t('Install Desktop App', 'डेस्कटप एप इन्स्टल गर्नुहोस्')}
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                {t('Fast · Direct Launch · Free for All Citizens', 'छिटो · सिधा एप · सबै नागरिकका लागि निःशुल्क')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white shrink-0 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {installedNow ? (
            <div className="p-4 rounded-2xl bg-[#E8F5EE] border-2 border-[#159447]/40 flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-[#159447] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-display font-black text-base text-[#159447]">
                  {t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}
                </div>
                <p className="text-xs sm:text-sm text-[#102A43] mt-0.5">
                  {isMobile
                    ? t(
                        'NagrikSewa Mobile App is ready on your phone.',
                        'नागरिक सेवा मोबाइल एप तपाईंको फोनमा तयार छ।'
                      )
                    : t(
                        'NagrikSewa Desktop App is ready on your computer.',
                        'नागरिक सेवा डेस्कटप एप तपाईंको कम्प्युटरमा तयार छ।'
                      )}
                </p>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-[#F5F8FC] to-[#E8F1FA] border border-[#2385D1]/30 p-3.5">
              <div className="font-display font-black text-sm text-[#0B2D6B]">
                {t('1-Tap Services & Bills', '१-क्लिक सेवा र बिल')}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {t('Apply for Citizenship, Passport, Flights & Gov Bills fast.', 'नागरिकता, पासपोर्ट, हवाई टिकट र बिल छिटो भर्नुहोस्।')}
              </p>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] border border-[#159447]/30 p-3.5">
              <div className="font-display font-black text-sm text-[#159447]">
                {t('Batches & Direct Chat', 'ब्याच र सिधा सन्देश')}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {t('Join occupational batches, view posts by batch & message directly.', 'पेशागत ब्याचमा जोडिई पोस्ट हेर्नुहोस् र सिधै कुरा गर्नुहोस्।')}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch justify-between gap-3 pt-1">
            {installedNow ? (
              <div className="flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-5 py-3 rounded-2xl bg-[#ECFDF5] border-2 border-[#16A34A]/40 text-[#15803D] font-black text-base">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}</span>
              </div>
            ) : inIframe && !canInstall ? (
              <a
                href={standaloneHref}
                target="_top"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2.5 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#159447] via-[#10B981] to-[#0D9488] hover:from-[#117A3B] hover:to-[#0F766E] text-white font-black text-base shadow-lg hover:shadow-xl transition-all"
              >
                {isMobile ? (
                  <Smartphone className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <Laptop className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isMobile
                    ? t('Install Mobile App', 'मोबाइल एप इन्स्टल गर्नुहोस्')
                    : t('Install Desktop App', 'डेस्कटप एप इन्स्टल गर्नुहोस्')}
                </span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={installing}
                className="flex-1 inline-flex items-center justify-center gap-2.5 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#159447] via-[#10B981] to-[#0D9488] hover:from-[#117A3B] hover:to-[#0F766E] text-white font-black text-base shadow-lg hover:shadow-xl transition-all disabled:opacity-75"
              >
                <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {installing
                    ? t('Installing...', 'इन्स्टल हुँदैछ...')
                    : isMobile
                      ? t('Install Mobile App', 'मोबाइल एप इन्स्टल गर्नुहोस्')
                      : t('Install Desktop App', 'डेस्कटप एप इन्स्टल गर्नुहोस्')}
                </span>
              </button>
            )}

            {playStoreUrl && (
              <a
                href={playStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#C2410C] hover:to-[#D97706] text-white font-black text-base shadow-lg transition-all"
              >
                <ExternalLink className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('Google Play Store', 'प्ले स्टोर')}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
