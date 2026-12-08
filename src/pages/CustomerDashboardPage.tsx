import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ambulance,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  CreditCard,
  Download,
  Droplets,
  FileHeart,
  FileText,
  FlaskConical,
  FolderLock,
  GraduationCap,
  HeartPulse,
  Hospital,
  Image as ImageIcon,
  Lock,
  Package,
  Pencil,
  Pill,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Store,
  Trash2,
  User,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData, type VacancyItem } from '../context/DataContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { PscApplicantForm } from '../components/PscApplicantForm';
import { CitizenDocumentWallet, type CitizenVaultDoc } from '../components/CitizenDocumentWallet';
import { OccupationAndDobFields } from '../components/OccupationAndDobFields';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SeoHead } from '../components/SeoHead';
import { MyBusinessManager } from '../components/MyBusinessManager';
import { getSafeUrl } from '../lib/media';
import { getDivisionMeta } from '../lib/bookingCatalog';
import {
  EMPTY_PSC_APPLICANT_DETAILS,
  parsePscApplicantDetails,
  type PscApplicantDetails,
} from '../lib/applicantProfile';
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
    | 'psc_profile'
    | 'requests'
    | 'bookings'
    | 'courses'
    | 'orders'
    | 'business'
    | 'wecare'
    | 'mentors'
    | 'vacancies'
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

interface DashShopOrderItem {
  productId: number;
  slug: string;
  sku: string;
  titleEn: string;
  titleNe: string;
  imageUrl: string;
  variant: string;
  quantity: number;
  unitPriceNpr: number;
  lineTotalNpr: number;
}

interface DashShopOrder {
  id: number;
  orderNo: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  province: string;
  district: string;
  shippingAddress: string;
  itemsJson: string;
  subtotalNpr: number;
  deliveryFeeNpr: number;
  totalNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
  orderStatus: string;
  customerNote: string;
  adminNotes: string;
  createdAt: string;
}

interface DashCourseEnrollment {
  id: number;
  enrollmentNo: string;
  courseId: number;
  courseSlug: string;
  courseTitle: string;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  amountNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
  enrollmentStatus: string;
  studentNote: string;
  adminNotes: string;
  createdAt: string;
}

interface DashWecareBooking {
  id: number;
  referenceNo: string;
  bookingType: string;
  title: string;
  patientName: string;
  patientPhone: string;
  preferredDate: string;
  preferredSlot: string;
  amountNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
  status: string;
  prescriptionStorageKey: string;
  prescriptionFileName: string;
  adminNotes: string;
  createdAt: string;
}

interface DashWecareRecord {
  id: number;
  recordNo: string;
  recordType: string;
  title: string;
  doctorOrLabName: string;
  visitDate: string;
  bloodPressure: string;
  bloodGroup: string;
  diagnosisSummary: string;
  fileStorageKey: string;
  fileName: string;
  createdAt: string;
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

interface DashJobApplication {
  id: number;
  applicationNo: string;
  vacancyId: number;
  vacancySlug: string;
  jobTitle: string;
  organizationName: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  location: string;
  highestQualification: string;
  experienceSummary: string;
  expectedSalary: string;
  coverLetter: string;
  portfolioUrl: string;
  resumeStorageKey: string;
  resumeFileName: string;
  status: string;
  adminNotes: string;
  createdAt: string;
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

const EMPTY_DASH_JOB_FORM = {
  titleEn: '',
  titleNe: '',
  organizationEn: '',
  organizationNe: '',
  category: 'IT & Software',
  employmentType: 'Full-Time',
  experienceLevel: '1-3 Years / Mid Level',
  openingsCount: 1,
  qualificationEn: '',
  locationEn: 'Kathmandu / Nepal',
  descriptionEn: '',
  salary: 'Negotiable / Competitive',
  deadline: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
  imageUrl: '',
  videoUrl: '',
  contactEmail: '',
  contactPhone: '',
};

export function CustomerDashboardPage({ section = 'overview' }: DashboardProps) {
  const { lang, setLang, t } = useLanguage();
  const { user, profile, loading, authFetch, refreshProfile } = useAuth();
  const { provinces, districts, shopCategories, courseCategories, refreshData } = useData();
  const { totalCount: cartCount, subtotalNpr: cartSubtotal, setIsDrawerOpen } = useCart();

  const [activeTab, setActiveTab] = useState(section === 'requests' ? 'bookings' : section);
  const [requests, setRequests] = useState<DashRequest[]>([]);
  const [bookings, setBookings] = useState<DashBooking[]>([]);
  const [courseEnrollments, setCourseEnrollments] = useState<DashCourseEnrollment[]>([]);
  const [payingEnrollmentId, setPayingEnrollmentId] = useState<number | null>(null);
  const [shopOrders, setShopOrders] = useState<DashShopOrder[]>([]);
  const [payingShopOrderId, setPayingShopOrderId] = useState<number | null>(null);
  const [wecareBookings, setWecareBookings] = useState<DashWecareBooking[]>([]);
  const [wecareRecords, setWecareRecords] = useState<DashWecareRecord[]>([]);
  const [payingWecareId, setPayingWecareId] = useState<number | null>(null);
  const [myPostedJobs, setMyPostedJobs] = useState<VacancyItem[]>([]);
  const [myJobApplications, setMyJobApplications] = useState<DashJobApplication[]>([]);
  const [myReceivedJobApplications, setMyReceivedJobApplications] = useState<DashJobApplication[]>([]);
  const [communitySummary, setCommunitySummary] = useState<DashCommunitySummary>({
    postsCount: 0,
    repliesCount: 0,
    followersCount: 0,
    followingCount: 0,
    myPosts: [],
  });
  const [showDashJobForm, setShowDashJobForm] = useState(false);
  const [editingDashJobId, setEditingDashJobId] = useState<number | null>(null);
  const [dashJobForm, setDashJobForm] = useState({ ...EMPTY_DASH_JOB_FORM });
  const [uploadingDashJobMedia, setUploadingDashJobMedia] = useState<'image' | 'video' | null>(null);
  const [savingDashJob, setSavingDashJob] = useState(false);
  const [confirmDeleteDashJobId, setConfirmDeleteDashJobId] = useState<number | null>(null);
  const [expandedBookingId, setExpandedBookingId] = useState<number | null>(null);
  const [payingBookingId, setPayingBookingId] = useState<number | null>(null);
  const [documents, setDocuments] = useState<DashDoc[]>([]);
  const [citizenDocuments, setCitizenDocuments] = useState<CitizenVaultDoc[]>([]);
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
  const [pscDetails, setPscDetails] = useState<PscApplicantDetails>(EMPTY_PSC_APPLICANT_DETAILS);

  useEffect(() => {
    setActiveTab(section === 'requests' ? 'bookings' : section);
  }, [section]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        fullName: profile.fullName || '',
        phone: profile.phone || '',
        gender: profile.gender || '',
        address: profile.address || '',
        dateOfBirth: profile.dateOfBirth || '',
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
      if (profile.pscProfileJson) {
        setPscDetails(parsePscApplicantDetails(profile.pscProfileJson));
      }
    }
  }, [profile]);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const res = await authFetch('/api/dashboard/overview');
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
        setBookings(data.bookings || []);
        setCourseEnrollments(data.courseEnrollments || []);
        setShopOrders(data.shopOrders || []);
        setWecareBookings(data.wecareBookings || []);
        setWecareRecords(data.wecarePatientRecords || []);
        setMyPostedJobs(data.myPostedJobs || []);
        setMyJobApplications(data.myJobApplications || []);
        setMyReceivedJobApplications(data.myReceivedJobApplications || []);
        if (data.communitySummary) {
          setCommunitySummary(data.communitySummary);
        }
        setDocuments(data.documents || []);
        setCitizenDocuments(data.citizenDocuments || []);
        setNotifications(data.notifications || []);
        setPayments(data.payments || []);
      }
    } finally {
      setDataLoading(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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

  const handleSavePscProfile = async () => {
    const res = await authFetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        preferredLanguage: profileForm.preferredLanguage,
        pscProfileJson: JSON.stringify(pscDetails),
      }),
    });
    if (res.ok) {
      await refreshProfile();
      setMessage(
        t(
          'Complete PSC / Citizen Profile (Personal, Family, Academic & Experience) saved to your account.',
          'तपाईंको पूर्ण व्यक्तिगत, पारिवारिक, शैक्षिक र अनुभव विवरण सुरक्षित गरियो।'
        )
      );
    }
  };

  const handleDeletionRequest = async () => {
    const res = await authFetch('/api/me/deletion-request', { method: 'POST' });
    if (res.ok) {
      await refreshProfile();
      setMessage(
        t(
          'Account & data deletion request logged for review.',
          'खाता र डेटा मेटाउने अनुरोध समीक्षाका लागि दर्ता भयो।'
        )
      );
    }
  };

  const handleCancelDeletionRequest = async () => {
    const res = await authFetch('/api/me/deletion-request', { method: 'DELETE' });
    if (res.ok) {
      await refreshProfile();
      setMessage(
        t(
          'Account deletion request has been withdrawn.',
          'खाता मेटाउने अनुरोध फिर्ता लिइएको छ।'
        )
      );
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

  const handleCompleteShopOrderEsewa = async (orderId: number) => {
    setPayingShopOrderId(orderId);
    try {
      const res = await authFetch(`/api/shop/orders/${orderId}/esewa-pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'eSewa payment confirmation failed.');
      setMessage(
        t(
          'eSewa payment confirmed for your NagrikSewa Shop order.',
          'तपाईंको सपिङ अर्डरको eSewa भुक्तानी सफलतापूर्वक पुष्टि भयो।'
        )
      );
      await loadDashboard();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to complete eSewa payment.');
    } finally {
      setPayingShopOrderId(null);
    }
  };

  const handleCompleteEnrollmentEsewa = async (enrollmentId: number) => {
    setPayingEnrollmentId(enrollmentId);
    try {
      const res = await authFetch(`/api/academy/enrollments/${enrollmentId}/esewa-pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'eSewa payment confirmation failed.');
      setMessage(
        t(
          'eSewa payment verified — full video classes and syllabus PDFs unlocked.',
          'eSewa भुक्तानी सफल भयो — पूरा भिडियो कक्षा र PDF पाठ्यक्रम अनलक गरियो।'
        )
      );
      await loadDashboard();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to complete eSewa payment.');
    } finally {
      setPayingEnrollmentId(null);
    }
  };

  const handleCompleteWecareEsewa = async (bookingId: number) => {
    setPayingWecareId(bookingId);
    try {
      const res = await authFetch(`/api/wecare/bookings/${bookingId}/esewa-pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'eSewa payment confirmation failed.');
      setMessage(
        t(
          'eSewa healthcare payment verified for your Wecare4love booking.',
          'तपाईंको Wecare4love स्वास्थ्य बुकिङको eSewa भुक्तानी पुष्टि भयो।'
        )
      );
      await loadDashboard();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to complete eSewa payment.');
    } finally {
      setPayingWecareId(null);
    }
  };

  const handleDownloadWecareFile = async (apiPath: string, fileName: string) => {
    const res = await authFetch(apiPath);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'medical-document';
    a.click();
    URL.revokeObjectURL(url);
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

  const handleDashJobMediaUpload = async (file: File, kind: 'image' | 'video') => {
    setUploadingDashJobMedia(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setDashJobForm((prev) => (kind === 'image' ? { ...prev, imageUrl: data.url } : { ...prev, videoUrl: data.url }));
      setMessage(kind === 'image' ? t('Job banner uploaded!', 'फोटो अपलोड भयो!') : t('Job video uploaded!', 'भिडियो अपलोड भयो!'));
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to upload media.');
    } finally {
      setUploadingDashJobMedia(null);
    }
  };

  const handleSaveDashJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDashJob(true);
    try {
      const endpoint = editingDashJobId ? `/api/vacancies/${editingDashJobId}` : '/api/vacancies';
      const method = editingDashJobId ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dashJobForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save job post.');
      setMessage(
        editingDashJobId
          ? t('Your job vacancy post was updated.', 'तपाईंको रोजगारी विज्ञापन अद्यावधिक भयो।')
          : t('Your job vacancy post is now live!', 'तपाईंको रोजगारी विज्ञापन प्रकाशित भयो!')
      );
      setShowDashJobForm(false);
      setEditingDashJobId(null);
      setDashJobForm({
        ...EMPTY_DASH_JOB_FORM,
        contactEmail: profile?.email || '',
        contactPhone: profile?.phone || '',
      });
      await Promise.all([loadDashboard(), refreshData()]);
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'Unable to save job.');
    } finally {
      setSavingDashJob(false);
    }
  };

  const handleDeleteDashJob = async (jobId: number) => {
    const res = await authFetch(`/api/vacancies/${jobId}`, { method: 'DELETE' });
    setConfirmDeleteDashJobId(null);
    if (res.ok) {
      setMessage(t('Job post deleted.', 'रोजगारी विज्ञापन हटाइयो।'));
      await Promise.all([loadDashboard(), refreshData()]);
    }
  };

  const handleUpdateCandidateStatus = async (appId: number, status: string) => {
    const res = await authFetch(`/api/dashboard/job-applications/${appId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMessage(t('Candidate application status updated.', 'उम्मेदवारको स्थिति अद्यावधिक भयो।'));
      await loadDashboard();
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <SeoHead title="Sign In Required" />
        <h1 className="font-display font-bold text-2xl text-[#102A43]">
          {t('Customer Dashboard Sign-In Required', 'ड्यासबोर्ड हेर्न लगइन आवश्यक छ')}
        </h1>
        <p className="text-sm text-slate-600">
          {t('Please sign in to view your requests, documents, and notifications.', 'आफ्नो अनुरोध, कागजात र सूचना हेर्न लगइन गर्नुहोस्।')}
        </p>
        <Link to="/login" className="inline-block px-5 py-2.5 bg-[#102A43] text-white text-sm font-semibold rounded-lg">
          {t('Go to Sign In', 'लगइन पृष्ठमा जानुहोस्')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title={t('Customer Dashboard', 'नागरिक ड्यासबोर्ड')} />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#102A43]">
            {t('Citizen Dashboard', 'नागरिक सेवा ड्यासबोर्ड')}
          </h1>
          <div className="text-xs text-slate-500 mt-1">
            {profile.email} · Role: {profile.role}
          </div>
        </div>
        <Link
          to="/request-service"
          className="px-4 py-2.5 bg-[#159447] text-white text-sm font-semibold rounded-lg whitespace-nowrap"
        >
          {t('+ New Assistance Request', '+ नयाँ सहायता अनुरोध')}
        </Link>
      </div>

      {message && (
        <div className="mb-6 p-3.5 bg-[#F5F8FC] border border-[#2385D1]/40 rounded-xl text-sm text-[#102A43]">
          {message}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 mb-6 border-b border-slate-200 pb-3">
        {(
          [
            { key: 'overview', en: 'Overview', ne: 'सारांश', icon: FileText },
            {
              key: 'bookings',
              en: `Services Taken & Bookings (${bookings.length + requests.length})`,
              ne: `लिएका सेवा र बुकिङ (${bookings.length + requests.length})`,
              icon: CreditCard,
            },
            {
              key: 'courses',
              en: `Education Courses (${courseEnrollments.length})`,
              ne: `शिक्षा कोर्स (${courseEnrollments.length})`,
              icon: BookOpen,
            },
            {
              key: 'orders',
              en: `Shop & My Orders (${shopOrders.length})`,
              ne: `पसल र मेरा अर्डर (${shopOrders.length})`,
              icon: ShoppingBag,
            },
            {
              key: 'business',
              en: 'My Business & Products',
              ne: 'मेरो व्यवसाय र सामान',
              icon: Store,
            },
            {
              key: 'wecare',
              en: `Wecare4love Health (${wecareBookings.length + wecareRecords.length})`,
              ne: `Wecare4love स्वास्थ्य (${wecareBookings.length + wecareRecords.length})`,
              icon: HeartPulse,
            },
            {
              key: 'vacancies',
              en: `Job Vacancy (${myPostedJobs.length + myJobApplications.length})`,
              ne: `रोजगारी र आवेदन (${myPostedJobs.length + myJobApplications.length})`,
              icon: Briefcase,
            },
            {
              key: 'mentors',
              en: `Our Partner (${communitySummary.postsCount})`,
              ne: `हाम्रो साझेदार (${communitySummary.postsCount})`,
              icon: Users,
            },
            { key: 'psc_profile', en: 'PSC / Full Applicant Data', ne: 'लोक सेवा / पूर्ण विवरण', icon: GraduationCap },
            {
              key: 'documents',
              en: `Documents & Wallet (${citizenDocuments.length + documents.length})`,
              ne: `कागजात वालेट (${citizenDocuments.length + documents.length})`,
              icon: FolderLock,
            },
            { key: 'notifications', en: `Notifications (${notifications.length})`, ne: `सूचना (${notifications.length})`, icon: Bell },
            { key: 'profile', en: 'Account & Privacy', ne: 'खाता र गोपनीयता', icon: User },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-[#102A43] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t(tab.en, tab.ne)}</span>
            </button>
          );
        })}
      </div>

      {dataLoading ? (
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Enrolled Courses', 'भर्ना कोर्स')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#2385D1] mt-1">{courseEnrollments.length}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Shop Orders', 'सपिङ अर्डर')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#159447] mt-1">{shopOrders.length}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Bookings & eSewa Bills', 'बुकिङ र eSewa बिल')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#0284C7] mt-1">{bookings.length}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Job Posts / Apps', 'रोजगारी र आवेदन')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#1D4ED8] mt-1">
                    {myPostedJobs.length + myJobApplications.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Partner Posts / Replies', 'साझेदार पोस्ट')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#0F766E] mt-1">
                    {communitySummary.postsCount + communitySummary.repliesCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Wallet Docs', 'वालेट कागजात')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#102A43] mt-1">
                    {citizenDocuments.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Wecare4love Health', 'Wecare4love स्वास्थ्य')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#D93829] mt-1">
                    {wecareBookings.length + wecareRecords.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">{t('Unread Alerts', 'नपढिएका सूचना')}</div>
                  <div className="font-mono-tabular font-bold text-2xl text-[#159447] mt-1">
                    {notifications.filter((n) => !n.isRead).length}
                  </div>
                </div>
              </div>

              {/* Quick Job Vacancy & Mentor Q&A Banners */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#1D4ED8]">
                      {t('Job Vacancy · Post Jobs (Photo/Video/Text) · Apply with CV', 'रोजगारी विज्ञापन · फोटो/भिडियो पोस्ट र प्रत्यक्ष आवेदन')}
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#102A43] mt-0.5">
                      {t('My Posted Jobs & Job Applications', 'मेरा रोजगारी विज्ञापन र आवेदनहरू')}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      {t(
                        `You have posted ${myPostedJobs.length} job(s), received ${myReceivedJobApplications.length} candidate(s), and submitted ${myJobApplications.length} job application(s).`,
                        `तपाईंले ${myPostedJobs.length} रोजगारी पोस्ट गर्नुभएको छ र ${myJobApplications.length} आवेदन दिनुभएको छ।`
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDashJobForm(true);
                        setActiveTab('vacancies');
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-xs font-semibold"
                    >
                      {t('+ Post Job Vacancy', '+ रोजगारी पोस्ट')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('vacancies')}
                      className="px-4 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200 text-[#102A43] text-xs font-semibold"
                    >
                      {t('Manage Jobs & Apps →', 'व्यवस्थापन →')}
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#EA580C]">
                      {t('Business Near Me · Local Storefront & Pricing', 'नजिकैको व्यवसाय · पसल तथा मूल्य व्यवस्थापन')}
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#102A43] mt-0.5">
                      {t('Create Your Business Profile & Sell Services/Products', 'आफ्नो व्यवसाय प्रोफाइल बनाउनुहोस् र सेवा/सामान बेच्नुहोस्')}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      {t(
                        'List your shop, workshop, clinic, hotel, or consultancy under 14+ categories, upload photos, set NPR prices, and manage inquiries.',
                        '१४+ श्रेणीमध्ये आफ्नो व्यवसाय दर्ता गरी सामान र सेवाको मूल्य (NPR) राख्नुहोस्।'
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('business')}
                      className="px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-semibold"
                    >
                      {t('Open My Business Studio', 'मेरो व्यवसाय खोल्नुहोस्')}
                    </button>
                    <Link
                      to="/business-near-me"
                      className="px-4 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200 text-[#102A43] text-xs font-semibold"
                    >
                      {t('Browse Directory →', 'निर्देशिका हेर्नुहोस् →')}
                    </Link>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#0F766E]">
                      {t('Our Partner Network · Followers · Video & Image Guides', 'हाम्रो साझेदार सञ्जाल · फलोअर्स')}
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#102A43] mt-0.5">
                      {t('My Partner Profile, Questions & Posts', 'मेरो साझेदार प्रोफाइल, प्रश्नोत्तर र पोस्टहरू')}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      {t(
                        `${communitySummary.followersCount} followers · Following ${communitySummary.followingCount} partners · ${communitySummary.postsCount} posts & ${communitySummary.repliesCount} replies.`,
                        `${communitySummary.followersCount} फलोअर्स · ${communitySummary.postsCount} पोस्ट र ${communitySummary.repliesCount} उत्तरहरू।`
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/partners"
                      className="px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115e59] text-white text-xs font-semibold"
                    >
                      {t('Open Our Partner Feed', 'साझेदार फिड खोल्नुहोस्')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveTab('mentors')}
                      className="px-4 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200 text-[#102A43] text-xs font-semibold"
                    >
                      {t('My Partner Progress →', 'साझेदार प्रगति →')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Wecare4love Hospital & Patient Records Banner */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#D93829]">
                    {t('Wecare4love · Doctors · Telemedicine · Lab & X-Ray · Pharmacy · Blood · Ambulance', 'Wecare4love · डाक्टर · टेलिमेडिसिन · ल्याब · फार्मेसी · एम्बुलेन्स')}
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#102A43] mt-0.5">
                    {t('My Hospital Care Bookings & Patient Health Records Vault', 'मेरा स्वास्थ्य बुकिङ र बिरामी स्वास्थ्य अभिलेख भोल्ट')}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t(
                      `You have ${wecareBookings.length} health booking(s) and ${wecareRecords.length} stored medical record(s).`,
                      `तपाईंको ${wecareBookings.length} स्वास्थ्य बुकिङ र ${wecareRecords.length} सुरक्षित स्वास्थ्य अभिलेख छन्।`
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to="/wecare4love"
                    className="px-4 py-2 rounded-lg bg-[#D93829] hover:bg-[#b92c20] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    {t('Open Wecare4love Portal', 'Wecare4love खोल्नुहोस्')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveTab('wecare')}
                    className="px-4 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200 hover:border-[#D93829] text-[#102A43] text-xs font-semibold whitespace-nowrap"
                  >
                    {t('View My Health Records →', 'मेरा अभिलेख हेर्नुहोस् →')}
                  </button>
                </div>
              </div>

              {/* Quick Academy Learning Banner */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#2385D1]">
                    {t('Lok Sewa · Play Group–Class 12 · AI & Computer Academy', 'लोक सेवा · प्ले ग्रुप–कक्षा १२ · AI र कम्प्युटर एकेडेमी')}
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#102A43] mt-0.5">
                    {t('My Education Courses, Videos & PDF Notes', 'मेरा शिक्षा कोर्स, भिडियो कक्षा र PDF नोट्स')}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {courseEnrollments.length > 0
                      ? t(
                          `You have ${courseEnrollments.length} course enrollment(s). Open your classroom videos and syllabus PDFs anytime.`,
                          `तपाईंको ${courseEnrollments.length} कोर्स भर्ना छ। जुनसुकै बेला भिडियो र PDF हेर्नुहोस्।`
                        )
                      : t(
                          'Browse Lok Sewa, School Classes (PG–12), AI Training & Computer IT courses with PDFs and video lectures.',
                          'लोक सेवा, विद्यालय (PG–१२), AI र कम्प्युटर कोर्सका PDF र भिडियो कक्षाहरू हेर्नुहोस्।'
                        )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to="/courses"
                    className="px-4 py-2 rounded-lg bg-[#2385D1] hover:bg-[#1b6fb1] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    {t('Browse All Courses', 'सबै कोर्स हेर्नुहोस्')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveTab('courses')}
                    className="px-4 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200 hover:border-[#2385D1] text-[#102A43] text-xs font-semibold whitespace-nowrap"
                  >
                    {t('Open My Courses →', 'मेरा कोर्स खोल्नुहोस् →')}
                  </button>
                </div>
              </div>

              {/* Recent Taken Bookings & eSewa Bills Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#159447]">
                      {t('Flights · Bus/EV Reserve · Marketing · Study Abroad · eSewa Bills', 'उडान · बस/EV · मार्केटिङ · विदेश अध्ययन · eSewa बिल')}
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#102A43] mt-0.5">
                      {t('My Recent Bookings & eSewa Services Taken', 'मैले लिएका हालका सेवा र बुकिङहरू')}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/book-services"
                      className="px-3.5 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold rounded-lg"
                    >
                      {t('+ Book Service / Pay Bill', '+ नयाँ सेवा / बिल')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bookings')}
                      className="px-3.5 py-2 bg-[#F5F8FC] border border-slate-200 text-[#102A43] text-xs font-semibold rounded-lg hover:border-[#2385D1]"
                    >
                      {t('View All Taken Services →', 'सबै लिएका सेवा हेर्नुहोस् →')}
                    </button>
                  </div>
                </div>

                {bookings.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    {t(
                      'No flight, Bus/EV charter, digital marketing, study abroad, or eSewa gov billing orders taken yet.',
                      'तपाईंले अहिलेसम्म कुनै उडान, बस/EV, मार्केटिङ, अध्ययन परामर्श वा eSewa बिल सेवा लिनुभएको छैन।'
                    )}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {bookings.slice(0, 5).map((bk) => {
                      const divMeta = getDivisionMeta(bk.division);
                      return (
                        <div key={bk.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                                style={{ backgroundColor: divMeta.accentHex }}
                              >
                                {t(divMeta.shortEn, divMeta.shortNe)}
                              </span>
                              <span className="font-semibold text-[#102A43]">{bk.serviceTitle}</span>
                            </div>
                            <div className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                              {bk.referenceNo} · NPR {bk.amountNpr.toLocaleString()} · {bk.paymentProvider.toUpperCase()} ({bk.paymentStatus})
                            </div>
                          </div>
                          <div className="text-xs font-semibold text-[#159447]">
                            {formatNepaliStatus(bk.status, lang)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#159447]">
                    {t('Nagarik App–Style Vault', 'नागरिक एप जस्तै कागजात भण्डार')}
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#102A43] mt-0.5">
                    {t('Personal Citizen Document Wallet', 'व्यक्तिगत नागरिक कागजात वालेट')}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    {t(
                      'Upload, update, preview, or remove Citizenship, NID, Passport, Driving License, PAN, Academic Certificates, Lalpurja, and Bluebook anytime.',
                      'नागरिकता, राष्ट्रिय परिचयपत्र, राहदानी, लाइसेन्स, प्यान, शैक्षिक प्रमाणपत्र, लालपुर्जा र ब्लुबुक सुरक्षित राख्नुहोस्, अद्यावधिक गर्नुहोस् वा हटाउनुहोस्।'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                >
                  <FolderLock className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Open Document Wallet', 'कागजात वालेट खोल्नुहोस्')}</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display font-bold text-lg text-[#102A43] mb-3">
                  {t('Recent NagrikSewa Assistance Requests', 'पछिल्ला कागजात सहायता अनुरोधहरू')}
                </h2>
                {requests.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    {t('You have not submitted any assistance requests yet.', 'तपाईंले अहिलेसम्म कुनै सहायता अनुरोध पेश गर्नुभएको छैन।')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {requests.slice(0, 5).map((r) => (
                      <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <div className="font-semibold text-[#102A43]">{r.serviceTitle}</div>
                          <div className="text-xs text-slate-500 font-mono-tabular">{r.referenceNo}</div>
                        </div>
                        <div className="text-xs font-semibold text-[#159447]">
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
              {/* Section A: Travel, Transport/EV, Marketing, Education & eSewa Gov Billing */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 sm:p-5 bg-gradient-to-r from-[#102A43] to-[#1B3B5A] text-white flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-base sm:text-lg">
                      {t('Taken Services: Bookings, Charters, Consulting & eSewa Bills', 'लिएका सेवाहरू: उडान, बस/EV, मार्केटिङ, अध्ययन र eSewa बिल')} ({bookings.length})
                    </h2>
                    <p className="text-xs text-white/80 mt-0.5">
                      {t(
                        'Every service booking and government office billing order you placed, with eSewa reference & submitted form details.',
                        'तपाईंले बुक गरेका सबै सेवा र सरकारी कार्यालय बिल भुक्तानीको पूर्ण विवरण यहाँ छ।'
                      )}
                    </p>
                  </div>
                  <Link
                    to="/book-services"
                    className="px-4 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold rounded-lg whitespace-nowrap"
                  >
                    {t('+ New Booking / Gov Bill', '+ नयाँ बुकिङ / बिल')}
                  </Link>
                </div>

                {bookings.length === 0 ? (
                  <div className="p-6 text-center space-y-3">
                    <p className="text-sm text-slate-600">
                      {t(
                        'You have not taken any flight, EV/bus, digital marketing, study abroad, or eSewa billing service yet.',
                        'अहिलेसम्म कुनै बुकिङ वा eSewa बिल सेवा लिइएको छैन।'
                      )}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <Link to="/flights" className="px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold">
                        {t('Flights', 'उडान टिकट')}
                      </Link>
                      <Link to="/transport-booking" className="px-3 py-1.5 rounded-lg bg-[#159447] text-white text-xs font-semibold">
                        {t('Bus / EV & Whole Gadi', 'बस / EV रिजर्भ')}
                      </Link>
                      <Link to="/digital-marketing" className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold">
                        {t('Digital Marketing', 'डिजिटल मार्केटिङ')}
                      </Link>
                      <Link to="/education-abroad" className="px-3 py-1.5 rounded-lg bg-[#D97706] text-white text-xs font-semibold">
                        {t('Study Abroad', 'विदेश अध्ययन')}
                      </Link>
                      <Link to="/gov-billing" className="px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold">
                        {t('Gov Bills (eSewa)', 'सरकारी बिल (eSewa)')}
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

              {/* Section B: Document Assistance & PSC Requests */}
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

          {activeTab === 'orders' && (
            <div className="space-y-6">
              {/* Top Store Quick Access & Live Shopping Bag */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 bg-gradient-to-r from-[#102A43] to-[#159447] text-white flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display font-bold text-lg">
                      {t('NagrikSewa E-Commerce Store & My Orders', 'नागरिक सेवा अनलाइन पसल र मेरा अर्डरहरू')}
                    </h2>
                    <p className="text-xs text-white/85 mt-0.5">
                      {t(
                        'Shop Gifts, Toys, Baby Care, Health Care, Fashion, Ladies Items, Home Appliances & Skincare right from your dashboard.',
                        'ड्यासबोर्डबाटै उपहार, खेलौना, शिशु हेरचाह, स्वास्थ्य, फेसन, लेडिज सामग्री, उपकरण र स्किनकेयर किन्नुहोस्।'
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {cartCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setIsDrawerOpen(true)}
                        className="px-4 py-2 rounded-lg bg-white text-[#102A43] text-xs font-bold font-mono-tabular"
                      >
                        {t('Checkout Bag', 'चेकआउट ब्याग')} ({cartCount} · NPR {cartSubtotal.toLocaleString()})
                      </button>
                    )}
                    <Link
                      to="/shop"
                      className="px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/25"
                    >
                      {t('Open Full Shop Store →', 'पूरा पसल खोल्नुहोस् →')}
                    </Link>
                  </div>
                </div>

                {shopCategories.length > 0 && (
                  <div className="p-4 bg-[#F5F8FC] border-b border-slate-200 flex flex-wrap gap-2">
                    {shopCategories.slice(0, 10).map((c) => (
                      <Link
                        key={c.id}
                        to={`/shop/category/${c.slug}`}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#159447] text-xs font-semibold text-[#102A43] transition-colors"
                      >
                        {lang === 'ne' ? c.nameNe : c.nameEn}
                      </Link>
                    ))}
                  </div>
                )}

                {shopOrders.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <Package className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
                    <p className="text-sm text-slate-600">
                      {t('You have not placed any e-commerce shop orders yet.', 'तपाईंले अहिलेसम्म कुनै अनलाइन सपिङ अर्डर गर्नुभएको छैन।')}
                    </p>
                    <Link
                      to="/shop"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#159447] text-white text-xs font-semibold"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>{t('Start Shopping Now', 'किनमेल सुरु गर्नुहोस्')}</span>
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {shopOrders.map((ord) => {
                      let ordItems: DashShopOrderItem[] = [];
                      try {
                        ordItems = JSON.parse(ord.itemsJson || '[]');
                      } catch {
                        ordItems = [];
                      }
                      return (
                        <div key={ord.id} className="p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-bold text-sm text-[#102A43]">
                                  {ord.orderNo}
                                </span>
                                <span className="text-xs text-slate-500 font-mono-tabular">
                                  · {new Date(ord.createdAt).toLocaleDateString()}
                                </span>
                                <span className="text-xs font-semibold text-[#159447]">
                                  · {formatNepaliStatus(ord.orderStatus, lang)}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 mt-1">
                                {t('Deliver to:', 'डेलिभरी ठेगाना:')} {ord.shippingAddress}
                                {ord.district ? `, ${ord.district}` : ''}
                                {ord.province ? `, ${ord.province}` : ''}
                              </div>
                            </div>

                            <div className="text-right space-y-1">
                              <div className="text-base font-bold text-[#102A43] font-mono-tabular">
                                NPR {ord.totalNpr.toLocaleString()}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {ord.paymentMethod.toUpperCase()} ({formatNepaliStatus(ord.paymentStatus, lang)})
                                {ord.paymentRef ? ` · ${ord.paymentRef}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {ordItems.map((it, idx) => (
                              <Link
                                key={idx}
                                to={`/shop/product/${it.slug}`}
                                className="flex items-center gap-3 p-2.5 rounded-lg bg-[#F5F8FC] border border-slate-200 hover:border-[#159447]"
                              >
                                <img
                                  src={it.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                                  alt={lang === 'ne' ? it.titleNe : it.titleEn}
                                  className="w-12 h-10 rounded object-cover shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#102A43] truncate">
                                    {lang === 'ne' ? it.titleNe : it.titleEn}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono-tabular">
                                    {it.variant} × {it.quantity} · NPR {it.lineTotalNpr.toLocaleString()}
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            {ord.adminNotes ? (
                              <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-3 py-1.5">
                                <strong>{t('Store Update:', 'पसल अपडेट:')}</strong> {ord.adminNotes}
                              </div>
                            ) : (
                              <span />
                            )}

                            <div className="flex items-center gap-2">
                              {ord.paymentMethod === 'esewa' && ord.paymentStatus !== 'paid' && (
                                <button
                                  type="button"
                                  disabled={payingShopOrderId === ord.id}
                                  onClick={() => handleCompleteShopOrderEsewa(ord.id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#60BB46] hover:bg-[#52a63b] text-white text-xs font-semibold"
                                >
                                  {payingShopOrderId === ord.id
                                    ? t('Verifying...', 'पुष्टि हुँदै...')
                                    : t('Complete eSewa Payment', 'eSewa भुक्तानी पूरा गर्नुहोस्')}
                                </button>
                              )}
                              <Link
                                to={`/track-request?ref=${encodeURIComponent(ord.orderNo)}`}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                              >
                                {t('Track Order', 'अर्डर ट्र्याक')}
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'business' && (
            <MyBusinessManager
              onSuccess={(msg) => setMessage(msg)}
              onError={(msg) => setMessage(msg)}
            />
          )}

          {activeTab === 'courses' && (
            <div className="space-y-6">
              {/* Academy Quick Directory Banner */}
              <div className="bg-gradient-to-r from-[#102A43] to-[#2385D1] text-white rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-sky-200">
                    {t('NagrikSewa Education Academy · Nepal Learning Portal', 'नागरिक सेवा शिक्षा एकेडेमी · नेपाल अनलाइन शिक्षा')}
                  </div>
                  <h2 className="font-display font-bold text-xl">
                    {t(
                      'Lok Sewa, School Classes (Play Group–12), AI & Computer Courses',
                      'लोक सेवा, प्ले ग्रुप–कक्षा १२, AI तालिम र कम्प्युटर कोर्सहरू'
                    )}
                  </h2>
                  <p className="text-xs text-slate-100 max-w-2xl">
                    {t(
                      'Access full HD subject video lectures, download Nepal curriculum PDFs, and track your active enrollments.',
                      'सबै विषयका भिडियो कक्षा, डाउनलोड योग्य PDF पाठ्यक्रम र आफ्नो कोर्स भर्ना स्थिति यहाँबाट हेर्नुहोस्।'
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117a3a] text-white text-xs font-bold"
                  >
                    <GraduationCap className="w-4 h-4" aria-hidden="true" />
                    <span>{t('Explore Full Academy', 'पूरा एकेडेमी खोल्नुहोस्')}</span>
                  </Link>
                </div>
              </div>

              {/* Nepal Course Category Shortcuts */}
              {courseCategories.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-[#102A43]">
                      {t('Browse Course Categories', 'कोर्सका वर्गहरू')}
                    </h3>
                    <Link to="/courses" className="text-xs font-semibold text-[#2385D1] hover:underline">
                      {t('All Categories →', 'सबै वर्ग →')}
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                    {courseCategories
                      .filter((c) => c.isActive)
                      .map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/courses/category/${cat.slug}`}
                          className="p-2.5 rounded-lg bg-[#F5F8FC] hover:bg-[#102A43] hover:text-white border border-slate-200 text-xs font-semibold text-[#102A43] transition-colors truncate text-center"
                        >
                          {lang === 'ne' ? cat.nameNe : cat.nameEn}
                        </Link>
                      ))}
                  </div>
                </div>
              )}

              {/* My Enrolled Courses List */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-lg text-[#102A43]">
                    {t(`My Course Enrollments (${courseEnrollments.length})`, `मेरा भर्ना भएका कोर्सहरू (${courseEnrollments.length})`)}
                  </h2>
                </div>

                {courseEnrollments.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <BookOpen className="w-9 h-9 text-slate-300 mx-auto" aria-hidden="true" />
                    <div className="text-sm font-semibold text-[#102A43]">
                      {t('You have not enrolled in any education courses yet.', 'तपाईंले अहिलेसम्म कुनै कोर्समा भर्ना गर्नुभएको छैन।')}
                    </div>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      {t(
                        'Explore Lok Sewa Aayog prep, Play Group to Class 12 subjects, AI courses, and Diploma Computer training with PDFs and video lessons.',
                        'लोक सेवा तयारी, प्ले ग्रुप–कक्षा १२, AI र कम्प्युटर डिप्लोमा कोर्सहरूको भिडियो र PDF हेरी भर्ना हुनुहोस्।'
                      )}
                    </p>
                    <Link
                      to="/courses"
                      className="inline-block px-4 py-2 rounded-lg bg-[#2385D1] text-white text-xs font-semibold"
                    >
                      {t('Browse Education Courses', 'कोर्सहरू हेर्नुहोस्')}
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {courseEnrollments.map((en) => {
                      const isUnlocked = en.paymentStatus === 'paid' || en.enrollmentStatus === 'active' || en.amountNpr === 0;
                      return (
                        <div key={en.id} className="p-5 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-bold text-sm text-[#102A43]">{en.enrollmentNo}</span>
                                <span className="text-xs text-slate-500 font-mono-tabular">
                                  · {new Date(en.createdAt).toLocaleDateString()}
                                </span>
                                <span
                                  className={`text-xs font-semibold ${
                                    isUnlocked ? 'text-[#159447]' : 'text-amber-700'
                                  }`}
                                >
                                  · {formatNepaliStatus(en.enrollmentStatus, lang)}
                                </span>
                              </div>
                              <div className="font-display font-bold text-base text-[#102A43] mt-1">
                                {en.courseTitle}
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                {en.studentName} · {en.studentPhone}
                              </div>
                            </div>

                            <div className="text-right space-y-1">
                              <div className="text-base font-bold text-[#102A43] font-mono-tabular">
                                {en.amountNpr > 0 ? `NPR ${en.amountNpr.toLocaleString()}` : t('Free', 'निःशुल्क')}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {en.paymentMethod.toUpperCase()} ({formatNepaliStatus(en.paymentStatus, lang)})
                                {en.paymentRef ? ` · ${en.paymentRef}` : ''}
                              </div>
                            </div>
                          </div>

                          {en.adminNotes && (
                            <div className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded px-3 py-1.5">
                              <strong>{t('Academy Note:', 'एकेडेमी सूचना:')}</strong> {en.adminNotes}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/courses/course/${en.courseSlug}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2385D1] hover:bg-[#1b6fb1] text-white text-xs font-semibold"
                              >
                                <Video className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {isUnlocked
                                    ? t('Open Video Classroom', 'भिडियो कक्षा खोल्नुहोस्')
                                    : t('Open Course Preview', 'कोर्स प्रीभ्यू हेर्नुहोस्')}
                                </span>
                              </Link>
                              <a
                                href={`/api/academy/syllabus-pdf/${encodeURIComponent(en.courseSlug)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F8FC] border border-slate-300 hover:border-[#159447] text-[#102A43] text-xs font-semibold"
                              >
                                <Download className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                                <span>{t('Download Syllabus PDF', 'PDF पाठ्यक्रम')}</span>
                              </a>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {en.paymentMethod === 'esewa' && en.paymentStatus !== 'paid' && (
                                <button
                                  type="button"
                                  disabled={payingEnrollmentId === en.id}
                                  onClick={() => handleCompleteEnrollmentEsewa(en.id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#60BB46] hover:bg-[#52a63b] text-white text-xs font-semibold"
                                >
                                  {payingEnrollmentId === en.id
                                    ? t('Verifying...', 'पुष्टि हुँदै...')
                                    : t('Complete eSewa Payment', 'eSewa भुक्तानी पूरा गर्नुहोस्')}
                                </button>
                              )}
                              <Link
                                to={`/track-request?ref=${encodeURIComponent(en.enrollmentNo)}`}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                              >
                                {t('Track Status', 'स्थिति हेर्नुहोस्')}
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'wecare' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-[#0F273E] to-[#D93829] text-white rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-200">
                    Wecare4love · FastMed &amp; Hospital Care Dashboard
                  </div>
                  <h2 className="font-display font-bold text-xl">
                    {t(
                      'Doctor OPD, Telemedicine, Lab/X-Ray Reports, Pharmacy & Patient Records',
                      'डाक्टर अपोइन्टमेन्ट, टेलिमेडिसिन, ल्याब/एक्स-रे, फार्मेसी र बिरामी अभिलेख'
                    )}
                  </h2>
                  <p className="text-xs text-slate-100 max-w-2xl">
                    {t(
                      'Track every doctor consultation, prescription delivery, lab sample pickup, and download official hospital reports securely.',
                      'तपाईंले बुक गरेका डाक्टर अपोइन्टमेन्ट, औषधि अर्डर, ल्याब परीक्षण र स्वास्थ्य रिपोर्ट यहाँबाट डाउनलोड गर्नुहोस्।'
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to="/wecare4love"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white text-[#102A43] hover:bg-slate-100 text-xs font-bold"
                  >
                    <Hospital className="w-4 h-4 text-[#D93829]" aria-hidden="true" />
                    <span>{t('Book Care / Pharmacy / Lab', 'नयाँ स्वास्थ्य सेवा बुक गर्नुहोस्')}</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {[
                  { to: '/wecare4love?tab=doctors', icon: Stethoscope, label: t('Doctors', 'डाक्टर') },
                  { to: '/wecare4love?tab=telemedicine', icon: Video, label: t('Telemedicine', 'टेलिमेडिसिन') },
                  { to: '/wecare4love?tab=pharmacy', icon: Pill, label: t('Pharmacy Rx', 'फार्मेसी') },
                  { to: '/wecare4love?tab=lab', icon: FlaskConical, label: t('Lab & X-Ray', 'ल्याब/एक्स-रे') },
                  { to: '/wecare4love?tab=ambulance', icon: Ambulance, label: t('Ambulance', 'एम्बुलेन्स') },
                  { to: '/wecare4love?tab=blood', icon: Droplets, label: t('Blood Bank', 'रक्तसञ्चार') },
                  { to: '/wecare4love?tab=records', icon: FileHeart, label: t('Add Health Record', 'नयाँ अभिलेख थप्नुहोस्') },
                ].map((linkItem) => {
                  const Icon = linkItem.icon;
                  return (
                    <Link
                      key={linkItem.to}
                      to={linkItem.to}
                      className="p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#D93829] flex items-center gap-2 text-xs font-semibold text-[#102A43]"
                    >
                      <Icon className="w-4 h-4 text-[#D93829] shrink-0" />
                      <span className="truncate">{linkItem.label}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-[#102A43]">
                      {t(`My Healthcare Bookings (${wecareBookings.length})`, `मेरा स्वास्थ्य बुकिङहरू (${wecareBookings.length})`)}
                    </h3>
                    <Link to="/wecare4love" className="text-xs font-semibold text-[#D93829] hover:underline">
                      {t('+ New Booking', '+ नयाँ बुकिङ')}
                    </Link>
                  </div>
                  {wecareBookings.length === 0 ? (
                    <div className="p-6 text-sm text-slate-500">
                      {t('No Wecare4love doctor, lab, pharmacy, or ambulance bookings yet.', 'अहिलेसम्म कुनै स्वास्थ्य बुकिङ गरिएको छैन।')}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {wecareBookings.map((bk) => (
                        <div key={bk.id} className="p-4 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="text-xs font-mono-tabular font-bold text-[#D93829]">
                                {bk.referenceNo} · {formatNepaliStatus(bk.status, lang)}
                              </div>
                              <div className="font-bold text-sm text-[#102A43]">{bk.title}</div>
                              <div className="text-xs text-slate-500">
                                {bk.preferredDate} {bk.preferredSlot ? `· ${bk.preferredSlot}` : ''}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-mono-tabular font-bold text-sm text-[#102A43]">
                                NPR {bk.amountNpr.toLocaleString()}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {bk.paymentMethod.toUpperCase()} ({formatNepaliStatus(bk.paymentStatus, lang)})
                              </div>
                            </div>
                          </div>
                          {bk.adminNotes && (
                            <div className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded px-2.5 py-1.5">
                              {bk.adminNotes}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {bk.paymentStatus !== 'paid' && bk.amountNpr > 0 && (
                              <button
                                type="button"
                                disabled={payingWecareId === bk.id}
                                onClick={() => handleCompleteWecareEsewa(bk.id)}
                                className="px-3 py-1 rounded bg-[#60BB46] text-white text-xs font-semibold"
                              >
                                {payingWecareId === bk.id ? t('Paying...', 'प्रक्रिया...') : t('Pay via eSewa', 'eSewa बाट तिर्नुहोस्')}
                              </button>
                            )}
                            {bk.prescriptionStorageKey && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDownloadWecareFile(
                                    `/api/wecare/bookings/${bk.id}/prescription`,
                                    bk.prescriptionFileName
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-[#2385D1]"
                              >
                                <Download className="w-3 h-3" />
                                <span>{t('Download Rx', 'पुर्जा डाउनलोड')}</span>
                              </button>
                            )}
                            <Link
                              to={`/track-request?ref=${encodeURIComponent(bk.referenceNo)}`}
                              className="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-[#102A43]"
                            >
                              {t('Track', 'ट्र्याक')}
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-[#102A43]">
                      {t(`My Patient Medical Records (${wecareRecords.length})`, `मेरा बिरामी स्वास्थ्य अभिलेख (${wecareRecords.length})`)}
                    </h3>
                    <Link to="/wecare4love?tab=records" className="text-xs font-semibold text-[#159447] hover:underline">
                      {t('+ Upload Report / Rx', '+ रिपोर्ट अपलोड')}
                    </Link>
                  </div>
                  {wecareRecords.length === 0 ? (
                    <div className="p-6 text-sm text-slate-500">
                      {t('No digital lab reports, X-rays, or prescriptions stored yet.', 'अहिलेसम्म कुनै स्वास्थ्य अभिलेख थपिएको छैन।')}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {wecareRecords.map((rec) => (
                        <div key={rec.id} className="p-4 space-y-1.5">
                          <div className="text-xs font-mono-tabular font-bold text-[#2385D1]">
                            {rec.recordNo} · {rec.recordType.replace('_', ' ')} · {rec.visitDate}
                          </div>
                          <div className="font-bold text-sm text-[#102A43]">{rec.title}</div>
                          <div className="text-xs text-slate-600">
                            {rec.doctorOrLabName}
                            {rec.bloodPressure ? ` · BP: ${rec.bloodPressure}` : ''}
                            {rec.bloodGroup ? ` · ${rec.bloodGroup}` : ''}
                          </div>
                          {rec.diagnosisSummary && (
                            <p className="text-xs text-slate-700 bg-[#F5F8FC] rounded p-2">{rec.diagnosisSummary}</p>
                          )}
                          {rec.fileStorageKey && (
                            <button
                              type="button"
                              onClick={() => handleDownloadWecareFile(`/api/wecare/records/${rec.id}/file`, rec.fileName)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#159447] hover:underline pt-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{t('Download Attached Report', 'संलग्न रिपोर्ट डाउनलोड')} ({rec.fileName})</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vacancies' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-[#0F2439] via-[#102A43] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#93C5FD]">
                    {t('Job Vacancy Center · Post Jobs (Photo, Video, Text) & Track Applications', 'रोजगारी केन्द्र · विज्ञापन पोस्ट र आवेदन ट्र्याकिङ')}
                  </div>
                  <h2 className="font-display font-bold text-2xl mt-1">
                    {t('Manage My Job Posts, Candidates & Submitted Applications', 'मेरा रोजगारी विज्ञापन, उम्मेदवार र पठाएका आवेदनहरू')}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDashJobId(null);
                      setDashJobForm({
                        ...EMPTY_DASH_JOB_FORM,
                        contactEmail: profile.email || '',
                        contactPhone: profile.phone || '',
                      });
                      setShowDashJobForm((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#159447] hover:bg-[#19ad53] text-white text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showDashJobForm ? t('Close Form', 'बन्द') : t('Post Job Vacancy', 'नयाँ रोजगारी पोस्ट')}</span>
                  </button>
                  <Link
                    to="/vacancies"
                    className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
                  >
                    {t('Browse Job Board →', 'रोजगारी पोर्टल →')}
                  </Link>
                </div>
              </div>

              {showDashJobForm && (
                <form onSubmit={handleSaveDashJob} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-display font-bold text-lg text-[#102A43]">
                    {editingDashJobId
                      ? t('Edit Job Vacancy', 'रोजगारी विज्ञापन सम्पादन')
                      : t('Post New Job Vacancy (Image / Video / Text)', 'नयाँ रोजगारी विज्ञापन प्रकाशित गर्नुहोस्')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input
                      required
                      placeholder={t('Job Title *', 'पदको नाम *')}
                      value={dashJobForm.titleEn}
                      onChange={(e) => setDashJobForm({ ...dashJobForm, titleEn: e.target.value })}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      required
                      placeholder={t('Company / Organization *', 'कम्पनी / संस्था *')}
                      value={dashJobForm.organizationEn}
                      onChange={(e) => setDashJobForm({ ...dashJobForm, organizationEn: e.target.value })}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      placeholder={t('Category (e.g. IT & Software)', 'क्षेत्र')}
                      value={dashJobForm.category}
                      onChange={(e) => setDashJobForm({ ...dashJobForm, category: e.target.value })}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      placeholder={t('Location', 'स्थान')}
                      value={dashJobForm.locationEn}
                      onChange={(e) => setDashJobForm({ ...dashJobForm, locationEn: e.target.value })}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      placeholder={t('Salary / Pay Scale', 'तलब')}
                      value={dashJobForm.salary}
                      onChange={(e) => setDashJobForm({ ...dashJobForm, salary: e.target.value })}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={dashJobForm.deadline}
                      onChange={(e) => setDashJobForm({ ...dashJobForm, deadline: e.target.value })}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={3}
                    placeholder={t('Job requirements, duties & text details...', 'कामको विवरण तथा आवश्यक योग्यता लेख्नुहोस्...')}
                    value={dashJobForm.descriptionEn}
                    onChange={(e) => setDashJobForm({ ...dashJobForm, descriptionEn: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#F5F8FC] p-3.5 rounded-lg border border-slate-200">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#102A43]">
                        <span className="inline-flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5 text-[#159447]" /> {t('Banner Photo', 'ब्यानर फोटो')}</span>
                        <label className="text-[#159447] cursor-pointer underline">
                          {uploadingDashJobMedia === 'image' ? t('Uploading...', 'अपलोड...') : t('Upload JPG/PNG', 'अपलोड')}
                          <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => e.target.files?.[0] && handleDashJobMediaUpload(e.target.files[0], 'image')} />
                        </label>
                      </div>
                      <input
                        placeholder="Image URL"
                        value={dashJobForm.imageUrl}
                        onChange={(e) => setDashJobForm({ ...dashJobForm, imageUrl: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#102A43]">
                        <span className="inline-flex items-center gap-1"><Video className="w-3.5 h-3.5 text-[#2385D1]" /> {t('Video / YouTube', 'भिडियो / YouTube')}</span>
                        <label className="text-[#2385D1] cursor-pointer underline">
                          {uploadingDashJobMedia === 'video' ? t('Uploading...', 'अपलोड...') : t('Upload MP4/WEBM', 'अपलोड')}
                          <input type="file" accept=".mp4,.webm" className="hidden" onChange={(e) => e.target.files?.[0] && handleDashJobMediaUpload(e.target.files[0], 'video')} />
                        </label>
                      </div>
                      <input
                        placeholder="Video / YouTube URL"
                        value={dashJobForm.videoUrl}
                        onChange={(e) => setDashJobForm({ ...dashJobForm, videoUrl: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setShowDashJobForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold">
                      {t('Cancel', 'रद्द')}
                    </button>
                    <button type="submit" disabled={savingDashJob} className="px-5 py-2 rounded-lg bg-[#159447] text-white text-xs font-bold">
                      {savingDashJob ? t('Saving...', 'सुरक्षित...') : t('Publish Job', 'विज्ञापन प्रकाशित गर्नुहोस्')}
                    </button>
                  </div>
                </form>
              )}

              {/* Jobs Posted by Me + Received Candidates */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-[#102A43]">
                      {t(`Jobs I Posted (${myPostedJobs.length})`, `मैले पोस्ट गरेका विज्ञापन (${myPostedJobs.length})`)}
                    </h3>
                  </div>
                  {myPostedJobs.length === 0 ? (
                    <div className="p-6 text-sm text-slate-500">
                      {t('You have not posted any job vacancies yet. Click "+ Post Job Vacancy" above.', 'तपाईंले अहिलेसम्म कुनै रोजगारी पोस्ट गर्नुभएको छैन।')}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {myPostedJobs.map((job) => (
                        <div key={job.id} className="p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link to={`/vacancies/${job.slug}`} className="font-bold text-sm text-[#102A43] hover:text-[#159447]">
                                {t(job.titleEn, job.titleNe)}
                              </Link>
                              <div className="text-xs text-slate-500">
                                {job.organizationEn} · {job.category} · {t('Deadline:', 'म्याद:')} {job.deadline}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDashJobId(job.id);
                                  setDashJobForm({
                                    titleEn: job.titleEn || '',
                                    titleNe: job.titleNe || '',
                                    organizationEn: job.organizationEn || '',
                                    organizationNe: job.organizationNe || '',
                                    category: job.category || 'IT & Software',
                                    employmentType: job.employmentType || 'Full-Time',
                                    experienceLevel: job.experienceLevel || 'Mid Level',
                                    openingsCount: job.openingsCount || 1,
                                    qualificationEn: job.qualificationEn || '',
                                    locationEn: job.locationEn || '',
                                    descriptionEn: job.descriptionEn || '',
                                    salary: job.salary || '',
                                    deadline: job.deadline || EMPTY_DASH_JOB_FORM.deadline,
                                    imageUrl: job.imageUrl || '',
                                    videoUrl: job.videoUrl || '',
                                    contactEmail: job.contactEmail || '',
                                    contactPhone: job.contactPhone || '',
                                  });
                                  setShowDashJobForm(true);
                                }}
                                className="inline-flex items-center gap-1 text-[#2385D1] font-semibold hover:underline"
                              >
                                <Pencil className="w-3 h-3" /> {t('Edit', 'सम्पादन')}
                              </button>
                              {confirmDeleteDashJobId === job.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDashJob(job.id)}
                                  className="px-2 py-0.5 rounded bg-red-600 text-white font-semibold"
                                >
                                  {t('Confirm?', 'पक्का?')}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDashJobId(job.id)}
                                  className="inline-flex items-center gap-1 text-red-600 font-semibold hover:underline"
                                >
                                  <Trash2 className="w-3 h-3" /> {t('Delete', 'मेटाउ')}
                                </button>
                              )}
                            </div>
                          </div>
                          {(getSafeUrl(job.imageUrl) || getSafeUrl(job.videoUrl)) && (
                            <RichMediaViewer imageUrl={job.imageUrl} videoUrl={job.videoUrl} alt={job.titleEn} compact />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Received Candidates for My Jobs */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-5 border-b border-slate-200">
                    <h3 className="font-display font-bold text-base text-[#102A43]">
                      {t(`Candidates Applied to My Jobs (${myReceivedJobApplications.length})`, `मेरा विज्ञापनमा आएका आवेदक (${myReceivedJobApplications.length})`)}
                    </h3>
                  </div>
                  {myReceivedJobApplications.length === 0 ? (
                    <div className="p-6 text-sm text-slate-500">
                      {t('No candidates have applied to your posted job openings yet.', 'तपाईंको विज्ञापनमा अहिलेसम्म आवेदन आएको छैन।')}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {myReceivedJobApplications.map((app) => (
                        <div key={app.id} className="p-4 space-y-2 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-mono-tabular font-bold text-[#1D4ED8]">{app.applicationNo}</div>
                              <div className="font-bold text-sm text-[#102A43]">{app.applicantName}</div>
                              <div className="text-slate-600">{app.jobTitle}</div>
                              <div className="text-slate-500 mt-0.5">
                                {app.applicantPhone} · {app.applicantEmail}
                                {app.highestQualification ? ` · ${app.highestQualification}` : ''}
                              </div>
                            </div>
                            <select
                              value={app.status}
                              onChange={(e) => handleUpdateCandidateStatus(app.id, e.target.value)}
                              className="border border-slate-300 rounded px-2 py-1 text-xs bg-[#F5F8FC] font-semibold"
                            >
                              <option value="submitted">Submitted</option>
                              <option value="under_review">Under Review</option>
                              <option value="shortlisted">Shortlisted</option>
                              <option value="interview_scheduled">Interview Scheduled</option>
                              <option value="hired">Hired</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          </div>
                          {app.coverLetter && <p className="text-slate-700 bg-[#F5F8FC] p-2 rounded">{app.coverLetter}</p>}
                          {app.resumeStorageKey && (
                            <button
                              type="button"
                              onClick={() => handleDownloadWecareFile(`/api/job-applications/${app.id}/resume`, app.resumeFileName)}
                              className="inline-flex items-center gap-1 text-[#159447] font-semibold hover:underline"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{t('Download Applicant CV', 'सीभी डाउनलोड')} ({app.resumeFileName})</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* My Submitted Job Applications */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-[#102A43]">
                    {t(`My Submitted Job Applications (${myJobApplications.length})`, `मैले आवेदन दिएका रोजगारी (${myJobApplications.length})`)}
                  </h3>
                  <Link to="/vacancies" className="text-xs font-semibold text-[#159447] hover:underline">
                    {t('Apply to More Jobs →', 'थप रोजगारी खोज्नुहोस् →')}
                  </Link>
                </div>
                {myJobApplications.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">
                    {t('You have not applied to any job vacancies yet.', 'तपाईंले अहिलेसम्म कुनै रोजगारीमा आवेदन दिनुभएको छैन।')}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myJobApplications.map((app) => (
                      <div key={app.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-mono-tabular font-bold text-[#159447]">
                            {app.applicationNo} · {formatNepaliStatus(app.status, lang)}
                          </div>
                          <Link to={`/vacancies/${app.vacancySlug}`} className="font-bold text-sm text-[#102A43] hover:text-[#2385D1]">
                            {app.jobTitle}
                          </Link>
                          <div className="text-xs text-slate-500">
                            {app.organizationName} · {app.highestQualification || t('Application sent', 'आवेदन पठाइयो')}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {app.resumeStorageKey && (
                            <button
                              type="button"
                              onClick={() => handleDownloadWecareFile(`/api/job-applications/${app.id}/resume`, app.resumeFileName)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-[#2385D1]"
                            >
                              <Download className="w-3 h-3" />
                              <span>{t('My CV', 'मेरो सीभी')}</span>
                            </button>
                          )}
                          <Link
                            to={`/vacancies/${app.vacancySlug}`}
                            className="px-2.5 py-1 rounded bg-[#102A43] text-white text-xs font-semibold"
                          >
                            {t('View Job', 'विवरण')}
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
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
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-6">
              <CitizenDocumentWallet
                documents={citizenDocuments}
                authFetch={authFetch}
                onRefresh={loadDashboard}
                onNotify={(msg) => setMessage(msg)}
              />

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
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-600">{t('No notifications.', 'कुनै सूचना छैन।')}</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-lg border ${
                      n.isRead ? 'bg-white border-slate-200' : 'bg-[#F5F8FC] border-[#2385D1]/40'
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
                        className="text-xs font-semibold text-[#2385D1] whitespace-nowrap"
                      >
                        {t('Mark Read', 'पढियो')}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'psc_profile' && (
            <div className="space-y-4">
              <PscApplicantForm
                value={pscDetails}
                onChange={setPscDetails}
                provinces={provinces}
                districts={districts}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSavePscProfile}
                  className="px-6 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg"
                >
                  {t('Save Complete PSC / Citizen Profile', 'पूर्ण लोक सेवा / नागरिक विवरण सुरक्षित गर्नुहोस्')}
                </button>
              </div>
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
                    details={occDetails}
                    onDetailsChange={setOccDetails}
                    showExtraPersonal={true}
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
                  <button
                    type="button"
                    onClick={() => setActiveTab('psc_profile')}
                    className="text-xs font-semibold text-[#2385D1] hover:underline"
                  >
                    {t('Need Family / Academic / Experience? Open PSC Dossier →', 'पारिवारिक / शैक्षिक / अनुभव विवरण खोल्नुहोस् →')}
                  </button>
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

                {/* Personal Data Export & Account Deletion */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display font-bold text-base text-[#102A43]">
                      {t('Personal Data Rights & Deletion', 'व्यक्तिगत डेटा अधिकार र मेटाउने')}
                    </h2>
                    <Link to="/privacy-policy" className="text-xs font-semibold text-[#2385D1] hover:underline">
                      {t('Privacy Policy', 'गोपनीयता नीति')}
                    </Link>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t(
                      'Download a machine-readable JSON copy of your profile, occupation details, requests, and Citizen Wallet metadata anytime, or manage account deletion.',
                      'आफ्नो प्रोफाइल, पेशागत विवरण, अनुरोध र कागजात सूची JSON फाइलमा डाउनलोड गर्नुहोस् वा खाता मेटाउने अनुरोध व्यवस्थापन गर्नुहोस्।'
                    )}
                  </p>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportMyData}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F5F8FC] border border-slate-300 hover:border-[#102A43] text-[#102A43] text-xs font-semibold rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Download My Data (JSON)', 'मेरो डेटा डाउनलोड (JSON)')}</span>
                    </button>

                    {profile.deletionRequestedAt ? (
                      <div className="w-full p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
                        <div className="text-xs font-medium text-amber-900">
                          {t('Deletion request submitted on', 'खाता मेटाउने अनुरोध मिति:')}{' '}
                          {new Date(profile.deletionRequestedAt).toLocaleDateString()}
                        </div>
                        <button
                          type="button"
                          onClick={handleCancelDeletionRequest}
                          className="text-xs font-semibold text-[#102A43] underline"
                        >
                          {t('Withdraw Deletion Request', 'अनुरोध फिर्ता लिनुहोस्')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleDeletionRequest}
                        className="inline-flex items-center gap-1.5 px-4 py-2 border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('Request Account Deletion', 'खाता मेटाउने अनुरोध')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
