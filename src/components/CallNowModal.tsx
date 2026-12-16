import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Copy,
  FileText,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Sparkles,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';

interface CallNowModalProps {
  open: boolean;
  onClose: () => void;
}

export function CallNowModal({ open, onClose }: CallNowModalProps) {
  const { t } = useLanguage();
  const { siteSettings } = useData();
  const [copied, setCopied] = useState(false);

  const displayPhone = siteSettings.phone || '+977-01-5970000';
  const cleanDial = useMemo(() => displayPhone.replace(/[^\d+]/g, ''), [displayPhone]);

  if (!open) return null;

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(displayPhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#0B2D6B]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('Call NagrikSewa Help Desk', 'नागरिक सेवा सहायता डेस्कमा फोन गर्नुहोस्')}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full shadow-2xl border-2 border-[#FACC15] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-br from-[#0B2D6B] via-[#134E9B] to-[#159447] text-white p-6 border-b-4 border-[#FACC15] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#FACC15]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('24/7 Citizen Support Hotline', 'नागरिक सहायता हटलाइन')}</span>
            </div>
            <h2 className="font-display font-black text-2xl leading-tight">
              {t('Call NagrikSewa Now', 'अहिले फोन गर्नुहोस्')}
            </h2>
            <p className="text-xs sm:text-sm text-white/90">
              {t(
                'फोन गर्नुहोस्, ढुक्क हुनुहोस्! Instant help for all citizen services.',
                'फोन गर्नुहोस्, ढुक्क हुनुहोस्! सम्पूर्ण सेवाको लागि प्रत्यक्ष सहायता।'
              )}
            </p>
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

        {/* Number Showcase */}
        <div className="p-6 space-y-5">
          <div className="rounded-2xl bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-2 border-[#FACC15] p-5 text-center space-y-2 shadow-xs">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
              {t(siteSettings.phoneLabelEn || 'Help Desk Number', 'सहायता डेस्क नम्बर')}
            </div>
            <div className="font-mono-tabular font-black text-2xl sm:text-3xl text-[#0B2D6B] tracking-tight">
              {displayPhone}
            </div>
            <button
              type="button"
              onClick={handleCopyPhone}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#FACC15] text-xs font-extrabold text-[#0B2D6B] hover:bg-[#0B2D6B] hover:text-white transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                  <span>{t('Copied Number!', 'नम्बर कपी भयो!')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('Copy Phone Number', 'नम्बर कपी गर्नुहोस्')}</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5 text-xs sm:text-sm text-[#102A43] bg-[#F5F8FC] rounded-2xl p-4 border border-slate-200">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#159447] shrink-0" aria-hidden="true" />
              <span className="font-semibold">
                {t(siteSettings.workingHoursEn || 'Sun–Fri, 09:30–17:30 NPT', siteSettings.workingHoursNe || 'आइत–शुक्र, बिहान ९:३०–साँझ ५:३०')}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
              <span className="font-semibold">
                {t(siteSettings.officeAddressEn || 'Kathmandu, Nepal', siteSettings.officeAddressNe || 'काठमाडौं, नेपाल')}
              </span>
            </div>
            {siteSettings.email && (
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#2385D1] shrink-0" aria-hidden="true" />
                <a href={`mailto:${siteSettings.email}`} className="font-semibold text-[#0B2D6B] hover:underline">
                  {siteSettings.email}
                </a>
              </div>
            )}
          </div>

          {/* Justified Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch justify-between gap-3">
            <a
              href={`tel:${cleanDial}`}
              className="flex-1 inline-flex items-center justify-center gap-2.5 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#159447] via-[#10B981] to-[#0D9488] hover:from-[#117A3B] hover:to-[#0F766E] text-white font-black text-base shadow-lg transition-all"
            >
              <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('Call Now', 'अहिले फोन गर्नुहोस्')}</span>
            </a>

            <Link
              to="/request-service"
              onClick={onClose}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#D97706] hover:from-[#C2410C] hover:to-[#B45309] text-white font-black text-base shadow-lg transition-all"
            >
              <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('Request Online', 'अनलाइन अनुरोध')}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
