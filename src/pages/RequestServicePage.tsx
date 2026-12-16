import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  IndianRupee,
  MapPin,
  Phone,
  ShieldCheck,
  Upload,
  User,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import {
  getNagarikCategory,
  NAGARIK_DOCUMENT_CATEGORIES,
  type NagarikDocumentCategory,
} from '../lib/nagarikDocuments';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export function RequestServicePage() {
  const { t } = useLanguage();
  const { authFetch, profile } = useAuth();
  const { services, siteSettings } = useData();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const applyFormRef = useRef<HTMLFormElement | null>(null);

  const presetServiceSlug = searchParams.get('service') || '';
  const presetDocCode = searchParams.get('docCode') || '';
  const presetDocType = searchParams.get('docType') || '';
  const presetAssistCode = searchParams.get('type') || '';

  const matchedSvc = services.find((s) => s.slug === presetServiceSlug);
  const matchedNagarik: NagarikDocumentCategory | null = useMemo(() => {
    if (presetDocCode) return getNagarikCategory(presetDocCode);
    if (presetDocType) {
      const lower = presetDocType.toLowerCase();
      return (
        NAGARIK_DOCUMENT_CATEGORIES.find(
          (c) =>
            c.nameEn.toLowerCase() === lower ||
            c.nameEn.toLowerCase().includes(lower) ||
            lower.includes(c.code.replace('_', ' '))
        ) || null
      );
    }
    return null;
  }, [presetDocCode, presetDocType]);

  const [selectionKey, setSelectionKey] = useState<string>(() => {
    if (presetDocCode) return `doc:${getNagarikCategory(presetDocCode).code}`;
    if (matchedSvc) return `svc:${matchedSvc.id}`;
    return `doc:${NAGARIK_DOCUMENT_CATEGORIES[0].code}`;
  });

  const [serviceTitle, setServiceTitle] = useState(() => {
    if (presetDocCode) {
      const cat = getNagarikCategory(presetDocCode);
      return presetDocType || cat.nameEn;
    }
    if (matchedSvc) return matchedSvc.titleEn;
    if (presetDocType) return presetDocType;
    return NAGARIK_DOCUMENT_CATEGORIES[0].nameEn;
  });

  const [applicantName, setApplicantName] = useState(profile?.fullName || '');
  const [applicantPhone, setApplicantPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [notes, setNotes] = useState('');
  const [consentGiven, setConsentGiven] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  const cleanHelpPhone = useMemo(
    () => (siteSettings.phone || '+977-01-5970000').replace(/[^\d+]/g, ''),
    [siteSettings.phone]
  );

  useEffect(() => {
    if (presetDocCode) {
      const cat = getNagarikCategory(presetDocCode);
      setSelectionKey(`doc:${cat.code}`);
      setServiceTitle(presetDocType || t(cat.nameEn, cat.nameNe));
      return;
    }
    if (presetServiceSlug && services.length > 0) {
      const found = services.find((s) => s.slug === presetServiceSlug);
      if (found) {
        setSelectionKey(`svc:${found.id}`);
        setServiceTitle(t(found.titleEn, found.titleNe));
      }
    }
  }, [presetDocCode, presetDocType, presetServiceSlug, services, t]);

  useEffect(() => {
    if (
      location.hash === '#apply-form' ||
      Boolean(presetDocCode || presetServiceSlug || presetDocType || presetAssistCode)
    ) {
      const timer = window.setTimeout(() => {
        applyFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash, presetDocCode, presetServiceSlug, presetDocType, presetAssistCode]);

  useEffect(() => {
    if (profile) {
      if (!applicantName && profile.fullName) setApplicantName(profile.fullName);
      if (!applicantPhone && profile.phone) setApplicantPhone(profile.phone);
      if (!address && profile.address) setAddress(profile.address);
    }
  }, [profile]);

  const activeDocCat = useMemo<NagarikDocumentCategory | null>(() => {
    if (selectionKey.startsWith('doc:')) {
      return getNagarikCategory(selectionKey.slice(4));
    }
    return matchedNagarik;
  }, [selectionKey, matchedNagarik]);

  const selectedServiceObj = useMemo(() => {
    if (selectionKey.startsWith('svc:')) {
      const id = selectionKey.slice(4);
      return services.find((s) => String(s.id) === id) || null;
    }
    return null;
  }, [selectionKey, services]);

  const handleSelectOption = (val: string) => {
    setSelectionKey(val);
    if (val.startsWith('doc:')) {
      const cat = getNagarikCategory(val.slice(4));
      setServiceTitle(t(cat.nameEn, cat.nameNe));
    } else if (val.startsWith('svc:')) {
      const found = services.find((s) => String(s.id) === val.slice(4));
      if (found) setServiceTitle(t(found.titleEn, found.titleNe));
    } else {
      setServiceTitle('');
    }
  };

  // Showcase card data combining Nagarik category or DB Service
  const showcase = useMemo(() => {
    const defaultYt = getSafeUrl(siteSettings.defaultYoutubeUrl) || 'https://www.youtube.com/@nagriksewaonline';
    if (activeDocCat) {
      return {
        photoUrl: activeDocCat.photoUrl,
        badge: activeDocCat.badgeText,
        title: t(activeDocCat.nameEn, activeDocCat.nameNe),
        subtitle: t(activeDocCat.hintEn, activeDocCat.hintNe),
        office: t(activeDocCat.officeEn, activeDocCat.officeNe),
        feeText: t(activeDocCat.feeLabelEn, activeDocCat.feeLabelNe),
        youtubeUrl: getSafeUrl(activeDocCat.youtubeUrl) || defaultYt,
        officialUrl: getSafeUrl(activeDocCat.officialUrl) || 'https://nagarikapp.gov.np/',
      };
    }
    if (selectedServiceObj) {
      return {
        photoUrl:
          getSafeUrl(selectedServiceObj.imageUrl) ||
          '/src/assets/images/document_assistance_center_1796396251172.jpg',
        badge: 'CITIZEN SERVICE',
        title: t(selectedServiceObj.titleEn, selectedServiceObj.titleNe),
        subtitle: t(selectedServiceObj.summaryEn, selectedServiceObj.summaryNe),
        office: t(selectedServiceObj.authorityEn, selectedServiceObj.authorityNe),
        feeText:
          selectedServiceObj.assistanceFeeNpr > 0
            ? `${t('Assistance Fee:', 'सहायता शुल्क:')} NPR ${selectedServiceObj.assistanceFeeNpr}`
            : t('Free Guidance / Standard Office Fee', 'निःशुल्क मार्गदर्शन / सरकारी दस्तुर अनुसार'),
        youtubeUrl: getSafeUrl(selectedServiceObj.youtubeUrl) || defaultYt,
        officialUrl: getSafeUrl(selectedServiceObj.officialUrl) || 'https://nagarikapp.gov.np/',
      };
    }
    return {
      photoUrl: '/src/assets/images/document_assistance_center_1796396251172.jpg',
      badge: 'NAGRIKSEWA DESK',
      title: serviceTitle || t('Custom Citizen Service Assistance', 'अन्य नागरिक सेवा सहायता'),
      subtitle: t(
        'Direct guidance, form preparation, and document support across all 77 districts of Nepal.',
        'नेपालका ७७ वटै जिल्लाका सरकारी तथा निजी कागजात र अनलाइन फारम सहायता सेवा।'
      ),
      office: t('NagrikSewa Document Assistance Desk', 'नागरिक सेवा सहायता केन्द्र'),
      feeText: t('Standard Assistance Fee: NPR 150–300', 'सामान्य सहायता शुल्क: रु. १५०–३००'),
      youtubeUrl: defaultYt,
      officialUrl: 'https://nagarikapp.gov.np/',
    };
  }, [activeDocCat, selectedServiceObj, serviceTitle, siteSettings.defaultYoutubeUrl, t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!applicantName.trim() || !applicantPhone.trim() || !address.trim()) {
      setError(
        t(
          'Please enter your Name, Phone Number, and Address.',
          'कृपया आफ्नो पूरा नाम, फोन नम्बर र ठेगाना भर्नुहोस्।'
        )
      );
      return;
    }
    if (!serviceTitle.trim()) {
      setError(
        t(
          'Please choose or enter which service or document you need.',
          'कृपया कुन सेवा वा कागजात चाहिन्छ छान्नुहोस् वा लेख्नुहोस्।'
        )
      );
      return;
    }
    if (!consentGiven) {
      setError(t('Please confirm the privacy consent checkbox.', 'कृपया गोपनीयता सहमति बाकसमा चिन्ह लगाउनुहोस्।'));
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (selectedServiceObj) formData.append('serviceId', String(selectedServiceObj.id));
      formData.append(
        'serviceType',
        presetAssistCode || (activeDocCat || presetDocType ? 'document_preparation' : 'service_guidance')
      );
      formData.append('serviceTitle', serviceTitle.trim());
      formData.append('applicantName', applicantName.trim());
      formData.append('applicantPhone', applicantPhone.trim());
      if (profile?.email) formData.append('applicantEmail', profile.email);
      formData.append('address', address.trim());
      if (notes.trim()) formData.append('description', notes.trim());
      formData.append('consentGiven', 'true');
      files.forEach((f) => formData.append('files', f));

      const res = await authFetch('/api/requests', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }
      setCreatedRef(data.referenceNo);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdRef) {
    return (
      <div className="bg-[#EEF2F7] min-h-[70vh] py-12 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white border-2 border-[#159447]/40 rounded-2xl p-8 text-center space-y-4 shadow-md">
            <CheckCircle2 className="w-14 h-14 text-[#159447] mx-auto" aria-hidden="true" />
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B]">
              {t('Application Submitted Successfully!', 'तपाईंको सेवा आवेदन सफल भयो!')}
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              {t(
                'Our NagrikSewa specialist will call you shortly. Save your reference number below to track status anytime.',
                'नागरिक सेवाका प्रतिनिधिले तपाईंलाई छिट्टै फोन गर्नुहुनेछ। स्थिति हेर्न यो सन्दर्भ नम्बर सुरक्षित राख्नुहोस्।'
              )}
            </p>
            <div className="bg-[#F5F8FC] border-2 border-[#159447]/40 rounded-xl py-3.5 px-5 font-mono-tabular font-black text-2xl text-[#0B2D6B]">
              {createdRef}
            </div>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                to={`/track-request?ref=${createdRef}`}
                className="px-5 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-extrabold text-sm transition-colors"
              >
                {t('Track This Request', 'अनुरोध ट्र्याक गर्नुहोस्')}
              </Link>
              <a
                href={`tel:${cleanHelpPhone}`}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>{t('Call NagrikSewa Now', 'सिधै फोन गर्नुहोस्')}</span>
              </a>
              {profile && (
                <Link
                  to="/dashboard/requests"
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2D6B] font-extrabold text-sm transition-colors"
                >
                  {t('Open My Dashboard', 'मेरो ड्यासबोर्ड')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#EEF2F7] min-h-screen py-8 sm:py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <SeoHead
          title={t('Quick Service Apply — NagrikSewa', 'सजिलो सेवा आवेदन फारम — नागरिक सेवा')}
          description="Apply in 30 seconds using just your Name, Phone Number, and Address on NagrikSewa.com."
        />

        {/* Top Header */}
        <div className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white rounded-2xl p-6 sm:p-8 shadow-lg border-b-4 border-[#FACC15] space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#FACC15]">
            <ShieldCheck className="w-4 h-4 text-[#68D391]" aria-hidden="true" />
            <span>{t('Fast 30-Second Citizen Apply', '३० सेकेन्डमा सजिलो सेवा आवेदन')}</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl leading-tight">
            {t('Apply Now — Just Name, Phone & Address', 'अहिले आवेदन दिनुहोस् — नाम, फोन नम्बर र ठेगाना मात्र')}
          </h1>
          <p className="text-sm sm:text-base text-white/90">
            {t(
              'Review the service fee, YouTube guide, and official portal below, then submit your Name, Phone Number, and Address.',
              'तल सेवाको शुल्क, युट्युब गाइड र सरकारी वेबसाइट हेरेर आफ्नो नाम, फोन नम्बर र ठेगाना पठाउनुहोस्।'
            )}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <a
              href={`tel:${cleanHelpPhone}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#111827] font-black text-sm shadow-md transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>
                {t(`Call NagrikSewa · ${siteSettings.phone}`, `फोन गर्नुहोस् · ${siteSettings.phone}`)}
              </span>
            </a>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-sm transition-colors"
            >
              <span>{t('Browse All Service & Booking', 'सबै सेवा तथा बुकिङ हेर्नुहोस्')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Graphical Picture + Text Showcase Card with Fee, YouTube & Official Website */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 relative h-56 md:h-auto min-h-[220px] bg-[#0B2D6B]">
            <SafeImage
              src={showcase.photoUrl}
              alt={showcase.title}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D6B]/85 via-[#0B2D6B]/20 to-transparent" />
            <div className="absolute top-3 left-3">
              <span className="px-3 py-1 rounded-lg bg-[#EA580C] text-white text-xs font-extrabold tracking-wide shadow-md">
                {showcase.badge}
              </span>
            </div>
            <div className="absolute bottom-3 left-3 right-3 text-white">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15]">
                <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{showcase.office}</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-[#159447]">
                {t('Selected Citizen Service & Official Guide', 'छानिएको नागरिक सेवा र आधिकारिक जानकारी')}
              </div>
              <h2 className="font-display font-black text-xl sm:text-2xl text-[#0B2D6B] leading-snug">
                {showcase.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {showcase.subtitle}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF7ED] border border-[#EA580C]/40 text-[#C2410C] text-xs sm:text-sm font-extrabold">
                  <IndianRupee className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{showcase.feeText}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-200">
              {showcase.youtubeUrl && (
                <a
                  href={showcase.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-xs sm:text-sm transition-colors"
                >
                  <Youtube className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Watch YouTube Guide', 'युट्युब भिडियो हेर्नुहोस्')}</span>
                </a>
              )}
              {showcase.officialUrl && (
                <a
                  href={showcase.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-bold text-xs sm:text-sm transition-colors"
                >
                  <Globe className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                  <span>{t('Official Gov Website', 'सरकारी वेबसाइट खोल्नुहोस्')}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Simple 30-Second Application Form (Name, Phone, Address) */}
        <form
          id="apply-form"
          ref={applyFormRef}
          onSubmit={handleSubmit}
          className="scroll-mt-20 bg-white border-2 border-[#C9A45C]/60 rounded-2xl shadow-xl p-5 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E7E3DA]">
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-[#159447]">
                {t('Direct Application Form · Step-by-Step', 'सिधै अनलाइन आवेदन फारम')}
              </div>
              <h2 className="font-display font-black text-lg sm:text-xl text-[#0B2D6B]">
                {t('Complete Your Request in 30 Seconds', '३० सेकेन्डमा आवेदन पूरा गर्नुहोस्')}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F8F6F0] border border-[#C9A45C]/60 text-xs font-black text-[#10243A]">
              <ShieldCheck className="w-4 h-4 text-[#167B62]" aria-hidden="true" />
              <span>{t('Private & Verified', 'सुरक्षित र गोप्य')}</span>
            </span>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="citizen-service-select" className="block text-sm sm:text-base font-black text-[#0B2D6B] mb-2">
              {t('1. Select Citizen Service / Document', '१. कुन सेवा वा कागजात चाहिन्छ?')}
            </label>
            <select
              id="citizen-service-select"
              value={selectionKey}
              onChange={(e) => handleSelectOption(e.target.value)}
              className="w-full bg-[#F5F8FC] border-2 border-[#0B2D6B]/25 rounded-xl px-3.5 py-3 text-sm sm:text-base font-bold text-[#0B2D6B] focus:outline-none focus:border-[#2385D1] focus:bg-white transition-colors"
            >
              <optgroup label={t('Official Nepal Citizen Services (Nagarik App)', 'आधिकारिक नागरिक सेवा (नागरिक एप सूची)')}>
                {NAGARIK_DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat.code} value={`doc:${cat.code}`}>
                    {t(cat.nameEn, cat.nameNe)} ({cat.badgeText})
                  </option>
                ))}
              </optgroup>
              {services.length > 0 && (
                <optgroup label={t('Additional Service Guides', 'थप सेवा निर्देशिका')}>
                  {services.map((s) => (
                    <option key={s.id} value={`svc:${s.id}`}>
                      {t(s.titleEn, s.titleNe)}
                      {s.assistanceFeeNpr > 0 ? ` (NPR ${s.assistanceFeeNpr})` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              <option value="custom">{t('Other / Custom Citizen Service', 'अन्य / विशेष सेवा')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-extrabold text-[#0B2D6B] mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#2385D1]" aria-hidden="true" />
                <span>{t('Service Name / Work Needed *', 'सेवाको नाम / कामको शीर्षक *')}</span>
              </span>
            </label>
            <input
              required
              type="text"
              value={serviceTitle}
              onChange={(e) => setServiceTitle(e.target.value)}
              placeholder={t(
                'e.g. Citizenship, Passport, Driving License, PAN, Lalpurja, Police Report...',
                'जस्तै: नागरिकता, पासपोर्ट, लाइसेन्स, प्यान कार्ड, लालपुर्जा, पुलिस रिपोर्ट...'
              )}
              className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl px-4 py-3 text-sm sm:text-base font-semibold text-[#102A43] focus:outline-none focus:border-[#2385D1]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-extrabold text-[#0B2D6B] mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                  <span>{t('2. Your Full Name *', '२. तपाईंको पूरा नाम *')}</span>
                </span>
              </label>
              <input
                required
                type="text"
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder={t('Enter your full name', 'तपाईंको पूरा नाम लेख्नुहोस्')}
                className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl px-4 py-3 text-sm sm:text-base text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold text-[#0B2D6B] mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  <span>{t('3. Mobile / Phone Number *', '३. मोबाइल / फोन नम्बर *')}</span>
                </span>
              </label>
              <input
                required
                type="tel"
                value={applicantPhone}
                onChange={(e) => setApplicantPhone(e.target.value)}
                placeholder={t('e.g. 98XXXXXXXX', 'जस्तै: 98XXXXXXXX')}
                className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl px-4 py-3 text-sm sm:text-base font-mono-tabular text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-extrabold text-[#0B2D6B] mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                <span>{t('4. Full Address *', '४. पूरा ठेगाना *')}</span>
              </span>
            </label>
            <input
              required
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t(
                'District, Municipality/Rural Municipality, Ward & Tole (e.g. Malangwa-10, Sarlahi)',
                'जिल्ला, नगरपालिका/गाउँपालिका, वडा र टोल (जस्तै: मलंगवा-१०, सर्लाही)'
              )}
              className="w-full bg-[#F5F8FC] border-2 border-slate-200 rounded-xl px-4 py-3 text-sm sm:text-base text-[#102A43] focus:outline-none focus:border-[#2385D1]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              {t('Optional Note / Document Upload (If Available)', 'थप विवरण वा कागजात अपलोड (ऐच्छिक)')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('Optional short note...', 'कुनै छोटो सन्देश भए लेख्नुहोस्...')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
              <label className="flex items-center gap-2 px-3.5 py-2.5 bg-[#F5F8FC] border-2 border-dashed border-[#2385D1]/50 rounded-xl cursor-pointer hover:bg-white text-xs sm:text-sm font-bold text-[#0B2D6B]">
                <Upload className="w-4 h-4 text-[#2385D1] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {files.length > 0
                    ? `${files.length} file(s) attached`
                    : t('Attach Photo / Document (Optional)', 'फोटो वा कागजात थप्नुहोस् (ऐच्छिक)')}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 cursor-pointer bg-[#F5F8FC] p-3.5 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 rounded border-slate-300 accent-[#159447]"
            />
            <span>
              {t(
                'I consent for NagrikSewa team to contact me on my phone number and assist privately with my request.',
                'नागरिक सेवा टोलीले मेरो फोन नम्बरमा सम्पर्क गरी गोप्य रूपमा सेवा सहायता प्रदान गर्न सहमति दिन्छु।'
              )}
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#D97706] hover:from-[#C2410C] hover:to-[#B45309] text-white font-black text-base sm:text-lg shadow-lg transition-all active:scale-[0.99] disabled:opacity-60"
          >
            <span>
              {submitting
                ? t('Submitting Application...', 'आवेदन पठाउँदैछ...')
                : t('Apply Now & Get Callback / Reference No.', 'अहिले आवेदन पठाउनुहोस्')}
            </span>
            <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
