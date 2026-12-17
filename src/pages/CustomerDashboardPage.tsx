import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  Layers,
  Lock,
  MapPin,
  Mail,
  Monitor,
  Printer,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { formatNepaliStatus } from '../i18n/translations';
import type { CitizenVaultDoc } from '../components/CitizenDocumentWallet';
import { OccupationAndDobFields } from '../components/OccupationAndDobFields';
import { SeoHead } from '../components/SeoHead';
import { MyBusinessManager } from '../components/MyBusinessManager';
import { BatchGroupsSection } from '../components/BatchGroupsSection';
import { getDivisionMeta } from '../lib/bookingCatalog';
import { getNagarikCategory } from '../lib/nagarikDocuments';
import {
  DEFAULT_PRIVACY_SETTINGS,
  EMPTY_OCCUPATION_DETAILS,
  parseOccupationDetails,
  parsePrivacySettings,
  sanitizeOccupationType,
  type OccupationDetails,
  type OccupationType,
  type PrivacySettings,
} from '../lib/profileExtras';

interface DashboardProps {
  section?:
    | 'overview'
    | 'profile'
    | 'requests'
    | 'bookings'
    | 'orders'
    | 'business'
    | 'mentors'
    | 'documents'
    | 'notifications';
}

interface DashRequest {
  id: number;
  referenceNo: string;
  serviceTitle: string;
  serviceType: string;
  status: string;
  assistanceFeeNpr: number;
  paymentStatus: string;
  adminNotes: string;
  createdAt: string;
}

interface DashBooking {
  id: number;
  referenceNo: string;
  division: string;
  offeringSlug: string;
  serviceTitle: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail: string;
  formPayloadJson: string;
  amountNpr: number;
  paymentProvider: string;
  paymentStatus: string;
  esewaRef: string;
  status: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

interface DashDoc {
  id: number;
  requestId: number;
  fileName: string;
  fileSize: number;
  documentKind: string;
  uploadedAt: string;
}

interface DashNotif {
  id: number;
  titleEn: string;
  titleNe: string;
  messageEn: string;
  messageNe: string;
  isRead: boolean;
  linkUrl: string;
  createdAt: string;
}

interface DashPayment {
  id: number;
  requestId: number;
  provider: string;
  amountNpr: number;
  transactionRef: string;
  status: string;
  createdAt: string;
}

function parseBookingPayload(jsonStr: string): Array<[string, string]> {
  try {
    const parsed = JSON.parse(jsonStr || '{}');
    if (!parsed || typeof parsed !== 'object') return [];
    return Object.entries(parsed)
      .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
      .map(([k, v]) => [
        k
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, (c) => c.toUpperCase())
          .trim(),
        String(v),
      ]);
  } catch {
    return [];
  }
}

interface DashCommunitySummary {
  postsCount: number;
  repliesCount: number;
  followersCount: number;
  followingCount: number;
  myPosts: Array<{
    id: number;
    postType: string;
    title: string;
    content: string;
    topic: string;
    createdAt: string;
  }>;
}

export function CustomerDashboardPage({ section = 'overview' }: DashboardProps) {
  const { lang, setLang, t } = useLanguage();
  const { user, profile, loading, authFetch, refreshProfile } = useAuth();
  const { provinces, districts } = useData();
  const navigate = useNavigate();
  const pwa = usePWAInstall();

  const normalizeSection = (s: DashboardProps['section']) =>
    s === 'orders' ? 'overview' : s === 'requests' ? 'bookings' : s || 'overview';

  const [activeTab, setActiveTab] = useState(normalizeSection(section));
  const [requests, setRequests] = useState<DashRequest[]>([]);
  const [bookings, setBookings] = useState<DashBooking[]>([]);
  const [communitySummary, setCommunitySummary] = useState<DashCommunitySummary>({
    postsCount: 0,
    repliesCount: 0,
    followersCount: 0,
    followingCount: 0,
    myPosts: [],
  });
  const [expandedBookingId, setExpandedBookingId] = useState<number | null>(null);
  const [payingBookingId, setPayingBookingId] = useState<number | null>(null);
  const [documents, setDocuments] = useState<DashDoc[]>([]);
  const [citizenDocuments, setCitizenDocuments] = useState<CitizenVaultDoc[]>([]);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [docPreviewUrls, setDocPreviewUrls] = useState<Record<number, string>>({});
  const docPreviewUrlsRef = useRef<Record<number, string>>({});
  const [notifications, setNotifications] = useState<DashNotif[]>([]);
  const [payments, setPayments] = useState<DashPayment[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    gender: '',
    address: '',
    dateOfBirth: '',
    dobBs: '',
    occupationType: '' as OccupationType,
    provinceId: '',
    districtId: '',
    preferredLanguage: lang,
    headline: '',
    expertise: '',
    bio: '',
    officeName: '',
    officeAddress: '',
    partnerPosition: '',
    avatarUrl: '',
    isMentor: true,
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [occDetails, setOccDetails] = useState<OccupationDetails>(EMPTY_OCCUPATION_DETAILS);
  const [privacyForm, setPrivacyForm] = useState<PrivacySettings>(DEFAULT_PRIVACY_SETTINGS);
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    setActiveTab(normalizeSection(section));
  }, [section]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        fullName: profile.fullName || '',
        phone: profile.phone || '',
        gender: profile.gender || '',
        address: profile.address || '',
        dateOfBirth: profile.dateOfBirth || '',
        dobBs: profile.dobBs || '',
        occupationType: sanitizeOccupationType(profile.occupationType),
        provinceId: profile.provinceId ? String(profile.provinceId) : '',
        districtId: profile.districtId ? String(profile.districtId) : '',
        preferredLanguage: (profile.preferredLanguage === 'ne' ? 'ne' : 'en'),
        headline: profile.headline || '',
        expertise: profile.expertise || '',
        bio: profile.bio || '',
        officeName: profile.officeName || '',
        officeAddress: profile.officeAddress || '',
        partnerPosition: profile.partnerPosition || '',
        avatarUrl: profile.avatarUrl || '',
        isMentor: profile.isMentor !== false,
      });
      setOccDetails(parseOccupationDetails(profile.occupationDetailsJson));
      setPrivacyForm(parsePrivacySettings(profile.privacySettingsJson));
    }
  }, [profile]);

  const revokeDocPreviews = useCallback(() => {
    Object.values(docPreviewUrlsRef.current).forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    });
    docPreviewUrlsRef.current = {};
  }, []);

  useEffect(() => {
    return () => {
      revokeDocPreviews();
    };
  }, [revokeDocPreviews]);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const res = await authFetch('/api/dashboard/overview');
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
        setBookings(data.bookings || []);
        if (data.communitySummary) {
          setCommunitySummary(data.communitySummary);
        }
        setDocuments(data.documents || []);
        const vaultList: CitizenVaultDoc[] = data.citizenDocuments || [];
        setCitizenDocuments(vaultList);
        setNotifications(data.notifications || []);
        setPayments(data.payments || []);

        const nextPreviews: Record<number, string> = {};
        const imgDocs = vaultList.filter((d) => d.mimeType && d.mimeType.toLowerCase().startsWith('image/'));
        await Promise.all(
          imgDocs.map(async (d) => {
            try {
              const imgRes = await authFetch(`/api/citizen-documents/${d.id}/download`);
              if (!imgRes.ok) return;
              const blob = await imgRes.blob();
              nextPreviews[d.id] = URL.createObjectURL(blob);
            } catch {
              // ignore preview error
            }
          })
        );
        revokeDocPreviews();
        docPreviewUrlsRef.current = nextPreviews;
        setDocPreviewUrls(nextPreviews);
      }
    } finally {
      setDataLoading(false);
    }
  }, [user, authFetch, revokeDocPreviews]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDownloadCitizenDoc = async (doc: CitizenVaultDoc) => {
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

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setProfileForm((prev) => ({ ...prev, avatarUrl: data.url }));
      setMessage(t('Profile photo uploaded. Click Save Complete Profile to apply.', 'प्रोफाइल फोटो अपलोड भयो।'));
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: profileForm.fullName,
        phone: profileForm.phone,
        gender: profileForm.gender,
        address: profileForm.address,
        dateOfBirth: profileForm.dateOfBirth,
        dobBs: occDetails.dobBs || profileForm.dobBs,
        occupationType: profileForm.occupationType,
        occupationDetailsJson: JSON.stringify(occDetails),
        provinceId: profileForm.provinceId ? Number(profileForm.provinceId) : null,
        districtId: profileForm.districtId ? Number(profileForm.districtId) : null,
        preferredLanguage: profileForm.preferredLanguage,
        headline: profileForm.headline,
        expertise: profileForm.expertise,
        bio: profileForm.bio,
        officeName: profileForm.officeName,
        officeAddress: profileForm.officeAddress,
        partnerPosition: profileForm.partnerPosition,
        avatarUrl: profileForm.avatarUrl,
        isMentor: profileForm.isMentor,
      }),
    });
    if (res.ok) {
      setLang(profileForm.preferredLanguage);
      await refreshProfile();
      setMessage(t('Complete profile, occupation & Our Partner details saved successfully.', 'प्रोफाइल, पेशागत र साझेदार विवरण सफलतापूर्वक सुरक्षित भयो।'));
    }
  };

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        privacySettingsJson: JSON.stringify(privacyForm),
      }),
    });
    if (res.ok) {
      await refreshProfile();
      setMessage(t('Privacy and notification preferences updated.', 'गोपनीयता र सूचना सेटिङ सुरक्षित भयो।'));
    }
  };

  const handleExportMyData = async () => {
    const res = await authFetch('/api/me/export');
    if (!res.ok) {
      setMessage(t('Unable to export account data.', 'डेटा डाउनलोड गर्न सकिएन।'));
      return;
    }
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nagriksewa-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage(t('Personal data archive downloaded.', 'तपाईंको व्यक्तिगत डेटा फाइल डाउनलोड भयो।'));
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/me/password', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pwForm),
    });
    const data = await res.json();
    if (res.ok) {
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await refreshProfile();
      setMessage(t('Account password updated successfully.', 'खाताको पासवर्ड सफलतापूर्वक अद्यावधिक भयो।'));
    } else {
      setMessage(data.error || t('Unable to update password.', 'पासवर्ड अद्यावधिक गर्न सकिएन।'));
    }
  };

  const handleInitiatePayment = async (requestId: number, provider: string) => {
    const res = await authFetch('/api/payments/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, provider }),
    });
    const data = await res.json();
    setMessage(data.message || 'Payment intent recorded.');
    loadDashboard();
  };

  const handleCompleteBookingEsewa = async (bookingId: number) => {
    setPayingBookingId(bookingId);
    try {
      const res = await authFetch(`/api/bookings/${bookingId}/esewa-pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'eSewa checkout verification failed.');
      setMessage(
        data.message ||
          t(
            'eSewa payment verified and recorded on your booking.',
            'eSewa भुक्तानी प्रमाणित भई तपाईंको बुकिङमा सुरक्षित गरियो।'
          )
      );
      await loadDashboard();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to complete eSewa verification.');
    } finally {
      setPayingBookingId(null);
    }
  };

  const handleDownloadDocument = async (doc: DashDoc) => {
    const res = await authFetch(`/api/documents/${doc.id}/download`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleMarkRead = async (id: number) => {
    await authFetch(`/api/dashboard/notifications/${id}/read`, { method: 'PATCH' });
    loadDashboard();
    refreshProfile();
  };

  if (loading) {
    return (
      <div className="bg-[#EEF2F7] min-h-[60vh]">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="h-48 bg-white border-2 border-slate-200 rounded-2xl flex items-center justify-center text-sm font-bold text-slate-600">
            {t('Loading citizen dashboard...', 'नागरिक ड्यासबोर्ड लोड हुँदैछ...')}
          </div>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="bg-[#EEF2F7] min-h-[60vh]">
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <SeoHead title="Sign In Required" />
          <h1 className="font-display font-black text-2xl text-[#0B2D6B]">
            {t('Customer Dashboard Sign-In Required', 'ड्यासबोर्ड हेर्न लगइन आवश्यक छ')}
          </h1>
          <p className="text-sm text-slate-600">
            {t('Please sign in to view your requests, documents, and notifications.', 'आफ्नो अनुरोध, कागजात र सूचना हेर्न लगइन गर्नुहोस्।')}
          </p>
          <Link
            to="/login"
            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-sm font-extrabold shadow-sm transition-colors"
          >
            {t('Go to Sign In', 'लगइन पृष्ठमा जानुहोस्')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-b from-[#E5F2FF] via-[#F2F7FF] to-[#EEF4FB] min-h-screen text-[#0B224B]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-9">
      <SeoHead title={t('Customer Dashboard', 'नागरिक ड्यासबोर्ड')} />

      <div className={showPrintModal ? 'print:hidden' : undefined}>
        {/* Royal-to-Azure Citizen Dashboard Hero Card (Mockup 2) */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#06388A] via-[#0B66C3] to-[#0894D1] text-white rounded-3xl p-5 sm:p-7 mb-5 shadow-[0_14px_34px_rgba(6,56,138,0.28)] border border-white/50 space-y-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full bg-white/15 blur-2xl"
          />

          <div className="relative space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD000] text-[#0B224B] text-[11px] sm:text-xs font-black uppercase tracking-wide shadow-sm">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('NagrikSewa Citizen Workspace', 'नागरिक सेवा व्यक्तिगत ड्यासबोर्ड')}</span>
            </span>

            <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tight leading-tight">
              <span className="text-white">{t('Citizen ', 'नागरिक ')}</span>
              <span className="text-[#FFD000]">{t('Dashboard', 'ड्यासबोर्ड')}</span>
            </h1>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-white">
              {profile.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FFD000]" aria-hidden="true" />
                  <span>{profile.address}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 truncate max-w-full">
                <Mail className="w-3.5 h-3.5 text-[#FFD000] shrink-0" aria-hidden="true" />
                <span className="truncate">{profile.email}</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFD000] text-[#0B224B] text-xs font-black capitalize">
                {profile.role}
              </span>
            </div>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Link
              to="/update-account"
              className="min-h-[56px] inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#17C431] via-[#13AD29] to-[#0B8F1F] hover:brightness-105 text-white text-sm sm:text-base font-extrabold shadow-lg border-2 border-white/65 transition-all"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5 text-[#0B8F1F]" aria-hidden="true" />
                </span>
                <span className="truncate">{t('Update Your Account Details', 'खाता विवरण अद्यावधिक')}</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#0B8F1F] flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="min-h-[56px] inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#FFD000] via-[#FFC400] to-[#F59E0B] hover:brightness-105 text-[#0B224B] text-sm sm:text-base font-extrabold shadow-lg border-2 border-white/70 transition-all text-left"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                  <Printer className="w-5 h-5 text-[#0B224B]" aria-hidden="true" />
                </span>
                <span className="truncate">{t('Print your Documents', 'कागजात प्रिन्ट गर्नुहोस्')}</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-[#0B224B] text-white flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>

            <Link
              to="/services"
              className="sm:col-span-2 min-h-[56px] inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#8A2BE2] via-[#7B1FA2] to-[#5B21B6] hover:brightness-105 text-white text-sm sm:text-base font-extrabold shadow-lg border-2 border-white/65 transition-all"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5 text-[#6D28D9]" aria-hidden="true" />
                </span>
                <span className="truncate">{t('Our Services', 'हाम्रा सेवाहरू')}</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#6D28D9] flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>

        {/* Full-Width Direct Platform App Install / Already Installed Pill Banner */}
        {pwa.isInstalled ? (
          <div className="mb-4 w-full min-h-[64px] flex items-center justify-between gap-3 px-4 sm:px-6 py-3 rounded-full bg-gradient-to-r from-[#159447] via-[#13B32B] to-[#0B8F1F] text-white shadow-[0_8px_22px_rgba(21,148,71,0.28)] border-2 border-[#FFD000]/80">
            <span className="inline-flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-white/20 border border-white/50 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-white" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-display font-black text-base sm:text-lg leading-tight truncate">
                  {t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}
                </span>
                <span className="block text-xs text-white/90 font-semibold truncate">
                  {t('NagrikSewa App is installed on your device', 'नागरिकसेवा एप तपाईंको उपकरणमा सक्रिय छ')}
                </span>
              </span>
            </span>
            <span className="inline-flex items-center gap-2 shrink-0">
              <span className="w-9 h-9 rounded-full bg-white/15 border border-[#FFD000] flex items-center justify-center">
                {pwa.isMobile ? (
                  <Smartphone className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                ) : (
                  <Monitor className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                )}
              </span>
            </span>
          </div>
        ) : pwa.inIframe && !pwa.canInstall ? (
          <a
            href={typeof window !== 'undefined' ? window.location.href : '/dashboard'}
            target="_top"
            rel="noopener noreferrer"
            className="mb-4 w-full min-h-[64px] flex items-center justify-between gap-3 px-4 sm:px-6 py-3 rounded-full bg-gradient-to-r from-[#0058E6] via-[#0B74FF] to-[#0099FF] hover:brightness-105 text-white shadow-[0_8px_22px_rgba(0,102,255,0.28)] border-2 border-[#FFD000]/80 transition-all"
          >
            <span className="inline-flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-white/20 border border-white/50 flex items-center justify-center shrink-0">
                <Download className="w-5 h-5 text-white" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-display font-black text-base sm:text-lg leading-tight truncate">
                  {pwa.isMobile
                    ? t('Install Mobile App', 'मोबाइल एप इन्स्टल गर्नुहोस्')
                    : t('Install Desktop App', 'डेस्कटप एप इन्स्टल गर्नुहोस्')}
                </span>
                <span className="block text-xs text-white/90 font-semibold truncate">
                  {pwa.isMobile
                    ? t('Install NagrikSewa directly on your phone', 'आफ्नो मोबाइलमा सिधै नागरिकसेवा एप इन्स्टल गर्नुहोस्')
                    : t('Install NagrikSewa directly on your computer', 'आफ्नो कम्प्युटरमा सिधै नागरिकसेवा एप इन्स्टल गर्नुहोस्')}
                </span>
              </span>
            </span>
            <span className="inline-flex items-center gap-2 shrink-0">
              <span className="w-9 h-9 rounded-full bg-white/15 border border-[#FFD000] flex items-center justify-center">
                {pwa.isMobile ? (
                  <Smartphone className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                ) : (
                  <Monitor className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                )}
              </span>
              <ChevronRight className="w-5 h-5 text-white" aria-hidden="true" />
            </span>
          </a>
        ) : (
          <button
            type="button"
            disabled={pwa.installing}
            onClick={() => void pwa.promptInstall()}
            className="mb-4 w-full min-h-[64px] flex items-center justify-between gap-3 px-4 sm:px-6 py-3 rounded-full bg-gradient-to-r from-[#0058E6] via-[#0B74FF] to-[#0099FF] hover:brightness-105 text-white shadow-[0_8px_22px_rgba(0,102,255,0.28)] border-2 border-[#FFD000]/80 transition-all text-left disabled:opacity-70"
          >
            <span className="inline-flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-white/20 border border-white/50 flex items-center justify-center shrink-0">
                <Download className="w-5 h-5 text-white" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-display font-black text-base sm:text-lg leading-tight truncate">
                  {pwa.installing
                    ? t('Installing...', 'इन्स्टल हुँदैछ...')
                    : pwa.isMobile
                      ? t('Install Mobile App', 'मोबाइल एप इन्स्टल गर्नुहोस्')
                      : t('Install Desktop App', 'डेस्कटप एप इन्स्टल गर्नुहोस्')}
                </span>
                <span className="block text-xs text-white/90 font-semibold truncate">
                  {pwa.isMobile
                    ? t('One-tap mobile app install for your device', 'मोबाइलमा एक क्लिकमै सिधै इन्स्टल गर्नुहोस्')
                    : t('One-tap desktop app install for your computer', 'कम्प्युटरमा एक क्लिकमै सिधै इन्स्टल गर्नुहोस्')}
                </span>
              </span>
            </span>
            <span className="inline-flex items-center gap-2 shrink-0">
              <span className="w-9 h-9 rounded-full bg-white/15 border border-[#FFD000] flex items-center justify-center">
                {pwa.isMobile ? (
                  <Smartphone className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                ) : (
                  <Monitor className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                )}
              </span>
              <ChevronRight className="w-5 h-5 text-white" aria-hidden="true" />
            </span>
          </button>
        )}

        {message && (
          <div className="mb-5 p-3.5 bg-white border-2 border-[#0066FF] rounded-2xl text-sm font-bold text-[#0B224B]">
            {message}
          </div>
        )}

        {/* 2-Col Mobile / 3-Col Tablet / 5-Col Desktop Glossy Navigation Shortcut Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 mb-6">
          {(
            [
              {
                key: 'overview',
                en: 'Overview',
                ne: 'सारांश',
                icon: FileText,
                cls: 'bg-gradient-to-r from-[#0058E6] to-[#0B74FF] text-white border-white/60',
              },
              {
                key: 'bookings',
                en: 'Our Services',
                ne: 'हाम्रा सेवाहरू',
                icon: Layers,
                cls: 'bg-gradient-to-r from-[#FFD000] to-[#F59E0B] text-[#0B224B] border-white/70',
              },
              {
                key: 'business',
                en: 'My Business',
                ne: 'मेरो व्यवसाय',
                icon: Store,
                cls: 'bg-gradient-to-r from-[#17C431] to-[#0C9621] text-white border-white/60',
              },
              {
                key: 'mentors',
                en: `Our Partner (${communitySummary.postsCount})`,
                ne: `हाम्रो साझेदार (${communitySummary.postsCount})`,
                icon: Users,
                cls: 'bg-gradient-to-r from-[#D4F9DF] to-[#A7F3C0] text-[#0B3D1F] border-[#8CE9AB]',
              },
              {
                key: 'notifications',
                en: 'Notification Message',
                ne: 'सूचना सन्देश',
                icon: Bell,
                cls: 'bg-gradient-to-r from-[#E0DCFF] to-[#C4B5FD] text-[#2E1065] border-[#B8A5FB]',
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[50px] inline-flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border-2 shadow-sm transition-all ${
                  tab.cls
                } ${isActive ? 'ring-2 ring-offset-2 ring-[#0B224B] shadow-md scale-[1.01]' : 'hover:brightness-105'}`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t(tab.en, tab.ne)}</span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-85" aria-hidden="true" />
              </button>
            );
          })}
        </div>

      {dataLoading ? (
        <div className="h-48 bg-white border border-[#D4E6FA] rounded-3xl flex items-center justify-center text-sm font-bold text-[#4B607F]">
          {t('Loading workspace data...', 'तपाईंको विवरण लोड हुँदैछ...')}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="bg-gradient-to-br from-white via-[#FFF9F2] to-[#FFEDD5] border-t-4 border-t-[#F97316] border border-[#FED7AA] rounded-2xl p-4 shadow-sm flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#F97316] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <FileText className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#0B224B] truncate">{t('Our Services', 'हाम्रा सेवाहरू')}</div>
                    <div className="font-mono-tabular font-black text-3xl text-[#EA580C] leading-tight">{bookings.length + requests.length}</div>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-white via-[#F2FDF5] to-[#DCFCE7] border-t-4 border-t-[#15B82E] border border-[#BBF7D0] rounded-2xl p-4 shadow-sm flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#15B82E] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#0B224B] truncate">{t('Partner Posts / Replies', 'साझेदार पोस्ट')}</div>
                    <div className="font-mono-tabular font-black text-3xl text-[#15B82E] leading-tight">
                      {communitySummary.postsCount + communitySummary.repliesCount}
                    </div>
                  </div>
                </div>
                <div className="col-span-2 lg:col-span-1 bg-gradient-to-br from-white via-[#F0F7FF] to-[#DBEAFE] border-t-4 border-t-[#0066FF] border border-[#BFDBFE] rounded-2xl p-4 shadow-sm flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#0066FF] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <FileText className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#0B224B] truncate">{t('Saved Documents', 'सुरक्षित कागजात')}</div>
                    <div className="font-mono-tabular font-black text-3xl text-[#0066FF] leading-tight">
                      {citizenDocuments.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Full-Width Notification Message Card */}
              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className="w-full bg-gradient-to-r from-[#EBF4FF] via-[#E1EEFF] to-[#D4E6FF] hover:brightness-98 border border-[#B5D6FF] rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3 text-left transition-all"
              >
                <span className="inline-flex items-center gap-3.5">
                  <span className="w-11 h-11 rounded-full bg-[#0066FF] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Bell className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm sm:text-base font-extrabold text-[#0B224B]">
                      {t('Notification Message', 'सूचना सन्देश')}
                    </span>
                    <span className="block font-mono-tabular font-black text-2xl text-[#0066FF] leading-tight">
                      {notifications.filter((n) => !n.isRead).length}
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-5 h-5 text-[#0066FF] shrink-0" aria-hidden="true" />
              </button>

              {/* Recent NagrikSewa Assistance Requests (Kept directly below Notification Message) */}
              <div className="bg-white border border-[#D4E6FA] rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display font-black text-lg sm:text-xl text-[#0B224B] inline-flex items-center gap-2.5">
                    <span className="w-1.5 h-6 rounded-full bg-[#0066FF]" aria-hidden="true" />
                    <span>{t('Recent NagrikSewa Assistance Requests', 'पछिल्ला कागजात सहायता अनुरोधहरू')}</span>
                  </h2>
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <Link
                      to="/services"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#D97706] hover:brightness-105 text-white text-xs sm:text-sm font-black shadow-md transition-all"
                    >
                      <Layers className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                      <span>{t('Apply Our Services', 'नयाँ सेवा आवेदन')}</span>
                    </Link>
                    {pwa.isInstalled ? (
                      <span className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs sm:text-sm font-black">
                        <CheckCircle2 className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                        <span>{t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}</span>
                      </span>
                    ) : pwa.inIframe && !pwa.canInstall ? (
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '/dashboard'}
                        target="_top"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#17C431] to-[#0C9621] hover:brightness-105 text-white text-xs sm:text-sm font-black shadow-md transition-all"
                      >
                        {pwa.isMobile ? (
                          <Smartphone className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                        ) : (
                          <Monitor className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                        )}
                        <span>
                          {pwa.isMobile
                            ? t('Install Mobile App', 'मोबाइल एप इन्स्टल')
                            : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')}
                        </span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={pwa.installing}
                        onClick={() => void pwa.promptInstall()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#17C431] to-[#0C9621] hover:brightness-105 text-white text-xs sm:text-sm font-black shadow-md transition-all disabled:opacity-70"
                      >
                        {pwa.isMobile ? (
                          <Smartphone className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                        ) : (
                          <Monitor className="w-4 h-4 text-[#FFD000]" aria-hidden="true" />
                        )}
                        <span>
                          {pwa.installing
                            ? t('Installing...', 'इन्स्टल हुँदैछ...')
                            : pwa.isMobile
                              ? t('Install Mobile App', 'मोबाइल एप इन्स्टल')
                              : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {requests.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {requests.slice(0, 8).map((r) => (
                      <div key={r.id} className="py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base">
                        <div>
                          <div className="font-bold text-[#0B2D6B]">{r.serviceTitle}</div>
                          <div className="text-xs text-slate-500 font-mono-tabular">{r.referenceNo}</div>
                        </div>
                        <div className="px-3 py-1 rounded-xl bg-[#E8F5EE] border border-[#159447]/30 text-xs sm:text-sm font-black text-[#159447]">
                          {formatNepaliStatus(r.status, lang)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-6">
              {/* Section A: Our Services */}
              <div className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-b-4 border-[#FACC15] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-black text-base sm:text-lg">
                      {t('Our Services · Citizen Requests & Local Service Hub', 'हाम्रा सेवाहरू · नागरिक सेवा र स्थानीय सेवा पोर्टल')} ({bookings.length})
                    </h2>
                    <p className="text-xs text-white/85 mt-0.5">
                      {t(
                        'Explore Citizen Services, register your local services (Cameraman, Scorpio, EV Gadi, Electrician, Plumber), or track requests.',
                        'नागरिक सेवा आवेदन हेर्नुहोस्, आफ्नो स्थानीय सेवा दर्ता गर्नुहोस् वा सहायता अनुरोध ट्र्याक गर्नुहोस्।'
                      )}
                    </p>
                  </div>
                  <Link
                    to="/services"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#111827] text-xs font-black shadow-sm transition-colors"
                  >
                    <Layers className="w-4 h-4" aria-hidden="true" />
                    <span>{t('Open Our Services →', 'हाम्रा सेवाहरू खोल्नुहोस् →')}</span>
                  </Link>
                </div>

                {bookings.length === 0 ? (
                  <div className="p-6 text-center space-y-3">
                    <p className="text-sm text-slate-600">
                      {t(
                        'Browse Citizen Services or explore local technicians, vehicles & service providers in Nepal.',
                        'नागरिक सेवा वा स्थानीय सेवा प्रदायक (क्यामेराम्यान, स्कॉर्पियो, EV गाडी, इलेक्ट्रिसियन, प्लम्बर) हेर्नुहोस्।'
                      )}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      <Link
                        to="/bookings"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-extrabold shadow-sm transition-colors"
                      >
                        <Layers className="w-4 h-4" aria-hidden="true" />
                        <span>{t('Local Services & Register Service', 'स्थानीय सेवा र सेवा दर्ता')}</span>
                      </Link>
                      <Link
                        to="/services"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-xs font-extrabold shadow-sm transition-colors"
                      >
                        <Layers className="w-4 h-4" aria-hidden="true" />
                        <span>{t('Browse All Citizen Services', 'सबै नागरिक सेवा हेर्नुहोस्')}</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {bookings.map((bk) => {
                      const divMeta = getDivisionMeta(bk.division);
                      const isExpanded = expandedBookingId === bk.id;
                      const detailPairs = parseBookingPayload(bk.formPayloadJson);
                      return (
                        <div key={bk.id} className="p-4 sm:p-5 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="px-2 py-0.5 rounded text-[11px] font-bold text-white"
                                  style={{ backgroundColor: divMeta.accentHex }}
                                >
                                  {t(divMeta.shortEn, divMeta.shortNe)}
                                </span>
                                <span className="font-mono-tabular text-xs font-bold text-[#102A43]">
                                  {bk.referenceNo}
                                </span>
                                <span className="text-[11px] text-slate-500 font-mono-tabular">
                                  · {new Date(bk.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="font-display font-bold text-base text-[#102A43]">
                                {bk.serviceTitle}
                              </div>
                              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                                <span className="font-mono-tabular font-semibold text-[#102A43]">
                                  NPR {bk.amountNpr.toLocaleString()}
                                </span>
                                <span>
                                  {t('Payment:', 'भुक्तानी:')} {bk.paymentProvider.toUpperCase()} ({formatNepaliStatus(bk.paymentStatus, lang)})
                                </span>
                                {bk.esewaRef && (
                                  <span className="font-mono-tabular text-[#159447] font-semibold">
                                    Ref: {bk.esewaRef}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <span className="px-2.5 py-1 rounded bg-[#F5F8FC] border border-slate-200 text-xs font-semibold text-[#159447]">
                                {formatNepaliStatus(bk.status, lang)}
                              </span>
                              {bk.paymentProvider === 'esewa' && bk.paymentStatus !== 'paid' && (
                                <button
                                  type="button"
                                  disabled={payingBookingId === bk.id}
                                  onClick={() => handleCompleteBookingEsewa(bk.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold"
                                >
                                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {payingBookingId === bk.id
                                      ? t('Verifying...', 'प्रक्रिया हुँदै...')
                                      : t('Complete eSewa Payment', 'eSewa भुक्तानी पूरा गर्नुहोस्')}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setExpandedBookingId(isExpanded ? null : bk.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                              >
                                <span>{isExpanded ? t('Hide Details', 'विवरण लुकाउनुहोस्') : t('View Details', 'विवरण हेर्नुहोस्')}</span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </div>

                          {bk.adminNotes && (
                            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                              <strong>{t('Admin / Operator Update:', 'प्रशासक सूचना:')} </strong>
                              {bk.adminNotes}
                            </div>
                          )}

                          {isExpanded && detailPairs.length > 0 && (
                            <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                              {detailPairs.map(([label, val]) => (
                                <div key={label}>
                                  <div className="text-[11px] text-slate-500">{label}</div>
                                  <div className="font-medium text-[#102A43] break-words">{val}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section B: Document Assistance Requests */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 bg-[#F5F8FC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-sm text-[#102A43]">
                      {t('Document Preparation & Citizen Assistance Requests', 'कागजात तयारी तथा नागरिक सहायता अनुरोधहरू')} ({requests.length})
                    </h2>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {t(
                        'Statuses reflect your NagrikSewa assistance request only (never official government portal decisions).',
                        'यी स्थितिहरू नागरिक सेवा सहायता अनुरोधका मात्र हुन्, सरकारी कार्यालयको निर्णय होइनन्।'
                      )}
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-3 px-4">Reference</th>
                        <th className="py-3 px-4">Service</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Fee (NPR)</th>
                        <th className="py-3 px-4 text-right">Payment / Gateway</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {requests.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 px-4 text-center text-xs text-slate-500">
                            {t('No document assistance requests submitted yet.', 'कुनै कागजात सहायता अनुरोध छैन।')}
                          </td>
                        </tr>
                      ) : (
                        requests.map((r) => (
                          <tr key={r.id}>
                            <td className="py-3 px-4 font-mono-tabular text-xs font-semibold">{r.referenceNo}</td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#102A43]">{r.serviceTitle}</div>
                              {r.adminNotes && <div className="text-xs text-slate-500 mt-0.5">{r.adminNotes}</div>}
                            </td>
                            <td className="py-3 px-4 text-xs font-semibold text-[#159447]">
                              {formatNepaliStatus(r.status, lang)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-tabular">NPR {r.assistanceFeeNpr}</td>
                            <td className="py-3 px-4 text-right">
                              {r.assistanceFeeNpr > 0 && r.paymentStatus === 'unpaid' ? (
                                <div className="inline-flex flex-wrap justify-end gap-1.5">
                                  {(['esewa', 'khalti', 'fonepay', 'bank_transfer'] as const).map((gw) => (
                                    <button
                                      key={gw}
                                      type="button"
                                      onClick={() => handleInitiatePayment(r.id, gw)}
                                      className="px-2 py-1 text-[11px] font-medium border border-slate-300 rounded hover:border-[#102A43]"
                                    >
                                      {gw}
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs text-slate-500">
                                  {formatNepaliStatus(r.paymentStatus, lang)}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'business' && (
            <MyBusinessManager
              onSuccess={(msg) => setMessage(msg)}
              onError={(msg) => setMessage(msg)}
            />
          )}

          {activeTab === 'mentors' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-[#0F2439] via-[#102A43] to-[#0F766E] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#68D391]">
                    {t('Our Partner Network · Progress, Posts & Q&A', 'हाम्रो साझेदार सञ्जाल · प्रगति र प्रश्नोत्तर')}
                  </div>
                  <h2 className="font-display font-bold text-2xl mt-1">
                    {t('Share Video/Photo/Text Posts, Answer Questions & Track Partner Progress', 'भिडियो/फोटो/लेख साझा गर्नुहोस् र साझेदार प्रगति हेर्नुहोस्')}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    to="/partners"
                    className="px-4 py-2.5 rounded-lg bg-[#159447] hover:bg-[#19ad53] text-white text-xs font-bold"
                  >
                    {t('Post Update or Ask Q&A →', 'पोस्ट वा प्रश्न सोध्नुहोस् →')}
                  </Link>
                  <Link
                    to={`/partners/${encodeURIComponent(profile.uid)}`}
                    className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
                  >
                    {t('My Public Partner Page', 'मेरो साझेदार पृष्ठ')}
                  </Link>
                </div>
              </div>

              {/* Admin-Verified Partner Progress Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Clients Found (Admin Verified)', 'फेला परेका ग्राहक')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#102A43] mt-1">
                    {(profile.clientsFound ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Work Done Count (Admin Verified)', 'सम्पन्न कार्य संख्या')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#159447] mt-1">
                    {(profile.workDoneCount ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Commission Fee (NPR)', 'कमिसन शुल्क (NPR)')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#2385D1] mt-1">
                    NPR {(profile.commissionFeeNpr ?? 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Followers', 'फलोअर्स')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#0F766E] mt-1">{communitySummary.followersCount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Following Partners', 'फलो गरेका साझेदार')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#2385D1] mt-1">{communitySummary.followingCount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('My Posts', 'मेरा पोस्टहरू')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#159447] mt-1">{communitySummary.postsCount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Partner Replies', 'मेरा उत्तरहरू')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#102A43] mt-1">{communitySummary.repliesCount}</div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-[#102A43]">
                    {t(`My Recent Our Partner & Q&A Posts (${communitySummary.myPosts.length})`, `मेरा हालका साझेदार र प्रश्नोत्तर पोस्ट (${communitySummary.myPosts.length})`)}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="text-xs font-semibold text-[#2385D1] hover:underline"
                  >
                    {t('Edit Office, Position & Bio →', 'कार्यालय र परिचय सम्पादन →')}
                  </button>
                </div>
                {communitySummary.myPosts.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">
                    {t('You have not shared any posts or questions yet. Visit Our Partner to post text, photos, or videos.', 'अहिलेसम्म कुनै पोस्ट वा प्रश्न साझा गरिएको छैन।')}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {communitySummary.myPosts.map((p) => (
                      <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-semibold text-[#0F766E]">
                            {p.topic} · {p.postType.replace('_', ' ')}
                          </div>
                          <div className="font-bold text-sm text-[#102A43]">{p.title || p.content.slice(0, 80)}</div>
                          <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">{p.content}</p>
                        </div>
                        <Link
                          to="/partners"
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] shrink-0"
                        >
                          {t('Open Feed →', 'फिड हेर्नुहोस् →')}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Occupational & Society Batch Groups inside Account Partner Tab */}
              <div className="pt-2">
                <BatchGroupsSection compact mineDefault={false} />
              </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-6">
              <div className="bg-white border-2 border-[#0B2D6B]/20 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-black text-xl text-[#0B2D6B]">
                    {t('Your Printable Citizen Documents', 'तपाईंका प्रिन्ट योग्य नागरिक कागजातहरू')} ({citizenDocuments.length})
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {t(
                      'Print all your saved documents below, or visit Citizen Services to upload new documents onto individual service cards.',
                      'तल सुरक्षित गरिएका कागजात प्रिन्ट गर्नुहोस्, वा नयाँ कागजात अपलोड गर्न नागरिक सेवा पृष्ठमा जानुहोस्।'
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowPrintModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FACC15] hover:bg-[#FDE047] text-[#111827] text-xs sm:text-sm font-black rounded-xl"
                  >
                    <Printer className="w-4 h-4 text-[#0B2D6B]" aria-hidden="true" />
                    <span>{t('Print your Documents', 'कागजात प्रिन्ट गर्नुहोस्')}</span>
                  </button>
                  <Link
                    to="/services"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-xs sm:text-sm font-black rounded-xl"
                  >
                    <span>{t('Go to Citizen Services', 'नागरिक सेवामा जानुहोस्')}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {citizenDocuments.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {citizenDocuments.map((doc) => {
                    const catMeta = getNagarikCategory(doc.categoryCode);
                    const previewUrl = docPreviewUrls[doc.id];
                    return (
                      <div key={doc.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col justify-between">
                        <div>
                          {previewUrl ? (
                            <img src={previewUrl} alt={doc.title} className="w-full h-44 object-cover border-b border-slate-200" />
                          ) : (
                            <div className="h-32 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-center">
                              <FileText className="w-10 h-10 text-[#0B2D6B]" aria-hidden="true" />
                            </div>
                          )}
                          <div className="p-4 space-y-1">
                            <div className="text-[11px] font-bold uppercase text-[#159447]">
                              {t(catMeta.nameEn, catMeta.nameNe)}
                            </div>
                            <div className="font-bold text-sm text-[#102A43]">{doc.title}</div>
                            <div className="text-xs text-slate-500 font-mono-tabular">
                              {doc.documentNumber ? `No: ${doc.documentNumber} · ` : ''}
                              {doc.fileName}
                            </div>
                          </div>
                        </div>
                        <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => handleDownloadCitizenDoc(doc)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B2D6B] text-white text-xs font-extrabold rounded-lg"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Download', 'डाउनलोड')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {t('Service Request Attachments & Completed Files', 'सेवा अनुरोधका संलग्न फाइल तथा तयार कागजात')}
                </h2>
                {documents.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    {t('No service request attachments stored yet.', 'अहिलेसम्म कुनै सेवा अनुरोध फाइल छैन।')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {documents.map((doc) => (
                      <div key={doc.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <div className="font-medium text-[#102A43]">{doc.fileName}</div>
                          <div className="text-xs text-slate-500 font-mono-tabular">
                            {(doc.fileSize / 1024).toFixed(1)} KB · {doc.documentKind}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadDocument(doc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('Download', 'डाउनलोड')}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
                  <h2 className="font-display font-bold text-lg text-[#102A43]">
                    {t('Notification Messages', 'सूचना सन्देशहरू')}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {t(`${notifications.filter((n) => !n.isRead).length} unread`, `${notifications.filter((n) => !n.isRead).length} नपढिएका`)}
                </span>
              </div>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-600">{t('No notification messages yet.', 'कुनै सूचना सन्देश छैन।')}</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-xl border ${
                      n.isRead ? 'bg-white border-slate-200' : 'bg-[#FFFBEB] border-amber-300'
                    } flex items-start justify-between gap-4`}
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#102A43]">{t(n.titleEn, n.titleNe)}</div>
                      <div className="text-xs text-slate-600 mt-1">{t(n.messageEn, n.messageNe)}</div>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="text-xs font-bold text-[#1877F2] whitespace-nowrap"
                      >
                        {t('Mark Read', 'पढियो')}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Complete Citizen Profile & Occupation Details */}
              <form
                onSubmit={handleSaveProfile}
                className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="font-display font-bold text-lg text-[#102A43]">
                      {t('Complete Citizen Profile & Occupation', 'पूर्ण नागरिक प्रोफाइल र पेशा विवरण')}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t(
                        'Keep your personal details, date of birth, and employee/business/student information up to date.',
                        'व्यक्तिगत विवरण, जन्म मिति र कर्मचारी / व्यवसायी / विद्यार्थी सम्बन्धी विवरण अद्यावधिक राख्नुहोस्।'
                      )}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#F5F8FC] border border-slate-200 text-[#102A43]">
                    {profile.hasPassword
                      ? t('Email & Password + Google', 'इमेल/पासवर्ड लगइन सक्रिय')
                      : t('Google Account Login', 'Google लगइन सक्रिय')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('Full Name *', 'पूरा नाम *')}</label>
                    <input
                      type="text"
                      required
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('Mobile Number', 'मोबाइल नम्बर')}</label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('Gender', 'लिङ्ग')}</label>
                    <select
                      value={profileForm.gender}
                      onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="">{t('Select Gender', 'लिङ्ग छान्नुहोस्')}</option>
                      <option value="Male">{t('Male', 'पुरुष')}</option>
                      <option value="Female">{t('Female', 'महिला')}</option>
                      <option value="Other">{t('Other', 'अन्य')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('Preferred Language', 'मनपर्ने भाषा')}</label>
                    <select
                      value={profileForm.preferredLanguage}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, preferredLanguage: e.target.value === 'ne' ? 'ne' : 'en' })
                      }
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="en">English</option>
                      <option value="ne">नेपाली (Nepali)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('Province', 'प्रदेश')}</label>
                    <select
                      value={profileForm.provinceId}
                      onChange={(e) => setProfileForm({ ...profileForm, provinceId: e.target.value, districtId: '' })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="">{t('Select Province', 'प्रदेश छान्नुहोस्')}</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.id}>{t(p.nameEn, p.nameNe)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('District', 'जिल्ला')}</label>
                    <select
                      value={profileForm.districtId}
                      onChange={(e) => setProfileForm({ ...profileForm, districtId: e.target.value })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="">{t('Select District', 'जिल्ला छान्नुहोस्')}</option>
                      {districts
                        .filter((d) => !profileForm.provinceId || d.provinceId === Number(profileForm.provinceId))
                        .map((d) => (
                          <option key={d.id} value={d.id}>{t(d.nameEn, d.nameNe)}</option>
                        ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">{t('Full Address (Municipality / Ward / Tole)', 'पूरा ठेगाना (नगरपालिका / वडा / टोल)')}</label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      placeholder={t('Municipality / Ward / Tole', 'नगरपालिका / वडा / टोल')}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <OccupationAndDobFields
                    dateOfBirth={profileForm.dateOfBirth}
                    onDateOfBirthChange={(val) => setProfileForm({ ...profileForm, dateOfBirth: val })}
                    occupationType={profileForm.occupationType}
                    onOccupationTypeChange={(val) => setProfileForm({ ...profileForm, occupationType: val })}
                    details={{
                      ...occDetails,
                      dobBs: occDetails.dobBs || profileForm.dobBs,
                    }}
                    onDetailsChange={(next) => {
                      setOccDetails(next);
                      if (next.dobBs !== profileForm.dobBs) {
                        setProfileForm((prev) => ({ ...prev, dobBs: next.dobBs }));
                      }
                    }}
                    showExtraPersonal={true}
                    requireOccupation={false}
                    useBsPicker={true}
                  />
                </div>

                {/* Our Partner Public Profile Fields */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-sm text-[#102A43]">
                        {t('Our Partner Identity & Office Details', 'हाम्रो साझेदार परिचय र कार्यालय विवरण')}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {t(
                          'Shown on Our Partner carousel, directory cards, and when you post videos/photos/text or answer questions.',
                          'हाम्रो साझेदार स्लाइड, निर्देशिका र पोस्टहरूमा देखिने सार्वजनिक परिचय।'
                        )}
                      </p>
                    </div>
                    <Link
                      to={`/partners/${encodeURIComponent(profile.uid)}`}
                      className="text-xs font-semibold text-[#2385D1] hover:underline"
                    >
                      {t('Open Public Profile →', 'सार्वजनिक प्रोफाइल →')}
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {t('Partner Position / Role', 'साझेदार पद / भूमिका')}
                      </label>
                      <input
                        type="text"
                        value={profileForm.partnerPosition}
                        onChange={(e) => setProfileForm({ ...profileForm, partnerPosition: e.target.value })}
                        placeholder="e.g. Regional Documentation Partner"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {t('Office Name', 'कार्यालयको नाम')}
                      </label>
                      <input
                        type="text"
                        value={profileForm.officeName}
                        onChange={(e) => setProfileForm({ ...profileForm, officeName: e.target.value })}
                        placeholder="e.g. Himalayan Citizen Desk Pvt. Ltd."
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {t('Office Address', 'कार्यालयको ठेगाना')}
                      </label>
                      <input
                        type="text"
                        value={profileForm.officeAddress}
                        onChange={(e) => setProfileForm({ ...profileForm, officeAddress: e.target.value })}
                        placeholder="e.g. Putalisadak-31, Kathmandu"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {t('Partner Headline', 'साझेदार शीर्षक')}
                      </label>
                      <input
                        type="text"
                        value={profileForm.headline}
                        onChange={(e) => setProfileForm({ ...profileForm, headline: e.target.value })}
                        placeholder="e.g. Lok Sewa & Document Partner"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">
                        {t('Expertise Topics', 'दक्षता विषयहरू')}
                      </label>
                      <input
                        type="text"
                        value={profileForm.expertise}
                        onChange={(e) => setProfileForm({ ...profileForm, expertise: e.target.value })}
                        placeholder="e.g. PSC Forms, Passport, Tax"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">
                        {t('Partner Bio', 'संक्षिप्त परिचय')}
                      </label>
                      <textarea
                        rows={2}
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                        placeholder={t(
                          'Tell citizens about your office and services you assist with...',
                          'कुन विषयमा सहयोग गर्न सक्नुहुन्छ लेख्नुहोस्...'
                        )}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {t('Profile Photo URL or Upload', 'प्रोफाइल फोटो')}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={profileForm.avatarUrl}
                          onChange={(e) => setProfileForm({ ...profileForm, avatarUrl: e.target.value })}
                          placeholder="https://... or upload"
                          className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                        />
                        <label className="px-3 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap">
                          {uploadingAvatar ? '...' : t('Upload Photo', 'फोटो अपलोड')}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={profileForm.isMentor}
                          onChange={(e) => setProfileForm({ ...profileForm, isMentor: e.target.checked })}
                          className="accent-[#159447]"
                        />
                        <span>{t('Available in Our Partner Directory', 'हाम्रो साझेदार निर्देशिकामा सक्रिय')}</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Link
                    to="/update-account"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#159447] hover:underline"
                  >
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    <span>{t('Update Your Account Details (Quick Form) →', 'तपाईंको खाता विवरण अद्यावधिक →')}</span>
                  </Link>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg"
                  >
                    {t('Save Complete Profile', 'पूर्ण प्रोफाइल सुरक्षित गर्नुहोस्')}
                  </button>
                </div>
              </form>

              {/* Right Column: Privacy Controls, Security & Data Export */}
              <div className="lg:col-span-5 space-y-6">
                {/* Privacy Preferences Center */}
                <form
                  onSubmit={handleSavePrivacy}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#159447]" aria-hidden="true" />
                    <div>
                      <h2 className="font-display font-bold text-lg text-[#102A43]">
                        {t('Privacy & Consent Controls', 'गोपनीयता र सहमति नियन्त्रण')}
                      </h2>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#102A43]">
                      {t('Profile & Occupation Visibility', 'प्रोफाइल र पेशा विवरण दृश्यता')}
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-xs">
                      <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-[#F5F8FC] cursor-pointer">
                        <input
                          type="radio"
                          name="operatorVisibility"
                          checked={privacyForm.operatorVisibility === 'assigned_only'}
                          onChange={() =>
                            setPrivacyForm({ ...privacyForm, operatorVisibility: 'assigned_only' })
                          }
                          className="mt-0.5 accent-[#159447]"
                        />
                        <span>
                          <strong className="text-[#102A43]">
                            {t('Assigned Service Operators Only', 'तोकिएको सेवा सहायकलाई मात्र')}
                          </strong>
                          <span className="block text-[11px] text-slate-500">
                            {t(
                              'Only staff handling your active assistance request can view your profile.',
                              'तपाईंको सक्रिय अनुरोधमा खटिएको कर्मचारीले मात्र देख्न सक्नेछ।'
                            )}
                          </span>
                        </span>
                      </label>
                      <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-[#F5F8FC] cursor-pointer">
                        <input
                          type="radio"
                          name="operatorVisibility"
                          checked={privacyForm.operatorVisibility === 'private'}
                          onChange={() =>
                            setPrivacyForm({ ...privacyForm, operatorVisibility: 'private' })
                          }
                          className="mt-0.5 accent-[#159447]"
                        />
                        <span>
                          <strong className="text-[#102A43]">
                            {t('Strictly Private (Minimal Mode)', 'पूर्ण गोप्य (न्यूनतम विवरण)')}
                          </strong>
                          <span className="block text-[11px] text-slate-500">
                            {t(
                              'Keep occupation and optional profile details private unless explicitly submitted in a request.',
                              'अनुरोधमा स्पष्ट पेश नगरेसम्म पेशा र ऐच्छिक विवरण गोप्य राख्नुहोस्।'
                            )}
                          </span>
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1 text-xs">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-slate-700">
                        {t('Auto-fill saved details in service requests', 'सेवा अनुरोध फारममा विवरण स्वतः भर्ने')}
                      </span>
                      <input
                        type="checkbox"
                        checked={privacyForm.autoFillServiceForms}
                        onChange={(e) =>
                          setPrivacyForm({ ...privacyForm, autoFillServiceForms: e.target.checked })
                        }
                        className="accent-[#159447]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-slate-700">
                        {t('Receive service status alerts via Email', 'इमेल मार्फत सेवा स्थिति सूचना पाउने')}
                      </span>
                      <input
                        type="checkbox"
                        checked={privacyForm.emailNotifications}
                        onChange={(e) =>
                          setPrivacyForm({ ...privacyForm, emailNotifications: e.target.checked })
                        }
                        className="accent-[#159447]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-slate-700">
                        {t('Receive urgent SMS / Phone updates', 'मोबाइल SMS मार्फत जरुरी जानकारी पाउने')}
                      </span>
                      <input
                        type="checkbox"
                        checked={privacyForm.smsNotifications}
                        onChange={(e) =>
                          setPrivacyForm({ ...privacyForm, smsNotifications: e.target.checked })
                        }
                        className="accent-[#159447]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-slate-700">
                        {t('Retain document upload history in Vault', 'कागजात वालेट इतिहास सुरक्षित राख्ने')}
                      </span>
                      <input
                        type="checkbox"
                        checked={privacyForm.retainDocumentHistory}
                        onChange={(e) =>
                          setPrivacyForm({ ...privacyForm, retainDocumentHistory: e.target.checked })
                        }
                        className="accent-[#159447]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-slate-700">
                        {t('Important government notice & guide announcements', 'महत्वपूर्ण सार्वजनिक सूचना जानकारी')}
                      </span>
                      <input
                        type="checkbox"
                        checked={privacyForm.marketingUpdates}
                        onChange={(e) =>
                          setPrivacyForm({ ...privacyForm, marketingUpdates: e.target.checked })
                        }
                        className="accent-[#159447]"
                      />
                    </label>
                  </div>

                  {privacyForm.consentUpdatedAt && (
                    <div className="text-[11px] text-slate-500">
                      {t('Preferences last saved:', 'अन्तिम अद्यावधिक:')}{' '}
                      {new Date(privacyForm.consentUpdatedAt).toLocaleString()}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full px-4 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold rounded-lg"
                  >
                    {t('Save Privacy Preferences', 'गोपनीयता सेटिङ सुरक्षित गर्नुहोस्')}
                  </button>
                </form>

                {/* Change / Set Login Password */}
                <form
                  onSubmit={handleUpdatePassword}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#102A43]" aria-hidden="true" />
                    <h2 className="font-display font-bold text-base text-[#102A43]">
                      {profile.hasPassword
                        ? t('Change Login Password', 'लगइन पासवर्ड परिवर्तन')
                        : t('Set Email Login Password', 'इमेल लगइन पासवर्ड राख्नुहोस्')}
                    </h2>
                  </div>
                  {profile.hasPassword && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">{t('Current Password', 'हालको पासवर्ड')}</label>
                      <input
                        type="password"
                        required
                        value={pwForm.currentPassword}
                        onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('New Password (Min 8 chars)', 'नयाँ पासवर्ड')}</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('Confirm New Password', 'पासवर्ड पुष्टि')}</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={pwForm.confirmPassword}
                      onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <button type="submit" className="w-full px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg">
                    {t('Update Password', 'पासवर्ड सुरक्षित गर्नुहोस्')}
                  </button>
                </form>

                {/* Lifetime Citizen Record & Personal Data Export */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                      <h2 className="font-display font-bold text-base text-[#102A43]">
                        {t('Lifetime Citizen Record & Data Export', 'आजीवन नागरिक अभिलेख र डेटा निर्यात')}
                      </h2>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#159447]">
                      {t('Lifetime Retained', 'आजीवन सुरक्षित')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t(
                      'Your verified citizen account and login history are preserved permanently for service continuity. Download a complete machine-readable JSON copy of your record anytime.',
                      'तपाईंको प्रमाणित नागरिक खाता र लगइन अभिलेख सेवा निरन्तरताका लागि आजीवन सुरक्षित राखिन्छ। तपाईंले जुनसुकै बेला आफ्नो पूर्ण विवरण JSON फाइलमा डाउनलोड गर्न सक्नुहुन्छ।'
                    )}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 bg-[#F5F8FC] border border-slate-200 rounded-lg p-3 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-500">{t('Record ID', 'अभिलेख नम्बर')}</div>
                      <div className="font-mono-tabular font-semibold text-[#102A43]">
                        #{profile.id || 'CLOUD'} · {profile.authProvider || 'google'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">{t('Recorded Logins', 'कुल लगइन')}</div>
                      <div className="font-mono-tabular font-semibold text-[#102A43]">
                        {profile.loginCount ?? 1}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">{t('Member Since', 'सदस्य मिति')}</div>
                      <div className="font-mono-tabular text-[#102A43]">
                        {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">{t('Last Sign-In', 'अन्तिम लगइन')}</div>
                      <div className="font-mono-tabular text-[#102A43]">
                        {profile.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString() : 'Active now'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportMyData}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Download My Complete Record (JSON)', 'मेरो पूर्ण अभिलेख डाउनलोड (JSON)')}</span>
                    </button>
                    <Link to="/privacy-policy" className="text-xs font-semibold text-[#2385D1] hover:underline">
                      {t('Privacy Policy', 'गोपनीयता नीति')}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      </div>

      {/* PRINTABLE CITIZEN DOCUMENTS MODAL */}
      {showPrintModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2D6B]/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
          aria-label={t('Print Your Citizen Documents', 'नागरिक कागजात प्रिन्ट गर्नुहोस्')}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border-2 border-[#FACC15] overflow-hidden my-auto print:shadow-none print:border-0 print:rounded-none">
            {/* Modal Control Bar (Hidden in Print) */}
            <div className="bg-gradient-to-r from-[#0B2D6B] via-[#102A43] to-[#159447] text-white px-5 py-4 border-b-4 border-[#FACC15] flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-2.5">
                <Printer className="w-5 h-5 text-[#FACC15]" aria-hidden="true" />
                <div>
                  <h2 className="font-display font-black text-lg">
                    {t('Print Your Saved Citizen Documents', 'तपाईंका सुरक्षित नागरिक कागजात प्रिन्ट गर्नुहोस्')}
                  </h2>
                  <p className="text-xs text-white/85">
                    {t(
                      `${citizenDocuments.length} wallet document(s) and ${documents.length} service attachment(s) ready.`,
                      `${citizenDocuments.length} कागजात र ${documents.length} सेवा फाइल प्रिन्टका लागि तयार छन्।`
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#111827] text-sm font-black shadow-sm transition-colors"
                >
                  <Printer className="w-4 h-4 text-[#0B2D6B]" aria-hidden="true" />
                  <span>{t('Print Now', 'प्रिन्ट गर्नुहोस्')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Print Content Sheet */}
            <div className="p-6 sm:p-8 space-y-6 max-h-[82vh] overflow-y-auto print:max-h-none print:overflow-visible print:p-4">
              <div className="border-b-2 border-[#0B2D6B] pb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-widest text-[#EA580C]">
                    NAGRIKSEWA.COM · {t('Citizen Document Dossier', 'नागरिक कागजात अभिलेख')}
                  </div>
                  <h3 className="font-display font-black text-2xl text-[#0B2D6B] mt-0.5">
                    {profile.fullName || profile.email}
                  </h3>
                  <div className="text-xs text-slate-600 mt-1">
                    {profile.email} {profile.phone ? `· ${profile.phone}` : ''}{' '}
                    {profile.address ? `· ${profile.address}` : ''}
                  </div>
                </div>
                <div className="text-xs font-mono-tabular text-slate-600">
                  {t('Printed:', 'प्रिन्ट मिति:')} {new Date().toLocaleDateString()}
                </div>
              </div>

              {citizenDocuments.length === 0 && documents.length === 0 ? (
                <div className="bg-[#F8FAFC] border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-3 print:hidden">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" aria-hidden="true" />
                  <h4 className="font-display font-extrabold text-lg text-[#0B2D6B]">
                    {t('No Citizen Documents Saved Yet', 'अहिलेसम्म कुनै कागजात सेभ गरिएको छैन')}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                    {t(
                      'Visit Citizen Services to upload your Citizenship, NID, Passport, Driving License, or Academic Certificates directly onto the service cards.',
                      'नागरिकता, NID, पासपोर्ट, लाइसेन्स वा शैक्षिक प्रमाणपत्र अपलोड गर्न नागरिक सेवा पृष्ठमा जानुहोस्।'
                    )}
                  </p>
                  <Link
                    to="/services"
                    onClick={() => setShowPrintModal(false)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2D6B] text-white text-sm font-black"
                  >
                    <span>{t('Go to Citizen Services', 'नागरिक सेवामा जानुहोस्')}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  {citizenDocuments.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="font-display font-extrabold text-base text-[#0B2D6B]">
                        {t('Saved Citizen Documents', 'सुरक्षित गरिएका नागरिक कागजातहरू')} ({citizenDocuments.length})
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {citizenDocuments.map((doc) => {
                          const catMeta = getNagarikCategory(doc.categoryCode);
                          const previewUrl = docPreviewUrls[doc.id];
                          return (
                            <div
                              key={doc.id}
                              className="border-2 border-slate-200 rounded-xl overflow-hidden bg-white break-inside-avoid"
                            >
                              {previewUrl ? (
                                <div className="bg-slate-50 border-b border-slate-200 p-2">
                                  <img
                                    src={previewUrl}
                                    alt={doc.title}
                                    className="w-full max-h-64 object-contain mx-auto rounded"
                                  />
                                </div>
                              ) : (
                                <div className="bg-[#F8FAFC] border-b border-slate-200 p-5 flex items-center gap-3">
                                  <FileText className="w-8 h-8 text-[#0B2D6B] shrink-0" aria-hidden="true" />
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-[#0B2D6B] truncate">{doc.fileName}</div>
                                    <div className="text-[11px] text-slate-500">{doc.mimeType || 'Document File'}</div>
                                  </div>
                                </div>
                              )}
                              <div className="p-4 space-y-1.5 text-xs">
                                <div className="font-extrabold text-[11px] uppercase text-[#159447]">
                                  {t(catMeta.nameEn, catMeta.nameNe)}
                                </div>
                                <div className="font-bold text-sm text-[#102A43]">{doc.title}</div>
                                {doc.documentNumber && (
                                  <div className="font-mono-tabular text-slate-700">
                                    <strong>{t('Doc No:', 'कागजात नं:')}</strong> {doc.documentNumber}
                                  </div>
                                )}
                                {doc.issuingAuthority && (
                                  <div className="text-slate-700">
                                    <strong>{t('Issued By:', 'जारी कार्यालय:')}</strong> {doc.issuingAuthority}
                                  </div>
                                )}
                                {(doc.issuedDate || doc.expiryDate) && (
                                  <div className="font-mono-tabular text-slate-600">
                                    {doc.issuedDate ? `${t('Issued:', 'जारी:')} ${doc.issuedDate}` : ''}
                                    {doc.issuedDate && doc.expiryDate ? ' · ' : ''}
                                    {doc.expiryDate ? `${t('Expiry:', 'म्याद:')} ${doc.expiryDate}` : ''}
                                  </div>
                                )}
                                <div className="pt-2 print:hidden">
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadCitizenDoc(doc)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2D6B] text-white text-xs font-bold"
                                  >
                                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{t('Download File', 'फाइल डाउनलोड')}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {documents.length > 0 && (
                    <div className="space-y-2 border-t border-slate-200 pt-4">
                      <h4 className="font-display font-extrabold text-base text-[#0B2D6B]">
                        {t('Service Application Attachments', 'सेवा आवेदनका संलग्न फाइलहरू')} ({documents.length})
                      </h4>
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                        {documents.map((d) => (
                          <div key={d.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <div className="font-bold text-[#102A43]">{d.fileName}</div>
                              <div className="text-slate-500 font-mono-tabular">
                                {(d.fileSize / 1024).toFixed(1)} KB · {d.documentKind}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(d)}
                              className="print:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#102A43] text-white font-bold"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('Download', 'डाउनलोड')}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
