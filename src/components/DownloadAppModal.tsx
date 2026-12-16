import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Share,
  ShieldCheck,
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
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [installFeedback, setInstallFeedback] = useState<'idle' | 'accepted' | 'manual'>('idle');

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

  const handleInstallClick = async () => {
    if (canInstall) {
      const accepted = await promptInstall();
      setInstallFeedback(accepted ? 'accepted' : 'manual');
    } else {
      setInstallFeedback('manual');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#0B2D6B]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('Download NagrikSewa App', 'नागरिक सेवा एप डाउनलोड गर्नुहोस्')}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border-2 border-[#FACC15] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Colorful Graphic Header */}
        <div className="bg-gradient-to-br from-[#0B2D6B] via-[#134E9B] to-[#159447] text-white p-6 border-b-4 border-[#FACC15] flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#FACC15] bg-white shadow-lg shrink-0">
              <SafeImage src={APP_ICON_SRC} alt="NagrikSewa App" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#FACC15]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Official Mobile App (PWA)', 'आधिकारिक मोबाइल एप')}</span>
              </div>
              <h2 className="font-display font-black text-xl sm:text-2xl leading-tight mt-0.5">
                {t('Download NagrikSewa App', 'नागरिक सेवा एप डाउनलोड गर्नुहोस्')}
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                {t('Fast · Offline Ready · Free for All Citizens', 'छिटो · सुरक्षित · सबै नागरिकका लागि निःशुल्क')}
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

        {/* Body */}
        <div className="p-6 space-y-5">
          {isInstalled || installFeedback === 'accepted' ? (
            <div className="p-4 rounded-2xl bg-[#E8F5EE] border-2 border-[#159447]/40 flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-[#159447] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-display font-black text-base text-[#159447]">
                  {t('NagrikSewa App is Installed!', 'नागरिक सेवा एप इन्स्टल भइसक्यो!')}
                </div>
                <p className="text-xs sm:text-sm text-[#102A43] mt-0.5">
                  {t(
                    'Open NagrikSewa anytime directly from your phone home screen or app drawer.',
                    'अब तपाईंको फोनको होम स्क्रिनबाट सिधै नागरिक सेवा खोल्न सक्नुहुन्छ।'
                  )}
                </p>
              </div>
            </div>
          ) : null}

          {/* Feature Highlights */}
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
                {t('Saved Document Vault', 'सुरक्षित कागजात भल्ट')}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {t('Keep your uploaded scans & print dossier ready offline.', 'आफ्नो कागजात सुरक्षित राख्नुहोस् र प्रिन्ट गर्नुहोस्।')}
              </p>
            </div>
          </div>

          {/* Install Steps Box when manual instructions needed or iOS */}
          {(isIOS || installFeedback === 'manual' || !canInstall) && !isInstalled && (
            <div className="rounded-2xl bg-[#FFFBEB] border-2 border-[#FACC15] p-4 space-y-2 text-xs sm:text-sm text-[#102A43]">
              <div className="font-display font-black text-[#0B2D6B] flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                <span>
                  {isIOS
                    ? t('How to Install on iPhone / iPad (Safari)', 'iPhone / iPad मा राख्ने तरिका')
                    : t('Quick Install Steps on Android / Chrome', 'Android / Chrome मा इन्स्टल गर्ने तरिका')}
                </span>
              </div>
              {isIOS ? (
                <p className="text-slate-700 leading-relaxed flex items-center flex-wrap gap-1">
                  <span>{t('Tap the Safari', 'तलको Safari')}</span>
                  <Share className="w-4 h-4 text-[#2385D1] inline" aria-hidden="true" />
                  <strong>{t('Share', 'Share')}</strong>
                  <span>{t('icon, then choose', 'थिच्नुहोस् र')}</span>
                  <strong>{t('"Add to Home Screen"', '"Add to Home Screen"')}</strong>
                  <span>{t('and tap Add.', 'छान्नुहोस्।')}</span>
                </p>
              ) : (
                <p className="text-slate-700 leading-relaxed">
                  {t(
                    'Tap your browser menu (⋮) in Chrome or Edge and choose "Install App" or "Add to Home Screen" for the full Android app experience.',
                    'Chrome वा Edge को मेनु (⋮) थिची "Install App" वा "Add to Home Screen" छान्नुहोस्।'
                  )}
                </p>
              )}
            </div>
          )}

          {/* Justified Modern High-Contrast Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch justify-between gap-3 pt-1">
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="flex-1 inline-flex items-center justify-center gap-2.5 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#159447] via-[#10B981] to-[#0D9488] hover:from-[#117A3B] hover:to-[#0F766E] text-white font-black text-base shadow-lg hover:shadow-xl transition-all"
              >
                <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {canInstall
                    ? t('Install App Now', 'अहिले एप इन्स्टल गर्नुहोस्')
                    : t('How to Install App', 'एप इन्स्टल तरिका')}
                </span>
              </button>
            )}

            {playStoreUrl ? (
              <a
                href={playStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:from-[#C2410C] hover:to-[#D97706] text-white font-black text-base shadow-lg transition-all"
              >
                <ExternalLink className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('Google Play Store', 'प्ले स्टोर')}</span>
              </a>
            ) : (
              <Link
                to="/mobile-app"
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] hover:from-[#082252] hover:to-[#1E40AF] text-[#FACC15] font-black text-base shadow-lg transition-all"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('Full App Details', 'एप विवरण हेर्नुहोस्')}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
