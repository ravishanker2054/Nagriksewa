import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  Car,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  FolderLock,
  Globe,
  GraduationCap,
  HeartPulse,
  IdCard,
  Landmark,
  MapPin,
  Newspaper,
  Phone,
  Plane,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Vote,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import {
  getNagarikCategory,
  NAGARIK_DOCUMENT_CATEGORIES,
  NAGARIK_GROUPS,
  type NagarikDocumentCategory,
  type NagarikGroupKey,
} from '../lib/nagarikDocuments';
import type { CitizenVaultDoc } from '../components/CitizenDocumentWallet';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

interface ServicesCatalogPageProps {
  presetCategorySlug?: string;
  pageTitleEn?: string;
  pageTitleNe?: string;
  pageSubtitleEn?: string;
  pageSubtitleNe?: string;
}

type DocGroupFilter = 'all' | NagarikGroupKey;

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  flight_ticket: Plane,
  gov_bill_payment: Landmark,
  citizenship: IdCard,
  national_id: ShieldCheck,
  passport: Plane,
  voter_id: Vote,
  driving_license: Car,
  bluebook: CreditCard,
  lalpurja: MapPin,
  pan_card: Landmark,
  social_funds: Building2,
  epf_sanchayakosh: Building2,
  cit_nlk: Landmark,
  academic_slc: GraduationCap,
  academic_plus2: Award,
  academic_higher: GraduationCap,
  police_clearance: BadgeCheck,
  health_welfare_id: HeartPulse,
  vital_registration: UserCheck,
  utilities_bills: Zap,
  foreign_noc: Plane,
  press_pass: Newspaper,
  other: FileCheck2,
};

function getCategoryIcon(code: string): React.ComponentType<{ className?: string }> {
  return ICON_MAP[code] || FileCheck2;
}

function mapSlugToGroup(slug?: string): DocGroupFilter {
  if (!slug || slug === 'all') return 'all';
  if (slug === 'service_booking' || slug === 'service-booking' || slug === 'flights' || slug === 'gov-billing') {
    return 'service_booking';
  }
  if (slug === 'identity' || slug === 'citizen-documents') return 'identity';
  if (slug === 'transport_land' || slug === 'transport-license' || slug === 'land-property') return 'transport_land';
  if (slug === 'finance' || slug === 'business-tax' || slug === 'tax-finance' || slug === 'company-business') {
    return 'finance';
  }
  if (slug === 'academic' || slug === 'education') return 'academic';
  if (slug === 'utilities_local' || slug === 'local-ward' || slug === 'agriculture') return 'utilities_local';
  if (slug === 'civil' || slug === 'foreign-noc' || slug === 'health-welfare' || slug === 'legal') return 'civil';
  return 'all';
}

export function ServicesCatalogPage({
  presetCategorySlug,
  pageTitleEn = 'Our Citizen Services & Document Vault',
  pageTitleNe = 'नागरिक सेवा र सुरक्षित कागजात भण्डार',
  pageSubtitleEn = 'Browse Citizen & Local Services Across Nepal — Upload Documents Securely or Apply Directly',
  pageSubtitleNe = 'नेपालभरका नागरिक तथा स्थानीय सेवाहरू — कागजात सुरक्षित अपलोड वा सिधै आवेदन दिनुहोस्',
}: ServicesCatalogPageProps) {
  const { t } = useLanguage();
  const { user, authFetch } = useAuth();
  const { siteSettings } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [docGroupFilter, setDocGroupFilter] = useState<DocGroupFilter>(() =>
    mapSlugToGroup(searchParams.get('group') || presetCategorySlug || undefined)
  );
  const [query, setQuery] = useState(searchParams.get('q') || '');

  // Live Citizen Document Wallet sync + authenticated blob previews for uploaded images
  const [vaultDocs, setVaultDocs] = useState<CitizenVaultDoc[]>([]);
  const [vaultLoading, setVaultLoading] = useState(false);
  const [previewUrlsByDocId, setPreviewUrlsByDocId] = useState<Record<number, string>>({});
  const previewUrlsRef = useRef<Record<number, string>>({});

  // Selected Nagarik Document Category Modal
  const [activeDocCat, setActiveDocCat] = useState<NagarikDocumentCategory | null>(null);
  const [docForm, setDocForm] = useState({
    title: '',
    documentNumber: '',
    issuedDate: '',
    expiryDate: '',
    issuingAuthority: '',
    side: 'full',
    notes: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);
  const [showViewDocsModal, setShowViewDocsModal] = useState(false);

  const cleanHelpPhone = useMemo(
    () => (siteSettings.phone || '+977-01-5970000').replace(/[^\d+]/g, ''),
    [siteSettings.phone]
  );

  const revokeAllPreviews = useCallback(() => {
    Object.values(previewUrlsRef.current).forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    });
    previewUrlsRef.current = {};
  }, []);

  useEffect(() => {
    return () => {
      revokeAllPreviews();
    };
  }, [revokeAllPreviews]);

  const loadVaultDocs = useCallback(async () => {
    if (!user) {
      revokeAllPreviews();
      setVaultDocs([]);
      setPreviewUrlsByDocId({});
      return;
    }
    setVaultLoading(true);
    try {
      const res = await authFetch('/api/citizen-documents');
      if (res.ok) {
        const data = await res.json();
        const docs: CitizenVaultDoc[] = Array.isArray(data.documents) ? data.documents : [];
        setVaultDocs(docs);

        // Fetch authenticated image previews for uploaded image files
        const nextMap: Record<number, string> = {};
        const imageDocs = docs.filter((d) => d.mimeType && d.mimeType.toLowerCase().startsWith('image/'));
        await Promise.all(
          imageDocs.map(async (d) => {
            try {
              const fileRes = await authFetch(`/api/citizen-documents/${d.id}/download`);
              if (!fileRes.ok) return;
              const blob = await fileRes.blob();
              nextMap[d.id] = URL.createObjectURL(blob);
            } catch {
              // ignore individual preview failure
            }
          })
        );

        revokeAllPreviews();
        previewUrlsRef.current = nextMap;
        setPreviewUrlsByDocId(nextMap);
      }
    } catch {
      // Ignore silent network glitches
    } finally {
      setVaultLoading(false);
    }
  }, [user, authFetch, revokeAllPreviews]);

  useEffect(() => {
    loadVaultDocs();
  }, [loadVaultDocs]);

  useEffect(() => {
    const groupFromUrl = searchParams.get('group');
    setDocGroupFilter(mapSlugToGroup(groupFromUrl || presetCategorySlug || undefined));
    const qFromUrl = searchParams.get('q');
    if (qFromUrl !== null) {
      setQuery(qFromUrl);
    }
  }, [presetCategorySlug, searchParams]);

  const docsByCategory = useMemo(() => {
    const map: Record<string, CitizenVaultDoc[]> = {};
    for (const doc of vaultDocs) {
      if (!map[doc.categoryCode]) map[doc.categoryCode] = [];
      map[doc.categoryCode].push(doc);
    }
    return map;
  }, [vaultDocs]);

  const filteredDocCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NAGARIK_DOCUMENT_CATEGORIES.filter((cat) => {
      if (docGroupFilter !== 'all' && cat.group !== docGroupFilter) return false;
      if (!q) return true;
      return `${cat.nameEn} ${cat.nameNe} ${cat.hintEn} ${cat.hintNe} ${cat.officeEn} ${cat.officeNe} ${cat.badgeText} ${cat.code}`
        .toLowerCase()
        .includes(q);
    });
  }, [docGroupFilter, query]);

  const handleGroupChange = (groupKey: DocGroupFilter) => {
    setDocGroupFilter(groupKey);
    const next = new URLSearchParams(searchParams);
    if (groupKey === 'all') {
      if (presetCategorySlug) next.set('group', 'all');
      else next.delete('group');
    } else {
      next.set('group', groupKey);
    }
    setSearchParams(next, { replace: true });
  };

  const openDocumentModal = (cat: NagarikDocumentCategory) => {
    setActiveDocCat(cat);
    setModalError(null);
    setModalSuccess(null);
    setSelectedFile(null);
    setDocForm({
      title: t(cat.nameEn, cat.nameNe),
      documentNumber: '',
      issuedDate: '',
      expiryDate: '',
      issuingAuthority: t(cat.officeEn, cat.officeNe),
      side: 'full',
      notes: '',
    });
  };

  const handleUploadVaultDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDocCat || !user) return;
    setModalError(null);
    setModalSuccess(null);

    if (!selectedFile) {
      setModalError(t('Please choose a document image or PDF file.', 'कृपया कागजातको फोटो वा PDF फाइल छान्नुहोस्।'));
      return;
    }

    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('categoryCode', activeDocCat.code);
      fd.append('title', docForm.title.trim() || t(activeDocCat.nameEn, activeDocCat.nameNe));
      fd.append('documentNumber', docForm.documentNumber.trim());
      fd.append('issuedDate', docForm.issuedDate.trim());
      fd.append('expiryDate', docForm.expiryDate.trim());
      fd.append('issuingAuthority', docForm.issuingAuthority.trim());
      fd.append('side', docForm.side);
      fd.append('notes', docForm.notes.trim());
      fd.append('file', selectedFile);

      const res = await authFetch('/api/citizen-documents', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModalError(data.error || t('Upload failed. Please try again.', 'अपलोड असफल भयो।'));
        return;
      }

      await loadVaultDocs();
      setSelectedFile(null);
      setDocForm((prev) => ({
        ...prev,
        documentNumber: '',
        issuedDate: '',
        expiryDate: '',
        notes: '',
      }));
      setModalSuccess(
        t(
          'Uploaded and displayed on your Citizen Service card!',
          'कागजात अपलोड भई सेवा कार्डमा सफलतापूर्वक देखाइएको छ!'
        )
      );
    } catch {
      setModalError(t('Network error while uploading.', 'नेटवर्क त्रुटि भयो।'));
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteVaultDoc = async (docId: number) => {
    const res = await authFetch(`/api/citizen-documents/${docId}`, { method: 'DELETE' });
    if (res.ok) {
      await loadVaultDocs();
      setModalSuccess(t('Document removed.', 'कागजात हटाइयो।'));
    }
  };

  const handleDownloadVaultDoc = async (doc: CitizenVaultDoc) => {
    const res = await authFetch(`/api/citizen-documents/${doc.id}/download`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeCategorySavedDocs = useMemo(() => {
    if (!activeDocCat) return [];
    return vaultDocs.filter((d) => d.categoryCode === activeDocCat.code);
  }, [vaultDocs, activeDocCat]);

  return (
    <div className="bg-[#F2F7FF] min-h-screen text-[#0B224B]">
      <SeoHead
        title={t(pageTitleEn, pageTitleNe)}
        description={t(pageSubtitleEn, pageSubtitleNe)}
      />

      {/* Atmospheric Sky-Blue Service & Booking Hero (Mockup 3 Design) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#BCE2FF] via-[#E5F3FF] to-[#F2F7FF] text-[#0B224B] border-b border-[#D2E6FA]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 w-80 h-80 rounded-full bg-white/50 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#0B224B]">
              <Link to="/" className="hover:underline text-[#0B224B]">
                {t('Home', 'गृहपृष्ठ')}
              </Link>
              <span className="text-[#5B708B]">/</span>
              <span>{t('Service & Booking', 'सेवा तथा बुकिङ')}</span>
            </div>

            <h1 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl leading-tight tracking-tight">
              <span className="text-[#0B224B]">{t('Service & Booking - ', 'सेवा र बुकिङ - ')}</span>
              <span className="text-[#0066FF]">{t('Citizen Services, ', 'नागरिक सेवा, ')}</span>
              <span className="text-[#13A529]">{t('Flights & Gov Bills', 'हवाई टिकट र सरकारी बिल')}</span>
            </h1>

            {/* Highlighted Vault Card with Royal Blue Header & Clean White Body */}
            <div className="bg-white rounded-3xl overflow-hidden border border-[#B5D6FF] shadow-[0_12px_30px_rgba(11,45,107,0.1)]">
              <div className="bg-gradient-to-r from-[#0058E6] via-[#0B74FF] to-[#1D8FFF] text-white px-5 py-3 flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('NagrikSewa Document Vault & Instant Service', 'नागरिक सेवा सुरक्षित कागजात तथा तुरुन्त सेवा')}</span>
              </div>
              <div className="px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-4">
                <span className="w-14 h-14 rounded-2xl bg-[#EBF4FF] border border-[#C6DDF9] text-[#0066FF] flex items-center justify-center shrink-0">
                  <FolderLock className="w-7 h-7" aria-hidden="true" />
                </span>
                <p className="font-display font-bold text-base sm:text-xl leading-snug text-[#0B224B]">
                  {t(
                    'Upload & secure your documents, apply for any remaining service, or call us directly!',
                    'आफ्नो कागजात अपलोड गर्नुहोस्, सुरक्षित राख्नुहोस्, र बाँकी कागजातको लागि आवेदन दिनुहोस् वा हामीलाई फोन गर्नुहोस्!'
                  )}
                </p>
              </div>
            </div>

            {/* 3 Glossy Pill-Rounded Gradient Buttons with White Icon Box & Circular Chevron */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <Link
                to="/request-service#apply-form"
                className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#8A2BE2] via-[#7B1FA2] to-[#5B21B6] hover:brightness-105 text-white font-extrabold text-base shadow-[0_8px_20px_rgba(91,33,182,0.28)] border-2 border-white/70 transition-all"
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-[#6D28D9]" aria-hidden="true" />
                  </span>
                  <span className="truncate">{t('Apply Now', 'अहिले आवेदन दिनुहोस्')}</span>
                </span>
                <span className="w-7 h-7 rounded-full bg-white text-[#6D28D9] flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </Link>

              <a
                href={`tel:${cleanHelpPhone}`}
                className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#FFD000] via-[#FFC400] to-[#F59E0B] hover:brightness-105 text-[#0B224B] font-extrabold text-base shadow-[0_8px_20px_rgba(245,158,11,0.3)] border-2 border-white/75 transition-all"
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-[#0B224B]" aria-hidden="true" />
                  </span>
                  <span className="font-mono-tabular truncate">{t(`Call Now · ${siteSettings.phone}`, `फोन · ${siteSettings.phone}`)}</span>
                </span>
                <span className="w-7 h-7 rounded-full bg-[#0B224B] text-white flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </a>

              <button
                type="button"
                onClick={() => setShowViewDocsModal(true)}
                className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#00A6FF] via-[#0088F5] to-[#005CE6] hover:brightness-105 text-white font-extrabold text-base shadow-[0_8px_20px_rgba(0,102,255,0.28)] border-2 border-white/70 transition-all text-left"
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                    <Eye className="w-5 h-5 text-[#0066FF]" aria-hidden="true" />
                  </span>
                  <span className="truncate">
                    {user
                      ? t(`View Your Documents (${vaultDocs.length})`, `तपाईंको कागजात (${vaultDocs.length})`)
                      : t('View Your Documents', 'तपाईंको कागजात हेर्नुहोस्')}
                  </span>
                </span>
                <span className="w-7 h-7 rounded-full bg-white text-[#0066FF] flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 shadow-[0_10px_28px_rgba(11,45,107,0.08)] text-[#0B224B] border border-[#D4E6FA]">
            <div className="relative">
              <Search
                className="w-6 h-6 text-[#0B224B] absolute left-4 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  'Search Flight Ticket, Government Bill, Citizenship, NID, Passport, Driving License, Bluebook, Lalpurja, PAN...',
                  'हवाई टिकट, सरकारी बिल, नागरिकता, NID, राहदानी, लाइसेन्स, ब्लुबुक, लालपुर्जा वा प्यान सेवा खोज्नुहोस्...'
                )}
                className="w-full bg-[#F7FAFF] border border-[#DCE9F9] rounded-xl pl-13 pr-4 py-3.5 text-base sm:text-lg font-bold focus:outline-none focus:border-[#0066FF] focus:bg-white"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Compact Responsive Category Filter Buttons Inside Section */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {NAGARIK_GROUPS.map((grp) => {
              const active = docGroupFilter === grp.key;
              return (
                <button
                  key={grp.key}
                  type="button"
                  onClick={() => handleGroupChange(grp.key)}
                  className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-[13px] font-bold transition-all border flex items-center justify-center text-center leading-tight ${
                    active
                      ? 'bg-[#1877F2] text-white border-[#1877F2] shadow-sm'
                      : 'bg-[#F0F2F5] border-[#CED0D4] text-[#050505] hover:border-[#1877F2] hover:text-[#1877F2]'
                  }`}
                >
                  <span className="line-clamp-2">{t(grp.nameEn, grp.nameNe)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* All Picture-Rich Service & Booking Grid */}
        {filteredDocCategories.length === 0 ? (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-sm">
            <h2 className="font-display font-black text-xl text-[#0B2D6B]">
              {t('No matching services found', 'कुनै मिल्दो सेवा फेला परेन')}
            </h2>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  handleGroupChange('all');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2D6B] font-extrabold text-xs sm:text-sm transition-colors"
              >
                {t(
                  `Show All ${NAGARIK_DOCUMENT_CATEGORIES.length} Services`,
                  `सबै ${NAGARIK_DOCUMENT_CATEGORIES.length} सेवा देखाउनुहोस्`
                )}
              </button>
              <Link
                to="/request-service#apply-form"
                className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-xs sm:text-sm shadow-sm transition-colors"
              >
                {t('Apply Custom Service', 'अन्य सेवा आवेदन')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredDocCategories.map((cat) => {
              const Icon = getCategoryIcon(cat.code);
              const savedList = docsByCategory[cat.code] || [];
              const savedCount = savedList.length;
              const uploadedImageDoc = savedList.find((d) => previewUrlsByDocId[d.id]);
              const uploadedPreviewUrl = uploadedImageDoc ? previewUrlsByDocId[uploadedImageDoc.id] : '';
              const latestDoc = savedList[0];

              return (
                <article
                  key={cat.code}
                  className="bg-white border-2 border-slate-200 hover:border-[#2385D1] rounded-2xl shadow-md hover:shadow-xl transition-all overflow-hidden flex flex-col"
                >
                  <div className="flex flex-col flex-1">
                    {/* Graphical Picture Area (shows uploaded document image if present, else official service picture) */}
                    <div className="relative h-48 sm:h-52 bg-[#0B2D6B] overflow-hidden border-b border-slate-200 shrink-0">
                      {uploadedPreviewUrl ? (
                        <img
                          src={uploadedPreviewUrl}
                          alt={uploadedImageDoc?.title || t(cat.nameEn, cat.nameNe)}
                          className="w-full h-full object-cover object-center"
                        />
                      ) : (
                        <SafeImage
                          src={cat.photoUrl}
                          alt={t(cat.nameEn, cat.nameNe)}
                          className="w-full h-full object-cover object-center"
                        />
                      )}

                      {/* Contrast Overlay for Crisp Readable Badges */}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D6B]/95 via-[#0B2D6B]/20 to-[#0B2D6B]/30" />

                      {/* Top Badges Row */}
                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B2D6B]/90 text-[#FACC15] text-xs font-black shadow-md border border-[#FACC15]/40">
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{cat.badgeText}</span>
                        </div>

                        {uploadedPreviewUrl ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#159447] text-white text-xs font-black shadow-md border border-white/25">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {t('Uploaded Preview', 'अपलोड फोटो')} ({savedCount})
                            </span>
                          </span>
                        ) : savedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B2D6B] text-[#FACC15] text-xs font-black shadow-md border border-[#FACC15]/40">
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {savedCount} {t('Uploaded', 'अपलोड')}
                            </span>
                          </span>
                        ) : null}
                      </div>

                      {/* Bottom Image Caption */}
                      <div className="absolute bottom-2.5 left-3 right-3 text-white">
                        {latestDoc && !uploadedPreviewUrl && (
                          <div className="mb-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/95 text-[#0B2D6B] text-[11px] font-extrabold shadow-sm max-w-full">
                            <FileText className="w-3.5 h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                            <span className="truncate">{latestDoc.fileName}</span>
                          </div>
                        )}
                        <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#FACC15] truncate">
                          {t(cat.officeEn, cat.officeNe)}
                        </div>
                        <div className="font-display font-black text-base sm:text-lg leading-snug line-clamp-1 drop-shadow-xs">
                          {cat.nameNe}
                        </div>
                      </div>
                    </div>

                    {/* Tightened Text Body */}
                    <div className="p-3.5 sm:p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h2 className="font-display font-black text-base sm:text-lg text-[#0B2D6B] leading-snug">
                          {t(cat.nameEn, cat.nameNe)}
                        </h2>
                        <p className="text-xs sm:text-[13px] text-slate-600 font-medium leading-snug line-clamp-2">
                          {t(cat.hintEn, cat.hintNe)}
                        </p>
                      </div>
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-1.5 text-xs font-bold text-[#102A43]">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF7ED] border border-[#EA580C]/40 text-[#C2410C] text-[11px] sm:text-xs font-black">
                          {t(cat.feeLabelEn, cat.feeLabelNe)}
                        </span>
                        <a
                          href={cat.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#159447] hover:underline text-xs font-black whitespace-nowrap"
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{t('Official Site', 'आधिकारिक पोर्टल')}</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Compact Card Footer */}
                  {cat.applyOnly ? (
                    <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[#F8FAFC] border-t border-slate-200">
                      <Link
                        to={`/request-service?docCode=${encodeURIComponent(cat.code)}&docType=${encodeURIComponent(cat.nameEn)}#apply-form`}
                        className="w-full min-h-[40px] inline-flex items-center justify-between gap-2 py-2 px-3.5 rounded-xl bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#D97706] hover:from-[#C2410C] hover:to-[#B45309] text-white font-black text-xs sm:text-sm shadow-md transition-all active:scale-[0.98]"
                      >
                        <span>{t('Apply Now', 'आवेदन दिनुहोस्')}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : (
                    <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[#F8FAFC] border-t border-slate-200 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openDocumentModal(cat)}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] hover:from-[#08214F] hover:to-[#1E40AF] text-white font-black text-xs sm:text-[13px] shadow-sm transition-all active:scale-[0.98]"
                      >
                        <Upload className="w-3.5 h-3.5 shrink-0 text-[#FACC15]" aria-hidden="true" />
                        <span className="truncate">{t('View / Add Doc', 'हेर्नुहोस् / थप्नुहोस्')}</span>
                      </button>

                      <Link
                        to={`/request-service?docCode=${encodeURIComponent(cat.code)}&docType=${encodeURIComponent(cat.nameEn)}#apply-form`}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#D97706] hover:from-[#C2410C] hover:to-[#B45309] text-white font-black text-xs sm:text-[13px] shadow-sm transition-all active:scale-[0.98]"
                      >
                        <span className="truncate">{t('Apply Now', 'आवेदन दिनुहोस्')}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Quick Assistance CTA */}
        <section className="bg-gradient-to-r from-[#0B2D6B] via-[#102A43] to-[#159447] text-white rounded-3xl p-6 sm:p-9 shadow-xl border-2 border-[#FACC15]/70 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#FACC15]">
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>{t('NagrikSewa Instant Assistance Desk', 'नागरिक सेवा तुरुन्त सहायता डेस्क')}</span>
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl leading-tight">
              {t(
                "Don't Have Your Document Ready? Apply Now or Call NagrikSewa!",
                'कागजात साथमा छैन वा कार्यालयको काम गराउनु छ? अहिले आवेदन दिनुहोस् वा सिधै फोन गर्नुहोस्!'
              )}
            </h2>
            <p className="text-sm sm:text-base text-slate-200 font-medium">
              {t(
                'Submit just your Name, Phone Number, and Address — our team will call you back and handle every document and office procedure for you.',
                'तपाईंको नाम, फोन नम्बर र ठेगाना मात्र पठाउनुहोस् — हाम्रो टोलीले तपाईंलाई फोन गरी सम्पूर्ण कागजात र कार्यालयको काम पूरा गर्नेछ।'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Link
              to="/request-service#apply-form"
              className="min-h-[44px] inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#D97706] hover:from-[#C2410C] hover:to-[#B45309] text-white font-black text-xs sm:text-sm shadow-lg transition-all"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('Apply Now', 'अहिले आवेदन दिनुहोस्')}</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>

            <a
              href={`tel:${cleanHelpPhone}`}
              className="min-h-[44px] inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#EAB308] hover:from-[#FEF08A] hover:to-[#FACC15] text-[#111827] font-black text-xs sm:text-sm shadow-lg transition-all"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-mono-tabular truncate">
                  {t(`Call · ${siteSettings.phone}`, `फोन · ${siteSettings.phone}`)}
                </span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setShowViewDocsModal(true)}
              className="min-h-[44px] inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#159447] to-[#0D9488] hover:from-[#166534] hover:to-[#0F766E] text-white font-black text-xs sm:text-sm shadow-lg border border-[#FACC15]/50 transition-all"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Eye className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span className="truncate">{t('View Your Documents', 'तपाईंको कागजात हेर्नुहोस्')}</span>
              </span>
              <FolderLock className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* INTERACTIVE NAGARIK DOCUMENT UPLOAD & VIEW MODAL */}
      {activeDocCat && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={t(activeDocCat.nameEn, activeDocCat.nameNe)}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border-2 border-[#0B2D6B]/30 my-auto max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#0B2D6B] via-[#102A43] to-[#159447] border-b-2 border-[#FACC15] p-5 text-white flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="text-[11px] font-mono-tabular font-extrabold uppercase tracking-wider text-[#FACC15]">
                  {activeDocCat.badgeText} · {t(activeDocCat.officeEn, activeDocCat.officeNe)}
                </div>
                <h2 className="font-display font-black text-xl sm:text-2xl mt-0.5">
                  {t(activeDocCat.nameEn, activeDocCat.nameNe)}
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 mt-1">
                  {t(activeDocCat.hintEn, activeDocCat.hintNe)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-extrabold">
                  <span className="px-2.5 py-1 rounded-md bg-black/30 text-[#FACC15]">
                    {t(activeDocCat.feeLabelEn, activeDocCat.feeLabelNe)}
                  </span>
                  <a
                    href={activeDocCat.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/20 hover:bg-white/30 text-white"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('Official Portal', 'सरकारी पोर्टल')}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <a
                    href={getSafeUrl(activeDocCat.youtubeUrl || siteSettings.defaultYoutubeUrl) || 'https://www.youtube.com/@nagriksewaonline'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Youtube className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('YouTube Guide', 'भिडियो गाइड')}</span>
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDocCat(null)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              {modalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm font-semibold text-red-700">
                  {modalError}
                </div>
              )}
              {modalSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-semibold text-[#159447]">
                  {modalSuccess}
                </div>
              )}

              {/* Saved documents list in this category with image previews */}
              {user && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-[#0B2D6B]">
                      {t('Your Uploaded Documents in This Category', 'यस श्रेणीमा अपलोड गरिएका कागजात')} (
                      {activeCategorySavedDocs.length})
                    </h3>
                    {vaultLoading && <span className="text-xs text-slate-500">Loading...</span>}
                  </div>
                  {activeCategorySavedDocs.length === 0 ? (
                    <div className="text-xs text-slate-600 bg-[#F5F8FC] border border-slate-200 rounded-xl p-3">
                      {t(
                        'No file uploaded yet under this category. Upload your scan or photo below — it will appear directly on the service card!',
                        'यस श्रेणीमा अहिलेसम्म फाइल अपलोड गरिएको छैन। तलबाट फोटो वा PDF अपलोड गर्नुहोस्।'
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {activeCategorySavedDocs.map((doc) => {
                        const catMeta = getNagarikCategory(doc.categoryCode);
                        const previewSrc = previewUrlsByDocId[doc.id];
                        return (
                          <div
                            key={doc.id}
                            className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {previewSrc ? (
                                <img
                                  src={previewSrc}
                                  alt={doc.title}
                                  className="w-16 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-16 h-14 rounded-lg bg-[#0B2D6B]/10 border border-[#0B2D6B]/20 flex items-center justify-center shrink-0">
                                  <FileText className="w-6 h-6 text-[#0B2D6B]" aria-hidden="true" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-[#0B2D6B] truncate">
                                  {doc.title || t(catMeta.nameEn, catMeta.nameNe)}
                                </div>
                                <div className="text-xs text-slate-500 font-mono-tabular truncate">
                                  {doc.documentNumber ? `No: ${doc.documentNumber} · ` : ''}
                                  {doc.issuingAuthority ? `${doc.issuingAuthority} · ` : ''}
                                  {doc.fileName}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDownloadVaultDoc(doc)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-bold text-xs transition-colors"
                              >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('Download', 'डाउनलोड')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteVaultDoc(doc.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50"
                                aria-label="Delete document"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Upload Document & Details Form OR Sign-In CTA */}
              {!user ? (
                <div className="bg-[#F5F8FC] border-2 border-[#2385D1]/30 rounded-2xl p-5 text-center space-y-3">
                  <FolderLock className="w-10 h-10 text-[#0B2D6B] mx-auto" aria-hidden="true" />
                  <h3 className="font-display font-black text-lg text-[#0B2D6B]">
                    {t(
                      'Sign In to Upload & Preview Documents on This Card',
                      'यस कार्डमा कागजात अपलोड र फोटो हेर्न लगइन गर्नुहोस्'
                    )}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {t(
                      'Or click Apply Now below to request NagrikSewa assistance right away with just your Name, Phone Number, and Address.',
                      'वा कागजात बिना नै तलको "आवेदन दिनुहोस्" बटन थिची नाम, फोन र ठेगाना पठाउन सक्नुहुन्छ।'
                    )}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-extrabold text-sm transition-colors"
                    >
                      {t('Sign In / Create Account', 'लगइन / खाता खोल्नुहोस्')}
                    </Link>
                    <Link
                      to={`/request-service?docCode=${encodeURIComponent(activeDocCat.code)}&docType=${encodeURIComponent(activeDocCat.nameEn)}#apply-form`}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm transition-colors"
                    >
                      {t('Apply Now', 'आवेदन दिनुहोस्')}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleUploadVaultDoc} className="space-y-3.5 border-t border-slate-200 pt-4">
                  <h3 className="text-sm font-black text-[#0B2D6B]">
                    {t('Upload New Document Scan & Official Details', 'नयाँ कागजात र विवरण अपलोड गर्नुहोस्')}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#102A43] mb-1">
                        {t('Document Title *', 'कागजात शीर्षक *')}
                      </label>
                      <input
                        required
                        value={docForm.title}
                        onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                        className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#102A43] mb-1">
                        {t('Document / ID Number', 'कागजात / प्रमाणपत्र नम्बर')}
                      </label>
                      <input
                        value={docForm.documentNumber}
                        onChange={(e) => setDocForm({ ...docForm, documentNumber: e.target.value })}
                        placeholder={t('e.g. 12-01-75-01234', 'जस्तै: १२-०१-७५-०१२३४')}
                        className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#102A43] mb-1">
                        {t('Issued Office / District', 'जारी गर्ने कार्यालय / जिल्ला')}
                      </label>
                      <input
                        value={docForm.issuingAuthority}
                        onChange={(e) => setDocForm({ ...docForm, issuingAuthority: e.target.value })}
                        placeholder={t('e.g. DAO Sarlahi / DOTM', 'जस्तै: जि.प्र.का. सर्लाही')}
                        className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#102A43] mb-1">
                        {t('Page / Side', 'पृष्ठ / भाग')}
                      </label>
                      <select
                        value={docForm.side}
                        onChange={(e) => setDocForm({ ...docForm, side: e.target.value })}
                        className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3 py-2 text-sm"
                      >
                        <option value="full">{t('Full Document', 'पूर्ण कागजात')}</option>
                        <option value="front">{t('Front Side', 'अगाडिको भाग')}</option>
                        <option value="back">{t('Back Side', 'पछाडिको भाग')}</option>
                        <option value="transcript">{t('Marksheet / Transcript', 'मार्कसिट / ट्रान्सक्रिप्ट')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#102A43] mb-1">
                        {t('Issued Date (BS/AD)', 'जारी मिति')}
                      </label>
                      <input
                        value={docForm.issuedDate}
                        onChange={(e) => setDocForm({ ...docForm, issuedDate: e.target.value })}
                        placeholder="e.g. 2079-04-15"
                        className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#102A43] mb-1">
                        {t('Expiry Date (if applicable)', 'म्याद सकिने मिति (भएमा)')}
                      </label>
                      <input
                        value={docForm.expiryDate}
                        onChange={(e) => setDocForm({ ...docForm, expiryDate: e.target.value })}
                        placeholder="Optional"
                        className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <label className="flex items-center justify-center gap-2 px-4 py-3.5 bg-[#F5F8FC] border-2 border-dashed border-[#2385D1]/50 rounded-xl cursor-pointer hover:bg-[#EEF2F7] text-sm font-bold text-[#0B2D6B]">
                    <Upload className="w-5 h-5 text-[#2385D1]" aria-hidden="true" />
                    <span>
                      {selectedFile
                        ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
                        : t('Select Photo or PDF File (JPG, PNG, PDF)', 'फोटो वा PDF फाइल छान्नुहोस्')}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Link
                      to={`/request-service?docCode=${encodeURIComponent(activeDocCat.code)}&docType=${encodeURIComponent(activeDocCat.nameEn)}#apply-form`}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-xs sm:text-sm transition-colors"
                    >
                      <span>{t('Apply Now for This Service', 'यो सेवाका लागि आवेदन दिनुहोस्')}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="submit"
                      disabled={uploadingDoc}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-sm disabled:opacity-50 transition-colors"
                    >
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {uploadingDoc
                          ? t('Uploading...', 'अपलोड हुँदैछ...')
                          : t('Save & Preview on Card', 'सेभ गरी कार्डमा देखाउनुहोस्')}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
      {/* VIEW YOUR DOCUMENTS POPUP MODAL */}
      {showViewDocsModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={t('View Your Documents', 'तपाईंको कागजात हेर्नुहोस्')}
          onClick={() => setShowViewDocsModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden border-2 border-[#0B2D6B] my-auto max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#0B2D6B] via-[#102A43] to-[#159447] border-b-4 border-[#FACC15] p-5 sm:p-6 text-white flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-black uppercase tracking-wider text-[#FACC15]">
                  <FolderLock className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Personal Citizen Vault', 'व्यक्तिगत सुरक्षित कागजात भण्डार')}</span>
                </div>
                <h2 className="font-display font-black text-2xl sm:text-3xl mt-1">
                  {t('View Your Documents', 'तपाईंको कागजात हेर्नुहोस्')} ({vaultDocs.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowViewDocsModal(false)}
                className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
              {!user ? (
                <div className="bg-[#F5F8FC] border-2 border-[#2385D1]/40 rounded-2xl p-6 sm:p-8 text-center space-y-4">
                  <FolderLock className="w-14 h-14 text-[#0B2D6B] mx-auto" aria-hidden="true" />
                  <h3 className="font-display font-black text-xl sm:text-2xl text-[#0B2D6B]">
                    {t('Sign In to View & Secure Your Documents', 'आफ्नो सुरक्षित कागजात हेर्न लगइन गर्नुहोस्')}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto">
                    {t(
                      'Upload your Citizenship, National ID, Passport, Academic Transcripts, or Certificates once — view, download, or print anytime from any device.',
                      'नागरिकता, राष्ट्रिय परिचयपत्र, राहदानी, मार्कसिट वा प्रमाणपत्र एकपटक अपलोड गरी जुनसुकै बेला हेर्नुहोस्, डाउनलोड वा प्रिन्ट गर्नुहोस्।'
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto pt-2">
                    <Link
                      to="/login"
                      onClick={() => setShowViewDocsModal(false)}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] text-white font-black text-base shadow-lg"
                    >
                      <span>{t('Sign In / Login', 'लगइन गर्नुहोस्')}</span>
                    </Link>
                    <Link
                      to="/request-service#apply-form"
                      onClick={() => setShowViewDocsModal(false)}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#D97706] text-white font-black text-base shadow-lg"
                    >
                      <span>{t('Apply Now', 'आवेदन दिनुहोस्')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ) : vaultLoading ? (
                <div className="p-10 text-center text-base font-bold text-[#0B2D6B]">
                  {t('Loading your saved documents...', 'तपाईंका सुरक्षित कागजात लोड हुँदैछन्...')}
                </div>
              ) : vaultDocs.length === 0 ? (
                <div className="bg-[#F5F8FC] border-2 border-slate-200 rounded-2xl p-6 sm:p-8 text-center space-y-4">
                  <Upload className="w-12 h-12 text-[#159447] mx-auto" aria-hidden="true" />
                  <h3 className="font-display font-black text-xl text-[#0B2D6B]">
                    {t('Ready to Upload Your First Document', 'तपाईंको पहिलो कागजात अपलोड गर्न तयार छ')}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto">
                    {t(
                      'Click "View / Add Doc" on any Citizen Service card below to upload a scan or photo — it will immediately appear here.',
                      'तलका कुनै पनि नागरिक सेवा कार्डमा "हेर्नुहोस् / थप्नुहोस्" थिची फोटो वा PDF अपलोड गर्नुहोस् — तुरुन्तै यहाँ देखिनेछ।'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowViewDocsModal(false);
                      const firstUploadable = NAGARIK_DOCUMENT_CATEGORIES.find((c) => !c.applyOnly);
                      if (firstUploadable) openDocumentModal(firstUploadable);
                    }}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#159447] to-[#0D9488] text-white font-black text-base shadow-lg"
                  >
                    <Upload className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                    <span>{t('Upload Document Now', 'अहिले कागजात अपलोड गर्नुहोस्')}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {vaultDocs.map((doc) => {
                    const catMeta = getNagarikCategory(doc.categoryCode);
                    const previewSrc = previewUrlsByDocId[doc.id];
                    return (
                      <div
                        key={doc.id}
                        className="bg-[#F8FAFC] border-2 border-slate-200 hover:border-[#2385D1] rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between"
                      >
                        <div>
                          {previewSrc ? (
                            <div className="h-52 bg-slate-900 overflow-hidden border-b border-slate-200">
                              <img
                                src={previewSrc}
                                alt={doc.title}
                                className="w-full h-full object-cover object-center"
                              />
                            </div>
                          ) : (
                            <div className="h-40 bg-[#0B2D6B]/10 border-b border-slate-200 flex flex-col items-center justify-center gap-2 text-[#0B2D6B]">
                              <FileText className="w-12 h-12" aria-hidden="true" />
                              <span className="text-xs font-black uppercase px-3 text-center truncate max-w-full">
                                {doc.fileName}
                              </span>
                            </div>
                          )}
                          <div className="p-4 space-y-1.5">
                            <div className="text-xs font-black uppercase text-[#159447]">
                              {t(catMeta.nameEn, catMeta.nameNe)}
                            </div>
                            <h3 className="font-display font-black text-lg text-[#0B2D6B]">
                              {doc.title || t(catMeta.nameEn, catMeta.nameNe)}
                            </h3>
                            <div className="text-xs sm:text-sm text-slate-600 font-mono-tabular">
                              {doc.documentNumber ? `No: ${doc.documentNumber} · ` : ''}
                              {doc.issuedDate ? `${doc.issuedDate} · ` : ''}
                              {doc.issuingAuthority || doc.fileName}
                            </div>
                          </div>
                        </div>

                        <div className="p-3.5 bg-white border-t border-slate-200 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleDownloadVaultDoc(doc)}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] text-white font-black text-xs sm:text-sm shadow-sm"
                          >
                            <Download className="w-4 h-4" aria-hidden="true" />
                            <span>{t('Download', 'डाउनलोड')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVaultDoc(doc.id)}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-black text-xs sm:text-sm"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>{t('Delete', 'हटाउनुहोस्')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 bg-[#F5F8FC] border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
              <Link
                to={user ? '/dashboard/documents' : '/login'}
                onClick={() => setShowViewDocsModal(false)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#EAB308] text-[#111827] font-black text-sm shadow-sm"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>{t('Print & Full Vault', 'प्रिन्ट र पूरा भण्डार')}</span>
              </Link>
              <Link
                to="/request-service#apply-form"
                onClick={() => setShowViewDocsModal(false)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#D97706] text-white font-black text-sm shadow-sm"
              >
                <span>{t('Apply for Service', 'सेवा आवेदन दिनुहोस्')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setShowViewDocsModal(false)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B2D6B] to-[#134E9B] text-white font-black text-sm shadow-sm"
              >
                <span>{t('Close', 'बन्द गर्नुहोस्')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
