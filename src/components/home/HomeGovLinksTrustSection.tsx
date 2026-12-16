import { useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  ExternalLink,
  Globe,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { HomeOnePageModal } from './HomeOnePageModal';

interface OfficialPortalLink {
  id: string;
  url: string;
  domain: string;
  orgNe: string;
  orgEn: string;
  purposeNe: string;
  purposeEn: string;
  verifiedDate: string;
}

const OFFICIAL_PORTALS: OfficialPortalLink[] = [
  {
    id: 'dotm',
    url: 'https://dotm.gov.np',
    domain: 'dotm.gov.np',
    orgNe: 'यातायात व्यवस्था विभाग',
    orgEn: 'Department of Transport Management (DoTM)',
    purposeNe: 'सवारी चालक अनुमतिपत्र, सवारी दर्ता, सूचना र यातायात नियम जानकारी।',
    purposeEn: 'Official transport policies, notices, and driving licence updates.',
    verifiedDate: '2026-12-14',
  },
  {
    id: 'dotm-dl',
    url: 'https://applydlnew.dotm.gov.np',
    domain: 'applydlnew.dotm.gov.np',
    orgNe: 'अनलाइन सवारी चालक अनुमतिपत्र पोर्टल',
    orgEn: 'Online Driving Licence Application Portal',
    purposeNe: 'नयाँ सवारी चालक अनुमतिपत्र, वर्ग थप र बायोमेट्रिक मिति आवेदन।',
    purposeEn: 'Online application for new driving licence, add category, and biometrics.',
    verifiedDate: '2026-12-14',
  },
  {
    id: 'ird',
    url: 'https://ird.gov.np',
    domain: 'ird.gov.np',
    orgNe: 'आन्तरिक राजस्व विभाग',
    orgEn: 'Inland Revenue Department (IRD)',
    purposeNe: 'आयकर, मूल्य अभिवृद्धि कर (VAT), प्यान तथा राजस्व सूचना।',
    purposeEn: 'Official tax rules, PAN/VAT guidance, and inland revenue notices.',
    verifiedDate: '2026-12-14',
  },
  {
    id: 'ird-taxpayer',
    url: 'https://taxpayerportalb.ird.gov.np',
    domain: 'taxpayerportalb.ird.gov.np',
    orgNe: 'करदाता पोर्टल (PAN / कर विवरण)',
    orgEn: 'Taxpayer Portal (PAN & Tax Return)',
    purposeNe: 'व्यक्तिगत प्यान आवेदन, कर विवरण (Return) र कर चुक्ता सेवा।',
    purposeEn: 'Personal PAN registration, tax return filing, and taxpayer verification.',
    verifiedDate: '2026-12-14',
  },
  {
    id: 'donidcr',
    url: 'https://citizenportal.donidcr.gov.np/en',
    domain: 'citizenportal.donidcr.gov.np',
    orgNe: 'राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग (नागरिक पोर्टल)',
    orgEn: 'Department of National ID & Civil Registration (Citizen Portal)',
    purposeNe: 'राष्ट्रिय परिचयपत्र (NID) अनलाइन पूर्व-दर्ता र विवरण आवेदन।',
    purposeEn: 'National Identity Card (NID) pre-enrollment and civil registration portal.',
    verifiedDate: '2026-12-14',
  },
  {
    id: 'doit',
    url: 'https://www.doit.gov.np',
    domain: 'www.doit.gov.np',
    orgNe: 'सूचना प्रविधि विभाग',
    orgEn: 'Department of Information Technology (DoIT)',
    purposeNe: 'नेपाल सरकारको डिजिटल सेवा, ई-गभर्नेन्स तथा आधिकारिक प्रविधि जानकारी।',
    purposeEn: 'Government digital infrastructure, e-governance standards, and IT portals.',
    verifiedDate: '2026-12-14',
  },
  {
    id: 'nagarikapp',
    url: 'https://itdgo.gov.np/pages/citizen-app-17291201/',
    domain: 'itdgo.gov.np',
    orgNe: 'नागरिक एप आधिकारिक सूचना पृष्ठ',
    orgEn: 'Nagarik App Official Information Page',
    purposeNe: 'नागरिक एप मार्फत नागरिकता, प्यान, राहदानी र अन्य सरकारी सेवा लिङ्क जानकारी।',
    purposeEn: 'Official guidance for connecting citizenship, PAN, and services on Nagarik App.',
    verifiedDate: '2026-12-14',
  },
];

export function HomeGovLinksTrustSection() {
  const { t, lang } = useLanguage();
  const [selectedPortal, setSelectedPortal] = useState<OfficialPortalLink | null>(null);

  return (
    <section
      id="official-gov-links"
      className="bg-[#F5F7FA] border-b border-[#E7E3DA] py-8 sm:py-10"
      aria-label={t('Official Government Links and Citizen Awareness', 'सरकारी आधिकारिक वेबसाइट तथा उपयोगी लिंकहरू')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1769AA]">
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>{t('Verified Government Portals', 'प्रमाणित सरकारी पोर्टलहरू')}</span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#102A43]">
            {t('सरकारी आधिकारिक वेबसाइट तथा उपयोगी लिंकहरू', 'सरकारी आधिकारिक वेबसाइट तथा उपयोगी लिंकहरू')}
          </h2>
          <p className="text-sm text-[#64748B] max-w-3xl">
            {t(
              'Direct links to official Government of Nepal websites (.gov.np). Always verify the domain name before entering personal details.',
              'नेपाल सरकारका आधिकारिक (.gov.np) वेबसाइटहरूमा सिधै जाने सुरक्षित लिङ्कहरू। व्यक्तिगत विवरण भर्नुअघि सधैं वेबसाइटको डोमेन जाँच गर्नुहोस्।'
            )}
          </p>
        </div>

        {/* 7 Official Portals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {OFFICIAL_PORTALS.map((portal) => (
            <div
              key={portal.id}
              className="bg-white border border-[#E7E3DA] hover:border-[#1769AA] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-[#0F766E]">
                    <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                    <span>.gov.np {t('Official', 'आधिकारिक')}</span>
                  </span>
                  <span className="text-[#64748B] tabular-nums">
                    {t('Verified:', 'जाँच:')} {portal.verifiedDate}
                  </span>
                </div>

                <h3 className="font-display font-bold text-base text-[#102A43] leading-snug">
                  {lang === 'ne' ? portal.orgNe : portal.orgEn}
                </h3>

                <p className="text-xs sm:text-sm text-[#526273] leading-relaxed">
                  {lang === 'ne' ? portal.purposeNe : portal.purposeEn}
                </p>

                <div className="text-xs font-mono-tabular text-[#1769AA] truncate">{portal.domain}</div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#E7E3DA]">
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#102A43] hover:bg-[#173B5E] text-white text-xs font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('Visit Official Site', 'आधिकारिक साइट खोल्नुहोस्')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedPortal(portal)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F5F7FA] border border-[#E7E3DA] hover:border-[#1769AA] text-xs font-bold text-[#102A43]"
                >
                  {t('Info', 'जानकारी')}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Citizen Scam Awareness & Platform Transparency */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E7E3DA] rounded-2xl p-4 sm:p-5 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0F766E]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t('Verify .gov.np Domain', 'डोमेन पहिचान गर्नुहोस्')}</span>
            </div>
            <p className="text-xs sm:text-sm text-[#526273] leading-relaxed">
              {t(
                'Official Nepal government portals always end in .gov.np. Avoid unverified look-alike links shared on messaging apps.',
                'नेपाल सरकारका आधिकारिक वेबसाइट सधैं .gov.np बाट अन्त्य हुन्छन्। शंकास्पद लिङ्कमा व्यक्तिगत विवरण नहाल्नुहोस्।'
              )}
            </p>
          </div>

          <div className="bg-white border border-[#E7E3DA] rounded-2xl p-4 sm:p-5 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#E66A42]">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>{t('Never Share OTP or Passwords', 'OTP र पासवर्ड सुरक्षित राख्नुहोस्')}</span>
            </div>
            <p className="text-xs sm:text-sm text-[#526273] leading-relaxed">
              {t(
                'Neither government offices nor NagrikSewa will ever ask for your bank PIN, eSewa MPIN, or OTP over phone calls.',
                'कुनै पनि सरकारी कार्यालय वा नागरिक सेवाले फोन गरेर तपाईंको बैंक पिन, eSewa पासवर्ड वा OTP कहिल्यै माग्दैन।'
              )}
            </p>
          </div>

          <div className="bg-[#102A43] text-white rounded-2xl p-4 sm:p-5 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#D6A84B]">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>{t('Independent Private Platform', 'स्वतन्त्र निजी प्लेटफर्म स्पष्टता')}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {t(
                'NagrikSewa.com is a private digital citizen assistance platform and is NOT an official Government of Nepal agency.',
                'NagrikSewa.com एक स्वतन्त्र निजी डिजिटल नागरिक सहयोग प्लेटफर्म हो। यो नेपाल सरकारको आधिकारिक निकाय होइन।'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Portal Quick Preview & Safety Modal */}
      <HomeOnePageModal
        open={Boolean(selectedPortal)}
        onClose={() => setSelectedPortal(null)}
        title={selectedPortal ? (lang === 'ne' ? selectedPortal.orgNe : selectedPortal.orgEn) : ''}
        subtitle={selectedPortal?.domain || ''}
        size="md"
      >
        {selectedPortal && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E7E3DA] space-y-1.5">
              <div className="text-xs font-bold text-[#0F766E] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Official Government Portal', 'नेपाल सरकारको आधिकारिक पोर्टल')}</span>
              </div>
              <div className="text-sm text-[#172B3A]">
                {lang === 'ne' ? selectedPortal.purposeNe : selectedPortal.purposeEn}
              </div>
              <div className="text-xs font-mono-tabular text-[#1769AA] pt-1">{selectedPortal.url}</div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedPortal(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E7E3DA] text-xs font-bold text-[#172B3A]"
              >
                {t('Close', 'बन्द गर्नुहोस्')}
              </button>
              <a
                href={selectedPortal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1769AA] text-white text-xs sm:text-sm font-bold"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>{t('Proceed to Official Website', 'आधिकारिक वेबसाइटमा जानुहोस्')}</span>
              </a>
            </div>
          </div>
        )}
      </HomeOnePageModal>
    </section>
  );
}
