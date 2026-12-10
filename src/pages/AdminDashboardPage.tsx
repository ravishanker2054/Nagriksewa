import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Database,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  HeartPulse,
  Image as ImageIcon,
  MessageSquare,
  Palette,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Shield,
  ShoppingBag,
  Store,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth, type UserProfile, type UserRole } from '../context/AuthContext';
import {
  DEFAULT_SITE_SETTINGS,
  useData,
  type BookingOfferingItem,
  type CommunityTopicItem,
  type InstitutionItem,
  type NewsItem,
  type OfficeItem,
  type ServiceItem,
  type SiteSettings,
  type VacancyItem,
} from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { Logo } from '../components/Logo';
import { NepalFlag } from '../components/NepalFlag';
import { PscDetailsViewer } from '../components/PscDetailsViewer';
import { OccupationAndDobFields } from '../components/OccupationAndDobFields';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { AdminShopManager } from '../components/AdminShopManager';
import { AdminAcademyManager } from '../components/AdminAcademyManager';
import { AdminWecareManager } from '../components/AdminWecareManager';
import { AdminHeroGalleryManager } from '../components/AdminHeroGalleryManager';
import { AdminBusinessNearMeManager } from '../components/AdminBusinessNearMeManager';
import { AdminPartnerManager } from '../components/AdminPartnerManager';
import { AdminSocialLinksManager } from '../components/AdminSocialLinksManager';
import { AdminDatabaseManager } from '../components/AdminDatabaseManager';
import { BOOKING_DIVISIONS, getDivisionMeta, type BookingDivision } from '../lib/bookingCatalog';
import { getSafeUrl } from '../lib/media';
import type {
  AssistanceTypeItem,
  CustomIntakeField,
  IntakeSectionKey,
} from '../lib/applicantProfile';
import {
  EMPTY_OCCUPATION_DETAILS,
  parseOccupationDetails,
  sanitizeOccupationType,
  type OccupationDetails,
  type OccupationType,
} from '../lib/profileExtras';

type AdminSection =
  | 'overview'
  | 'hero_gallery'
  | 'branding'
  | 'users'
  | 'services'
  | 'bookings'
  | 'academy'
  | 'shop'
  | 'business_near_me'
  | 'wecare'
  | 'assistance_types'
  | 'offices'
  | 'institutions'
  | 'news'
  | 'community'
  | 'vacancies'
  | 'requests'
  | 'reports'
  | 'database'
  | 'settings';

interface StepDraft {
  step: number;
  titleEn: string;
  titleNe: string;
  detailEn: string;
  detailNe: string;
  imageUrl: string;
  videoUrl: string;
}

type PermissionKey =
  | 'editSiteSettings'
  | 'manageServices'
  | 'manageOffices'
  | 'manageContent'
  | 'manageRequests'
  | 'manageUsers'
  | 'manageAssistanceTypes'
  | 'manageCommunity'
  | 'manageDatabase';

type RolePermissionSet = Record<PermissionKey, boolean>;
type PermissionsMap = Record<'admin' | 'content_editor' | 'service_operator', RolePermissionSet>;

const DEFAULT_PERMISSIONS: PermissionsMap = {
  admin: {
    editSiteSettings: true,
    manageServices: true,
    manageOffices: true,
    manageContent: true,
    manageRequests: true,
    manageUsers: true,
    manageAssistanceTypes: true,
    manageCommunity: true,
    manageDatabase: true,
  },
  content_editor: {
    editSiteSettings: true,
    manageServices: true,
    manageOffices: true,
    manageContent: true,
    manageRequests: true,
    manageUsers: false,
    manageAssistanceTypes: true,
    manageCommunity: true,
    manageDatabase: false,
  },
  service_operator: {
    editSiteSettings: false,
    manageServices: true,
    manageOffices: true,
    manageContent: true,
    manageRequests: true,
    manageUsers: false,
    manageAssistanceTypes: true,
    manageCommunity: true,
    manageDatabase: false,
  },
};

const INTAKE_SECTION_LABELS: { key: IntakeSectionKey; label: string }[] = [
  { key: 'personal', label: 'Personal & IDs (Citizenship, NID, DOB, Religion, Disability)' },
  { key: 'family', label: 'Family Details (Father, Mother, Grandfather, Spouse)' },
  { key: 'address', label: 'Permanent & Mailing Address' },
  { key: 'academic', label: 'Academic Qualifications (SEE to Master/PhD)' },
  { key: 'experience', label: 'Trainings, Work Experience & Council' },
  { key: 'inclusive', label: 'Inclusive / Quota Groups' },
];

const EMPTY_ASSIST_FORM = {
  code: '',
  nameEn: '',
  nameNe: '',
  descriptionEn: '',
  descriptionNe: '',
  defaultFeeNpr: '250',
  collectApplicantDetails: true,
  enabledSections: ['personal', 'family', 'address', 'academic', 'experience', 'inclusive'] as IntakeSectionKey[],
  customFields: [] as CustomIntakeField[],
  sortOrder: '10',
  isActive: true,
};

const EMPTY_SVC_FORM = {
  slug: '',
  categoryId: '',
  titleEn: '',
  titleNe: '',
  summaryEn: '',
  summaryNe: '',
  descriptionEn: '',
  descriptionNe: '',
  authorityEn: '',
  authorityNe: '',
  eligibilityEn: '',
  eligibilityNe: '',
  officialUrl: '',
  youtubeUrl: '',
  imageUrl: '',
  govFeeEn: '',
  govFeeNe: '',
  assistanceFeeNpr: '200',
  processingTimeEn: '',
  processingTimeNe: '',
  contactInfo: '',
  verificationStatus: 'verified',
  isPopular: false,
};

const EMPTY_OFFERING_FORM = {
  slug: '',
  division: 'flight' as BookingDivision,
  titleEn: '',
  titleNe: '',
  summaryEn: '',
  summaryNe: '',
  priceLabelEn: '',
  priceLabelNe: '',
  baseFeeNpr: '1500',
  imageUrl: '',
  videoUrl: '',
  esewaCode: 'NS-SERVICE',
  isFeaturedOnHome: true,
  isActive: true,
  sortOrder: '10',
};

const EMPTY_TOPIC_FORM = {
  slug: '',
  nameEn: '',
  nameNe: '',
  sortOrder: '10',
  isActive: true,
};

const EMPTY_OFF_FORM = {
  slug: '',
  nameEn: '',
  nameNe: '',
  officeType: 'Local Office',
  provinceId: '',
  addressEn: '',
  addressNe: '',
  phone: '',
  email: '',
  website: '',
  verificationStatus: 'verified',
};

const EMPTY_INST_FORM = {
  slug: '',
  nameEn: '',
  nameNe: '',
  sector: 'Banking & Finance',
  addressEn: '',
  contactPhone: '',
  contactEmail: '',
  website: '',
  applicationUrl: '',
  availableServicesEn: '',
};

export function AdminDashboardPage({ section = 'overview' }: { section?: AdminSection }) {
  const { lang, t } = useLanguage();
  const { user, profile, loading, authFetch } = useAuth();
  const {
    categories,
    provinces,
    districts,
    services,
    offices,
    institutions,
    news,
    vacancies,
    siteSettings,
    refreshData,
  } = useData();

  const [tab, setTab] = useState<AdminSection>(section);
  const [overview, setOverview] = useState<{
    stats: Record<string, number>;
    requests: Array<{
      id: number;
      referenceNo: string;
      serviceTitle: string;
      serviceType: string;
      applicantName: string;
      applicantPhone: string;
      applicantEmail: string;
      status: string;
      assistanceFeeNpr: number;
      adminNotes: string;
      applicantDetailsJson?: string;
    }>;
    reports: Array<{
      id: number;
      referenceNo: string;
      category: string;
      description: string;
      status: string;
      adminResponse: string;
    }>;
    tickets: Array<{
      id: number;
      name: string;
      email: string;
      subject: string;
      ticketType: string;
      status: string;
      adminReply: string;
    }>;
    auditLogs: Array<{
      id: number;
      actorEmail: string;
      action: string;
      entityType: string;
      entityId: string;
      details: string;
      createdAt: string;
    }>;
    vacancies?: VacancyItem[];
    jobApplications?: Array<{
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
    }>;
  } | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [adminAssistanceTypes, setAdminAssistanceTypes] = useState<AssistanceTypeItem[]>([]);
  const [editingAssistId, setEditingAssistId] = useState<number | null>(null);
  const [assistForm, setAssistForm] = useState(EMPTY_ASSIST_FORM);
  const [expandedRequestId, setExpandedRequestId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Site & Theme editor state
  const [siteForm, setSiteForm] = useState<SiteSettings>(siteSettings);
  const [permissionsState, setPermissionsState] = useState<PermissionsMap>(DEFAULT_PERMISSIONS);
  const [inviteForm, setInviteForm] = useState({ email: '', fullName: '', role: 'admin' as UserRole });
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [userEditForm, setUserEditForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    gender: '',
    address: '',
    dateOfBirth: '',
    occupationType: '' as OccupationType,
    newPassword: '',
    role: 'customer' as UserRole,
    isActive: true,
  });
  const [userEditOccDetails, setUserEditOccDetails] =
    useState<OccupationDetails>(EMPTY_OCCUPATION_DETAILS);

  // Service & step-by-step media builder state
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [savingService, setSavingService] = useState(false);
  const [serviceSearch, setServiceSearch] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [svcForm, setSvcForm] = useState(EMPTY_SVC_FORM);
  const [stepsList, setStepsList] = useState<StepDraft[]>([]);
  const [uploadingStepIdx, setUploadingStepIdx] = useState<string | null>(null);

  // Offices, Institutions, News, Vacancies
  const [editingOfficeId, setEditingOfficeId] = useState<number | null>(null);
  const [offForm, setOffForm] = useState(EMPTY_OFF_FORM);

  const [editingInstId, setEditingInstId] = useState<number | null>(null);
  const [instForm, setInstForm] = useState(EMPTY_INST_FORM);

  const EMPTY_NEWS_FORM = {
    slug: '',
    titleEn: '',
    titleNe: '',
    summaryEn: '',
    summaryNe: '',
    bodyEn: '',
    bodyNe: '',
    category: 'Official Notice',
    sourceName: '',
    sourceUrl: '',
    imageUrl: '',
    videoUrl: '',
    publishedDate: new Date().toISOString().slice(0, 10),
    nepaliDate: '',
    verificationStatus: 'verified',
  };

  const [editingNewsId, setEditingNewsId] = useState<number | null>(null);
  const [newsForm, setNewsForm] = useState(EMPTY_NEWS_FORM);
  const [uploadingNewsMedia, setUploadingNewsMedia] = useState<'image' | 'video' | null>(null);

  interface AdminCommunityComment {
    id: number;
    postId: number;
    authorUid: string;
    authorName: string;
    content: string;
    isMentorReply: boolean;
    createdAt: string;
  }

  interface AdminCommunityPost {
    id: number;
    authorUid: string;
    authorName: string;
    authorEmail: string;
    postType: string;
    title: string;
    content: string;
    topic: string;
    imageUrl: string;
    videoUrl: string;
    isPinned: boolean;
    isHidden: boolean;
    createdAt: string;
    comments: AdminCommunityComment[];
  }

  const [communityPosts, setCommunityPosts] = useState<AdminCommunityPost[]>([]);
  const [editingCommunityId, setEditingCommunityId] = useState<number | null>(null);
  const [editCommunityForm, setEditCommunityForm] = useState({
    title: '',
    content: '',
    topic: 'General',
    imageUrl: '',
    videoUrl: '',
  });

  // Post Topics Manager state
  const [adminTopics, setAdminTopics] = useState<CommunityTopicItem[]>([]);
  const [editingTopicId, setEditingTopicId] = useState<number | null>(null);
  const [topicForm, setTopicForm] = useState(EMPTY_TOPIC_FORM);

  // Booking Service Offerings & User Orders state
  interface AdminBookingOrder {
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

  const [adminOfferings, setAdminOfferings] = useState<BookingOfferingItem[]>([]);
  const [editingOfferingId, setEditingOfferingId] = useState<number | null>(null);
  const [savingOffering, setSavingOffering] = useState(false);
  const [offeringForm, setOfferingForm] = useState(EMPTY_OFFERING_FORM);
  const [uploadingOfferingMedia, setUploadingOfferingMedia] = useState<'image' | 'video' | null>(null);
  const [uploadingServiceImg, setUploadingServiceImg] = useState(false);

  const [adminBookings, setAdminBookings] = useState<AdminBookingOrder[]>([]);
  const [bookingDivisionFilter, setBookingDivisionFilter] = useState<'all' | BookingDivision>('all');
  const [editingBookingId, setEditingBookingId] = useState<number | null>(null);
  const [bookingEditForm, setBookingEditForm] = useState({
    serviceTitle: '',
    amountNpr: '0',
    status: 'confirmed',
    paymentStatus: 'initiated',
    esewaRef: '',
    adminNotes: '',
  });

  const EMPTY_VAC_FORM = {
    slug: '',
    titleEn: '',
    titleNe: '',
    organizationEn: '',
    organizationNe: '',
    category: 'IT & Software',
    employmentType: 'Full-Time',
    experienceLevel: '1-3 Years / Mid Level',
    openingsCount: 1,
    qualificationEn: '',
    qualificationNe: '',
    locationEn: 'Kathmandu / Nepal',
    locationNe: 'काठमाडौं / नेपाल',
    descriptionEn: '',
    descriptionNe: '',
    salary: '',
    deadline: '',
    imageUrl: '',
    videoUrl: '',
    contactEmail: '',
    contactPhone: '',
    officialNoticeUrl: '',
    applicationUrl: '',
    verificationStatus: 'verified',
    isActive: true,
    isFeaturedOnHome: true,
  };

  const [editingVacId, setEditingVacId] = useState<number | null>(null);
  const [vacForm, setVacForm] = useState(EMPTY_VAC_FORM);
  const [uploadingVacMedia, setUploadingVacMedia] = useState<'image' | 'video' | null>(null);

  useEffect(() => {
    setTab(section);
  }, [section]);

  useEffect(() => {
    setSiteForm(siteSettings);
    try {
      const parsed = JSON.parse(siteSettings.permissionsJson || '{}');
      setPermissionsState({
        admin: { ...DEFAULT_PERMISSIONS.admin, ...(parsed.admin || {}) },
        content_editor: { ...DEFAULT_PERMISSIONS.content_editor, ...(parsed.content_editor || {}) },
        service_operator: {
          ...DEFAULT_PERMISSIONS.service_operator,
          ...(parsed.service_operator || {}),
        },
      });
    } catch {
      setPermissionsState(DEFAULT_PERMISSIONS);
    }
  }, [siteSettings]);

  const isStaff =
    profile &&
    ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(profile.role);

  const hasPerm = useCallback(
    (perm: PermissionKey): boolean => {
      if (!profile) return false;
      if (profile.role === 'super_admin') return true;
      if (profile.role === 'customer') return false;
      return Boolean(permissionsState[profile.role]?.[perm]);
    },
    [profile, permissionsState]
  );

  const loadAdmin = useCallback(async () => {
    if (!user || !isStaff) return;
    const res = await authFetch('/api/admin/overview');
    if (res.ok) {
      setOverview(await res.json());
    }
    const uRes = await authFetch('/api/admin/users');
    if (uRes.ok) {
      const uData = await uRes.json();
      setUsers(uData.users || []);
    }
    const atRes = await authFetch('/api/admin/assistance-types');
    if (atRes.ok) {
      const atData = await atRes.json();
      setAdminAssistanceTypes(atData.assistanceTypes || []);
    }
    const cmRes = await authFetch('/api/admin/community/posts');
    if (cmRes.ok) {
      const cmData = await cmRes.json();
      setCommunityPosts(cmData.posts || []);
    }
    const tpRes = await authFetch('/api/admin/community/topics');
    if (tpRes.ok) {
      const tpData = await tpRes.json();
      setAdminTopics(tpData.topics || []);
    }
    const boRes = await authFetch('/api/admin/booking-offerings');
    if (boRes.ok) {
      const boData = await boRes.json();
      setAdminOfferings(boData.offerings || []);
    }
    const bkRes = await authFetch('/api/admin/bookings');
    if (bkRes.ok) {
      const bkData = await bkRes.json();
      setAdminBookings(bkData.bookings || []);
    }
  }, [user, isStaff, authFetch]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (s) =>
        s.titleEn.toLowerCase().includes(q) ||
        s.titleNe.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q)
    );
  }, [services, serviceSearch]);

  const categoryNameById = useMemo(() => {
    const map = new Map<number, string>();
    categories.forEach((c) => map.set(c.id, lang === 'ne' ? c.nameNe : c.nameEn));
    return map;
  }, [categories, lang]);

  const flashSuccess = useCallback((msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
  }, []);

  const flashError = useCallback((msg: string) => {
    setStatusMsg(null);
    setErrorMsg(msg);
  }, []);

  const saveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(siteForm),
    });
    const data = await res.json();
    if (res.ok) {
      flashSuccess('Website settings, contact details, colors, and YouTube defaults updated!');
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to save website settings.');
    }
  };

  const resetDefaultColors = () => {
    setSiteForm((prev) => ({
      ...prev,
      headerTopBarBgColor: DEFAULT_SITE_SETTINGS.headerTopBarBgColor,
      headerBgColor: DEFAULT_SITE_SETTINGS.headerBgColor,
      headerTextColor: DEFAULT_SITE_SETTINGS.headerTextColor,
      footerBgColor: DEFAULT_SITE_SETTINGS.footerBgColor,
      footerBottomBgColor: DEFAULT_SITE_SETTINGS.footerBottomBgColor,
      footerTextColor: DEFAULT_SITE_SETTINGS.footerTextColor,
      logoBgColor: DEFAULT_SITE_SETTINGS.logoBgColor,
      logoAccentColor: DEFAULT_SITE_SETTINGS.logoAccentColor,
      logoHighlightColor: DEFAULT_SITE_SETTINGS.logoHighlightColor,
      primaryColor: DEFAULT_SITE_SETTINGS.primaryColor,
      secondaryColor: DEFAULT_SITE_SETTINGS.secondaryColor,
    }));
  };

  const savePermissionsMatrix = async () => {
    const res = await authFetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissionsJson: JSON.stringify(permissionsState) }),
    });
    const data = await res.json();
    if (res.ok) {
      flashSuccess('Staff role permissions saved and activated.');
      await refreshData();
    } else {
      flashError(data.error || 'Unable to save permissions.');
    }
  };

  const inviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/users/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inviteForm),
    });
    const data = await res.json();
    if (res.ok) {
      flashSuccess(`Granted "${inviteForm.role}" access to ${inviteForm.email}.`);
      setInviteForm({ email: '', fullName: '', role: 'admin' });
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to grant access.');
    }
  };

  const updateRole = async (id: number, role: UserRole) => {
    const res = await authFetch(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (res.ok) {
      flashSuccess('User role updated.');
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to update role.');
    }
  };

  const startEditUserCredentials = (u: UserProfile) => {
    setEditingUserId(u.id);
    setUserEditForm({
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      gender: u.gender || '',
      address: u.address || '',
      dateOfBirth: u.dateOfBirth || '',
      occupationType: sanitizeOccupationType(u.occupationType),
      newPassword: '',
      role: u.role,
      isActive: u.isActive,
    });
    setUserEditOccDetails(parseOccupationDetails(u.occupationDetailsJson));
  };

  const saveUserCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUserId === null) return;
    const res = await authFetch(`/api/admin/users/${editingUserId}/credentials`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...userEditForm,
        occupationDetailsJson: JSON.stringify(userEditOccDetails),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      flashSuccess(
        `Updated credentials for ${data.user.email}${
          userEditForm.newPassword ? ' (Password updated)' : ''
        }.`
      );
      setEditingUserId(null);
      setUserEditForm((prev) => ({ ...prev, newPassword: '' }));
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to update user credentials.');
    }
  };

  const updateRequestStatus = async (id: number, status: string, adminNotes: string) => {
    const res = await authFetch(`/api/admin/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminNotes }),
    });
    if (res.ok) {
      flashSuccess('Service request updated.');
      loadAdmin();
    }
  };

  const updateReportStatus = async (id: number, status: string, adminResponse: string) => {
    const res = await authFetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminResponse }),
    });
    if (res.ok) {
      flashSuccess('Public report updated.');
      loadAdmin();
    }
  };

  const updateTicketStatus = async (id: number, status: string) => {
    const res = await authFetch(`/api/admin/tickets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      flashSuccess('Support ticket updated.');
      loadAdmin();
    }
  };

  // Line-by-line Steps helpers
  const addStepLine = () => {
    setStepsList((prev) => [
      ...prev,
      {
        step: prev.length + 1,
        titleEn: '',
        titleNe: '',
        detailEn: '',
        detailNe: '',
        imageUrl: '',
        videoUrl: '',
      },
    ]);
  };

  const updateStepField = (idx: number, field: keyof StepDraft, value: string) => {
    setStepsList((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const removeStepLine = (idx: number) => {
    setStepsList((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, step: i + 1 }))
    );
  };

  const moveStepLine = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    setStepsList((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy.map((item, i) => ({ ...item, step: i + 1 }));
    });
  };

  const uploadStepMedia = async (
    idx: number,
    kind: 'imageUrl' | 'videoUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    const key = `${idx}-${kind}`;
    setUploadingStepIdx(key);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/admin/media', {
        method: 'POST',
        body: formData,
      });
      const rawText = await res.text();
      let data: { error?: string; url?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed.');
      updateStepField(idx, kind, data.url);
      flashSuccess(`Uploaded ${file.name} for Step ${idx + 1}.`);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploadingStepIdx(null);
    }
  };

  const startEditService = (svc: ServiceItem) => {
    setEditingServiceId(svc.id);
    setSvcForm({
      slug: svc.slug,
      categoryId: String(svc.categoryId),
      titleEn: svc.titleEn,
      titleNe: svc.titleNe,
      summaryEn: svc.summaryEn,
      summaryNe: svc.summaryNe,
      descriptionEn: svc.descriptionEn,
      descriptionNe: svc.descriptionNe,
      authorityEn: svc.authorityEn,
      authorityNe: svc.authorityNe,
      eligibilityEn: svc.eligibilityEn,
      eligibilityNe: svc.eligibilityNe,
      officialUrl: svc.officialUrl,
      youtubeUrl: svc.youtubeUrl || '',
      imageUrl: svc.imageUrl || '',
      govFeeEn: svc.govFeeEn,
      govFeeNe: svc.govFeeNe,
      assistanceFeeNpr: String(svc.assistanceFeeNpr),
      processingTimeEn: svc.processingTimeEn,
      processingTimeNe: svc.processingTimeNe,
      contactInfo: svc.contactInfo || '',
      verificationStatus: svc.verificationStatus,
      isPopular: svc.isPopular,
    });
    try {
      const parsed = JSON.parse(svc.stepsJson || '[]');
      if (Array.isArray(parsed)) {
        setStepsList(
          parsed.map((st, idx) => ({
            step: idx + 1,
            titleEn: String(st?.titleEn || ''),
            titleNe: String(st?.titleNe || ''),
            detailEn: String(st?.detailEn || ''),
            detailNe: String(st?.detailNe || ''),
            imageUrl: String(st?.imageUrl || ''),
            videoUrl: String(st?.videoUrl || ''),
          }))
        );
      } else {
        setStepsList([]);
      }
    } catch {
      setStepsList([]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditService = () => {
    setEditingServiceId(null);
    setSlugManuallyEdited(false);
    setSvcForm(EMPTY_SVC_FORM);
    setStepsList([]);
  };

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingService) return;
    if (!svcForm.categoryId) {
      flashError('Please select a service category.');
      return;
    }
    if (!svcForm.titleEn.trim() || !svcForm.titleNe.trim()) {
      flashError('Please enter both English and Nepali service titles.');
      return;
    }

    const isEditing = editingServiceId !== null;
    const url = isEditing ? `/api/admin/services/${editingServiceId}` : '/api/admin/services';
    const method = isEditing ? 'PATCH' : 'POST';

    const cleanSteps = stepsList.map((st, idx) => ({
      ...st,
      step: idx + 1,
    }));

    setSavingService(true);
    try {
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...svcForm,
          slug: svcForm.slug.trim(),
          assistanceFeeNpr: Number(svcForm.assistanceFeeNpr || 0),
          stepsJson: JSON.stringify(cleanSteps),
        }),
      });
      const rawText = await res.text();
      let data: { error?: string; service?: ServiceItem } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (res.ok && data.service) {
        flashSuccess(
          isEditing
            ? `Updated "${data.service.titleEn}" (Fee: NPR ${data.service.assistanceFeeNpr}, ${cleanSteps.length} steps).`
            : `Created service "${data.service.titleEn}".`
        );
        cancelEditService();
        await refreshData();
        loadAdmin();
      } else {
        flashError(data.error || `Unable to save service (HTTP ${res.status}).`);
      }
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Network error while saving service.');
    } finally {
      setSavingService(false);
    }
  };

  const uploadServiceImage = async (file: File | undefined) => {
    if (!file) return;
    setUploadingServiceImg(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/admin/media', { method: 'POST', body: formData });
      const rawText = await res.text();
      let data: { error?: string; url?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed.');
      setSvcForm((prev) => ({ ...prev, imageUrl: data.url || '' }));
      flashSuccess(`Uploaded photo "${file.name}" for service.`);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Service photo upload failed.');
    } finally {
      setUploadingServiceImg(false);
    }
  };

  const deleteService = async (id: number) => {
    const res = await authFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
    const data = await res.json();
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingServiceId === id) cancelEditService();
      flashSuccess('Service removed from directory.');
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to delete service.');
    }
  };

  const startEditOffice = (off: OfficeItem) => {
    setEditingOfficeId(off.id);
    setOffForm({
      slug: off.slug,
      nameEn: off.nameEn,
      nameNe: off.nameNe,
      officeType: off.officeType,
      provinceId: off.provinceId ? String(off.provinceId) : '',
      addressEn: off.addressEn,
      addressNe: off.addressNe,
      phone: off.phone,
      email: off.email,
      website: off.website,
      verificationStatus: off.verificationStatus,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditOffice = () => {
    setEditingOfficeId(null);
    setOffForm(EMPTY_OFF_FORM);
  };

  const saveOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingOfficeId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/offices/${editingOfficeId}` : '/api/admin/offices',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(offForm),
      }
    );
    const data = await res.json();
    if (res.ok) {
      flashSuccess(isEditing ? `Updated office "${data.office.nameEn}".` : `Office "${data.office.nameEn}" added.`);
      cancelEditOffice();
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to save office.');
    }
  };

  const deleteOffice = async (id: number) => {
    const res = await authFetch(`/api/admin/offices/${id}`, { method: 'DELETE' });
    const data = await res.json();
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingOfficeId === id) cancelEditOffice();
      flashSuccess('Office removed from directory.');
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to delete office.');
    }
  };

  const startEditInstitution = (inst: InstitutionItem) => {
    setEditingInstId(inst.id);
    setInstForm({
      slug: inst.slug,
      nameEn: inst.nameEn,
      nameNe: inst.nameNe,
      sector: inst.sector,
      addressEn: inst.addressEn,
      contactPhone: inst.contactPhone,
      contactEmail: inst.contactEmail,
      website: inst.website,
      applicationUrl: inst.applicationUrl,
      availableServicesEn: inst.availableServicesEn,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingInstId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/institutions/${editingInstId}` : '/api/admin/institutions',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(instForm),
      }
    );
    const data = await res.json();
    if (res.ok) {
      flashSuccess(isEditing ? `Updated "${data.institution.nameEn}".` : `Added "${data.institution.nameEn}".`);
      setEditingInstId(null);
      setInstForm(EMPTY_INST_FORM);
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to save institution.');
    }
  };

  const deleteInstitution = async (id: number) => {
    const res = await authFetch(`/api/admin/institutions/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      flashSuccess('Institution removed.');
      await refreshData();
      loadAdmin();
    }
  };

  const uploadNewsMedia = async (kind: 'image' | 'video', file: File | undefined) => {
    if (!file) return;
    setUploadingNewsMedia(kind);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (kind === 'video' || data.mediaType === 'video') {
        setNewsForm((prev) => ({ ...prev, videoUrl: data.url }));
      } else {
        setNewsForm((prev) => ({ ...prev, imageUrl: data.url }));
      }
      flashSuccess(`Uploaded ${file.name} for notice.`);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to upload notice media.');
    } finally {
      setUploadingNewsMedia(null);
    }
  };

  const startEditNews = (item: NewsItem) => {
    setEditingNewsId(item.id);
    setNewsForm({
      slug: item.slug,
      titleEn: item.titleEn,
      titleNe: item.titleNe,
      summaryEn: item.summaryEn,
      summaryNe: item.summaryNe,
      bodyEn: item.bodyEn || item.summaryEn,
      bodyNe: item.bodyNe || item.summaryNe,
      category: item.category,
      sourceName: item.sourceName,
      sourceUrl: item.sourceUrl || '',
      imageUrl: item.imageUrl || '',
      videoUrl: item.videoUrl || '',
      publishedDate: item.publishedDate || new Date().toISOString().slice(0, 10),
      nepaliDate: item.nepaliDate || '',
      verificationStatus: item.verificationStatus || 'verified',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingNewsId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/news/${editingNewsId}` : '/api/admin/news',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newsForm),
      }
    );
    const data = await res.json();
    if (res.ok) {
      flashSuccess(
        isEditing ? `Notice "${data.news.titleEn}" updated.` : `Notice "${data.news.titleEn}" published.`
      );
      setEditingNewsId(null);
      setNewsForm(EMPTY_NEWS_FORM);
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to save notice.');
    }
  };

  const deleteNews = async (id: number) => {
    const res = await authFetch(`/api/admin/news/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      flashSuccess('Notice removed.');
      await refreshData();
      loadAdmin();
    }
  };

  // Community Moderation Handlers
  const togglePinCommunityPost = async (id: number, isPinned: boolean) => {
    const res = await authFetch(`/api/admin/community/posts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPinned: !isPinned }),
    });
    if (res.ok) {
      flashSuccess(!isPinned ? 'Post pinned to top of community feed.' : 'Post unpinned.');
      loadAdmin();
    }
  };

  const toggleHideCommunityPost = async (id: number, isHidden: boolean) => {
    const res = await authFetch(`/api/admin/community/posts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isHidden: !isHidden }),
    });
    if (res.ok) {
      flashSuccess(!isHidden ? 'Post hidden from public feed.' : 'Post restored to public feed.');
      loadAdmin();
    }
  };

  const saveEditCommunityPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCommunityId === null) return;
    const res = await authFetch(`/api/admin/community/posts/${editingCommunityId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editCommunityForm),
    });
    if (res.ok) {
      flashSuccess('Community post updated.');
      setEditingCommunityId(null);
      loadAdmin();
    } else {
      const data = await res.json();
      flashError(data.error || 'Unable to update post.');
    }
  };

  const deleteCommunityPost = async (id: number) => {
    const res = await authFetch(`/api/admin/community/posts/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      flashSuccess('Community post permanently deleted.');
      loadAdmin();
    }
  };

  const deleteCommunityComment = async (commentId: number) => {
    const res = await authFetch(`/api/admin/community/comments/${commentId}`, { method: 'DELETE' });
    if (res.ok) {
      flashSuccess('Mentor reply deleted.');
      loadAdmin();
    }
  };

  // Post Topics CRUD Handlers
  const startEditTopic = (tp: CommunityTopicItem) => {
    setEditingTopicId(tp.id);
    setTopicForm({
      slug: tp.slug,
      nameEn: tp.nameEn,
      nameNe: tp.nameNe,
      sortOrder: String(tp.sortOrder ?? 10),
      isActive: tp.isActive !== false,
    });
  };

  const saveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingTopicId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/community/topics/${editingTopicId}` : '/api/admin/community/topics',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...topicForm,
          sortOrder: Number(topicForm.sortOrder || 10),
        }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      flashSuccess(isEditing ? `Topic "${data.topic.nameEn}" updated across platform.` : `Topic "${data.topic.nameEn}" added.`);
      setEditingTopicId(null);
      setTopicForm(EMPTY_TOPIC_FORM);
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to save post topic.');
    }
  };

  const deleteTopic = async (id: number) => {
    const res = await authFetch(`/api/admin/community/topics/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingTopicId === id) {
        setEditingTopicId(null);
        setTopicForm(EMPTY_TOPIC_FORM);
      }
      flashSuccess('Post topic deleted.');
      await refreshData();
      loadAdmin();
    } else {
      const data = await res.json();
      flashError(data.error || 'Unable to delete topic.');
    }
  };

  // Booking Offerings & User Bookings CRUD Handlers
  const uploadOfferingMedia = async (kind: 'image' | 'video', file: File | undefined) => {
    if (!file) return;
    setUploadingOfferingMedia(kind);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (kind === 'video' || data.mediaType === 'video') {
        setOfferingForm((prev) => ({ ...prev, videoUrl: data.url }));
      } else {
        setOfferingForm((prev) => ({ ...prev, imageUrl: data.url }));
      }
      flashSuccess(`Uploaded ${file.name} for booking service.`);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to upload offering media.');
    } finally {
      setUploadingOfferingMedia(null);
    }
  };

  const startEditOffering = (off: BookingOfferingItem) => {
    setEditingOfferingId(off.id);
    const validDiv = (['flight', 'transport_ev', 'marketing', 'education', 'gov_billing'].includes(
      off.division
    )
      ? off.division
      : 'flight') as BookingDivision;
    setOfferingForm({
      slug: off.slug,
      division: validDiv,
      titleEn: off.titleEn,
      titleNe: off.titleNe,
      summaryEn: off.summaryEn,
      summaryNe: off.summaryNe,
      priceLabelEn: off.priceLabelEn || '',
      priceLabelNe: off.priceLabelNe || '',
      baseFeeNpr: String(off.baseFeeNpr ?? 0),
      imageUrl: off.imageUrl || '',
      videoUrl: off.videoUrl || '',
      esewaCode: off.esewaCode || '',
      isFeaturedOnHome: off.isFeaturedOnHome !== false,
      isActive: off.isActive !== false,
      sortOrder: String(off.sortOrder ?? 10),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveOffering = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingOffering) return;
    setSavingOffering(true);
    try {
      const isEditing = editingOfferingId !== null;
      const res = await authFetch(
        isEditing ? `/api/admin/booking-offerings/${editingOfferingId}` : '/api/admin/booking-offerings',
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...offeringForm,
            baseFeeNpr: Number(offeringForm.baseFeeNpr || 0),
            sortOrder: Number(offeringForm.sortOrder || 10),
          }),
        }
      );
      const rawText = await res.text();
      let data: { error?: string; offering?: BookingOfferingItem } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (res.ok && data.offering) {
        flashSuccess(
          isEditing
            ? `Booking service "${data.offering.titleEn}" updated.`
            : `Booking service "${data.offering.titleEn}" created.`
        );
        setEditingOfferingId(null);
        setOfferingForm(EMPTY_OFFERING_FORM);
        await refreshData();
        loadAdmin();
      } else {
        flashError(data.error || 'Unable to save booking service offering.');
      }
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Network error while saving offering.');
    } finally {
      setSavingOffering(false);
    }
  };

  const deleteOffering = async (id: number) => {
    const res = await authFetch(`/api/admin/booking-offerings/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingOfferingId === id) {
        setEditingOfferingId(null);
        setOfferingForm(EMPTY_OFFERING_FORM);
      }
      flashSuccess('Booking service offering removed.');
      await refreshData();
      loadAdmin();
    }
  };

  const startEditBookingOrder = (bk: AdminBookingOrder) => {
    setEditingBookingId(bk.id);
    setBookingEditForm({
      serviceTitle: bk.serviceTitle,
      amountNpr: String(bk.amountNpr ?? 0),
      status: bk.status,
      paymentStatus: bk.paymentStatus,
      esewaRef: bk.esewaRef || '',
      adminNotes: bk.adminNotes || '',
    });
  };

  const saveBookingOrderEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBookingId === null) return;
    const res = await authFetch(`/api/admin/bookings/${editingBookingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...bookingEditForm,
        amountNpr: Number(bookingEditForm.amountNpr || 0),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      flashSuccess(`Booking ${data.booking.referenceNo} updated.`);
      setEditingBookingId(null);
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to update booking.');
    }
  };

  const deleteBookingOrder = async (id: number) => {
    const res = await authFetch(`/api/admin/bookings/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingBookingId === id) setEditingBookingId(null);
      flashSuccess('Booking record deleted.');
      loadAdmin();
    }
  };

  const startEditVacancy = (vac: VacancyItem) => {
    setEditingVacId(vac.id);
    setVacForm({
      slug: vac.slug || '',
      titleEn: vac.titleEn || '',
      titleNe: vac.titleNe || '',
      organizationEn: vac.organizationEn || '',
      organizationNe: vac.organizationNe || '',
      category: vac.category || 'IT & Software',
      employmentType: vac.employmentType || 'Full-Time',
      experienceLevel: vac.experienceLevel || '1-3 Years / Mid Level',
      openingsCount: vac.openingsCount || 1,
      qualificationEn: vac.qualificationEn || '',
      qualificationNe: vac.qualificationNe || '',
      locationEn: vac.locationEn || 'Kathmandu / Nepal',
      locationNe: vac.locationNe || 'काठमाडौं / नेपाल',
      descriptionEn: vac.descriptionEn || '',
      descriptionNe: vac.descriptionNe || '',
      salary: vac.salary || '',
      deadline: vac.deadline || '',
      imageUrl: vac.imageUrl || '',
      videoUrl: vac.videoUrl || '',
      contactEmail: vac.contactEmail || '',
      contactPhone: vac.contactPhone || '',
      officialNoticeUrl: vac.officialNoticeUrl || '',
      applicationUrl: vac.applicationUrl || '',
      verificationStatus: vac.verificationStatus || 'verified',
      isActive: vac.isActive !== false,
      isFeaturedOnHome: Boolean(vac.isFeaturedOnHome),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const uploadVacMediaFile = async (file: File, kind: 'image' | 'video') => {
    setUploadingVacMedia(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Media upload failed.');
      setVacForm((prev) => (kind === 'image' ? { ...prev, imageUrl: data.url } : { ...prev, videoUrl: data.url }));
      flashSuccess(kind === 'image' ? 'Job banner uploaded!' : 'Job intro video uploaded!');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to upload job media.');
    } finally {
      setUploadingVacMedia(null);
    }
  };

  const saveVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingVacId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/vacancies/${editingVacId}` : '/api/admin/vacancies',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vacForm),
      }
    );
    const data = await res.json();
    if (res.ok) {
      flashSuccess(isEditing ? `Job vacancy "${data.vacancy.titleEn}" updated.` : `Job vacancy "${data.vacancy.titleEn}" published.`);
      setEditingVacId(null);
      setVacForm(EMPTY_VAC_FORM);
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to save vacancy.');
    }
  };

  const toggleVacancyFlag = async (vac: VacancyItem, field: 'isActive' | 'isFeaturedOnHome') => {
    const res = await authFetch(`/api/admin/vacancies/${vac.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !vac[field] }),
    });
    if (res.ok) {
      flashSuccess(`Updated ${vac.titleEn}.`);
      await refreshData();
      loadAdmin();
    }
  };

  const deleteVacancy = async (id: number) => {
    const res = await authFetch(`/api/admin/vacancies/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingVacId === id) {
        setEditingVacId(null);
        setVacForm(EMPTY_VAC_FORM);
      }
      flashSuccess('Job vacancy and associated applications removed.');
      await refreshData();
      loadAdmin();
    }
  };

  const updateJobApplicationStatus = async (appId: number, status: string, adminNotes?: string) => {
    const res = await authFetch(`/api/admin/job-applications/${appId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminNotes }),
    });
    if (res.ok) {
      flashSuccess('Job application status updated.');
      loadAdmin();
    } else {
      const d = await res.json();
      flashError(d.error || 'Failed to update job application.');
    }
  };

  const deleteJobApplication = async (appId: number) => {
    const res = await authFetch(`/api/admin/job-applications/${appId}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      flashSuccess('Job application removed.');
      loadAdmin();
    }
  };

  const downloadApplicantResume = async (appId: number, fileName: string) => {
    const res = await authFetch(`/api/job-applications/${appId}/resume`);
    if (!res.ok) {
      flashError('Unable to download applicant CV.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'applicant-cv.pdf';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Assistance Types & Custom Data Collection Builders
  const startEditAssistType = (at: AssistanceTypeItem) => {
    setEditingAssistId(at.id);
    let sections: IntakeSectionKey[] = [
      'personal',
      'family',
      'address',
      'academic',
      'experience',
      'inclusive',
    ];
    let fields: CustomIntakeField[] = [];
    try {
      const sParsed = JSON.parse(at.enabledSectionsJson || '[]');
      if (Array.isArray(sParsed)) sections = sParsed;
    } catch {
      // default
    }
    try {
      const fParsed = JSON.parse(at.customFieldsJson || '[]');
      if (Array.isArray(fParsed)) fields = fParsed;
    } catch {
      // empty
    }
    setAssistForm({
      code: at.code,
      nameEn: at.nameEn,
      nameNe: at.nameNe,
      descriptionEn: at.descriptionEn || '',
      descriptionNe: at.descriptionNe || '',
      defaultFeeNpr: String(at.defaultFeeNpr),
      collectApplicantDetails: at.collectApplicantDetails,
      enabledSections: sections,
      customFields: fields,
      sortOrder: String(at.sortOrder),
      isActive: at.isActive,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditAssistType = () => {
    setEditingAssistId(null);
    setAssistForm(EMPTY_ASSIST_FORM);
  };

  const toggleAssistSection = (key: IntakeSectionKey) => {
    setAssistForm((prev) => {
      const exists = prev.enabledSections.includes(key);
      return {
        ...prev,
        enabledSections: exists
          ? prev.enabledSections.filter((s) => s !== key)
          : [...prev.enabledSections, key],
      };
    });
  };

  const addCustomFieldRow = () => {
    setAssistForm((prev) => ({
      ...prev,
      customFields: [
        ...prev.customFields,
        {
          key: `field_${prev.customFields.length + 1}`,
          labelEn: '',
          labelNe: '',
          fieldType: 'text',
          required: false,
          options: [],
        },
      ],
    }));
  };

  const updateCustomFieldRow = (idx: number, patch: Partial<CustomIntakeField>) => {
    setAssistForm((prev) => ({
      ...prev,
      customFields: prev.customFields.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    }));
  };

  const removeCustomFieldRow = (idx: number) => {
    setAssistForm((prev) => ({
      ...prev,
      customFields: prev.customFields.filter((_, i) => i !== idx),
    }));
  };

  const saveAssistanceType = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingAssistId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/assistance-types/${editingAssistId}` : '/api/admin/assistance-types',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: assistForm.code,
          nameEn: assistForm.nameEn,
          nameNe: assistForm.nameNe,
          descriptionEn: assistForm.descriptionEn,
          descriptionNe: assistForm.descriptionNe,
          defaultFeeNpr: Number(assistForm.defaultFeeNpr || 0),
          collectApplicantDetails: assistForm.collectApplicantDetails,
          enabledSectionsJson: JSON.stringify(assistForm.enabledSections),
          customFieldsJson: JSON.stringify(assistForm.customFields),
          sortOrder: Number(assistForm.sortOrder || 10),
          isActive: assistForm.isActive,
        }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      flashSuccess(
        isEditing
          ? `Updated assistance type "${data.assistanceType.nameEn}".`
          : `Added new assistance type "${data.assistanceType.nameEn}".`
      );
      cancelEditAssistType();
      await refreshData();
      loadAdmin();
    } else {
      flashError(data.error || 'Unable to save assistance type.');
    }
  };

  const deleteAssistanceType = async (id: number) => {
    const res = await authFetch(`/api/admin/assistance-types/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingAssistId === id) cancelEditAssistType();
      flashSuccess('Assistance type removed.');
      await refreshData();
      loadAdmin();
    } else {
      const data = await res.json();
      flashError(data.error || 'Unable to remove assistance type.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user || !isStaff) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <SeoHead title="Protected Administration" />
        <Shield className="w-10 h-10 text-[#102A43] mx-auto" aria-hidden="true" />
        <h1 className="font-display font-bold text-2xl text-[#102A43]">
          {t('Protected Administrator Route', 'संरक्षित प्रशासनिक क्षेत्र')}
        </h1>
        <p className="text-sm text-slate-600">
          {!user
            ? t(
                'Please sign in with your authorized administrator Google account to manage services, fees, colors, steps, and citizen requests.',
                'सेवा, शुल्क, रङ, चरणबद्ध ट्युटोरियल र अनुरोध व्यवस्थापन गर्न कृपया अधिकृत प्रशासक गुगल खाताबाट लगइन गर्नुहोस्।'
              )
            : t(
                'Access is restricted to authorized NagrikSewa administrators, content editors, and service operators.',
                'यो क्षेत्र अधिकृत प्रशासक, सामग्री सम्पादक र सेवा अपरेटरका लागि मात्र सीमित छ।'
              )}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!user && (
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg"
            >
              {t('Sign In to Admin Panel', 'प्रशासन प्यानलमा लगइन गर्नुहोस्')}
            </Link>
          )}
          <Link
            to="/"
            className="inline-block px-5 py-2.5 bg-[#102A43] text-white text-sm font-semibold rounded-lg"
          >
            {t('Return Home', 'गृहपृष्ठमा फर्कनुहोस्')}
          </Link>
        </div>
      </div>
    );
  }

  const adminTabs: { key: AdminSection; label: string; show: boolean }[] = [
    { key: 'overview', label: t('Analytics', 'सारांश'), show: true },
    { key: 'hero_gallery', label: t('Hero Carousel Photos', 'होम क्यारोसेल फोटो'), show: hasPerm('manageContent') },
    { key: 'branding', label: t('Site, Theme & Social Links', 'रङ, सम्पर्क र सामाजिक लिङ्क'), show: hasPerm('editSiteSettings') },
    { key: 'services', label: t('Services, Steps & Media', 'सेवा, चरण र मिडिया'), show: hasPerm('manageServices') },
    { key: 'bookings', label: t('Bookings & eSewa', 'बुकिङ र eSewa बिल'), show: hasPerm('manageServices') || hasPerm('manageRequests') },
    { key: 'academy', label: t('Education Academy', 'शिक्षा एकेडेमी'), show: hasPerm('manageServices') || hasPerm('manageRequests') },
    { key: 'shop', label: t('Shop & E-Commerce', 'पसल र ई-कमर्स'), show: hasPerm('manageServices') || hasPerm('manageRequests') },
    { key: 'business_near_me', label: t('Business Near Me', 'नजिकैको व्यवसाय CMS'), show: hasPerm('manageContent') || hasPerm('manageServices') },
    { key: 'wecare', label: t('Wecare4love & Marquee', 'Wecare4love र सूचना'), show: hasPerm('manageServices') || hasPerm('manageContent') || hasPerm('manageRequests') },
    {
      key: 'assistance_types',
      label: t('Assistance Types & PSC Fields', 'सहायता प्रकार र डेटा फारम'),
      show: hasPerm('manageAssistanceTypes'),
    },
    { key: 'offices', label: t('Offices', 'कार्यालय'), show: hasPerm('manageOffices') },
    { key: 'institutions', label: t('Private / NGO', 'निजी संस्था'), show: hasPerm('manageContent') },
    { key: 'news', label: t('News & Media', 'सूचना र मिडिया'), show: hasPerm('manageContent') },
    { key: 'community', label: t('Our Partner & Q&A', 'हाम्रो साझेदार र प्रश्नोत्तर'), show: hasPerm('manageCommunity') },
    { key: 'vacancies', label: t('Job Vacancy & Applicants', 'रोजगारी र आवेदनहरू'), show: hasPerm('manageContent') },
    { key: 'requests', label: t('Requests', 'अनुरोध'), show: hasPerm('manageRequests') },
    { key: 'reports', label: t('Reports', 'रिपोर्ट'), show: hasPerm('manageRequests') },
    { key: 'users', label: t('Users & Permissions', 'प्रयोगकर्ता र अनुमति'), show: hasPerm('manageUsers') },
    { key: 'database', label: t('Database & Download', 'डाटाबेस र डाउनलोड'), show: hasPerm('manageDatabase') },
    { key: 'settings', label: t('Audit & Tickets', 'अडिट र टिकट'), show: true },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <SeoHead title="NagrikSewa Admin Console" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#102A43]">
            {t('NagrikSewa Full CMS & Admin Console', 'नागरिक सेवा पूर्ण प्रशासन कन्सोल')}
          </h1>
          <div className="text-xs text-slate-500 mt-1">
            {profile?.email} · Role: <span className="font-semibold text-[#159447]">{profile?.role}</span>
          </div>
        </div>

        {hasPerm('manageDatabase') && (
          <button
            type="button"
            onClick={() => setTab('database')}
            className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors shadow-sm ${
              tab === 'database'
                ? 'bg-[#159447] text-white'
                : 'bg-[#102A43] hover:bg-[#193B5C] text-white'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('Database & Download Data', 'डाटाबेस र डाटा डाउनलोड')}</span>
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="p-3.5 bg-[#F5F8FC] border border-[#159447]/40 rounded-xl text-sm text-[#102A43]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {adminTabs
          .filter((item) => item.show)
          .map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                tab === item.key
                  ? 'bg-[#102A43] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
      </div>

      {/* 1. OVERVIEW */}
      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Object.entries(overview.stats).map(([key, val]) => (
              <div key={key} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}</div>
                <div className="font-mono-tabular font-bold text-2xl text-[#102A43] mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setTab('branding')}
              className="text-left bg-white border border-slate-200 hover:border-[#2385D1] rounded-xl p-5 space-y-1.5"
            >
              <Palette className="w-5 h-5 text-[#2385D1]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Edit Social Icons, Colors & Contact', 'सामाजिक लिङ्क, रङ र सम्पर्क सम्पादन')}
              </div>
              <p className="text-xs text-slate-600">
                Add, edit, or delete YouTube, Facebook, Instagram, TikTok, Snapchat, Play Store & WhatsApp icons, phone, colors, and hero text.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('services')}
              className="text-left bg-white border border-slate-200 hover:border-[#2385D1] rounded-xl p-5 space-y-1.5"
            >
              <Video className="w-5 h-5 text-[#159447]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Edit Services, Prices & Step Media', 'सेवा, शुल्क र चरणबद्ध भिडियो/तस्बिर')}
              </div>
              <p className="text-xs text-slate-600">
                Edit service prices, add line-by-line steps with images & videos, and set YouTube video links.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('assistance_types')}
              className="text-left bg-white border border-slate-200 hover:border-[#2385D1] rounded-xl p-5 space-y-1.5"
            >
              <Plus className="w-5 h-5 text-[#159447]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Assistance Types & PSC Fields', 'सहायता प्रकार र लोक सेवा फारम')}
              </div>
              <p className="text-xs text-slate-600">
                Add new assistance type options, enable Personal/Family/Academic sections, and create custom intake fields.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('users')}
              className="text-left bg-white border border-slate-200 hover:border-[#2385D1] rounded-xl p-5 space-y-1.5"
            >
              <UserPlus className="w-5 h-5 text-[#102A43]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Grant Admin & Editor Permissions', 'प्रशासक तथा सम्पादक अनुमति दिनुहोस्')}
              </div>
              <p className="text-xs text-slate-600">
                Pre-authorize any email for admin access and control what each staff role can open and edit.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('community')}
              className="text-left bg-white border border-slate-200 hover:border-[#2385D1] rounded-xl p-5 space-y-1.5"
            >
              <Users className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Our Partner & Q&A Network', 'हाम्रो साझेदार, प्रगति र प्रश्नोत्तर व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Add/edit partners, update Clients Found / Work Done / Commission Fee, highlight partners, and moderate posts & comments.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('vacancies')}
              className="text-left bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl p-5 space-y-1.5"
            >
              <Briefcase className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Job Vacancies & Applicants', 'रोजगारी विज्ञापन र आवेदक व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Publish/edit job posts with photo, video & text, manage user-posted jobs, feature jobs on Home, download applicant CVs & update status.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('bookings')}
              className="text-left bg-white border border-slate-200 hover:border-[#159447] rounded-xl p-5 space-y-1.5"
            >
              <Wallet className="w-5 h-5 text-[#159447]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Bookings & eSewa Billing', 'उडान, बस/EV, मार्केटिङ र eSewa बिल')}
              </div>
              <p className="text-xs text-slate-600">
                Edit or delete Home showcase packages (photos, videos, prices) and control all user bookings & eSewa orders.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('academy')}
              className="text-left bg-white border border-slate-200 hover:border-[#2385D1] rounded-xl p-5 space-y-1.5"
            >
              <GraduationCap className="w-5 h-5 text-[#2385D1]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Education Academy & Courses', 'शिक्षा कोर्स, PDF र भिडियो व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Add/edit Lok Sewa, Play Group–Class 12, AI & Computer courses, upload syllabus PDFs & lesson videos, and verify enrollments.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('shop')}
              className="text-left bg-white border border-slate-200 hover:border-[#159447] rounded-xl p-5 space-y-1.5"
            >
              <ShoppingBag className="w-5 h-5 text-[#159447]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage E-Commerce Shop & Orders', 'अनलाइन पसल, सामान र अर्डर व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Add/edit Gift Items, Toys, Baby Care, Skincare, Fashion & Appliances categories, products, prices & customer orders.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('business_near_me')}
              className="text-left bg-white border border-slate-200 hover:border-[#EA580C] rounded-xl p-5 space-y-1.5"
            >
              <Store className="w-5 h-5 text-[#EA580C]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Business Near Me & Categories', 'नजिकैको व्यवसाय, श्रेणी र मूल्य व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Create, edit, verify, update product/service prices, feature on Home, or delete all Business Near Me categories & storefronts.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('wecare')}
              className="text-left bg-white border border-slate-200 hover:border-[#D93829] rounded-xl p-5 space-y-1.5"
            >
              <HeartPulse className="w-5 h-5 text-[#D93829]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Wecare4love & Notice Marquee', 'Wecare4love स्वास्थ्य र सूचना पट्टी व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Edit live top marquee service notices, Doctors, Hospital/FastMed facilities, Blood Banks, Ambulances, Patient Records & Bookings.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('hero_gallery')}
              className="text-left bg-white border border-slate-200 hover:border-[#159447] rounded-xl p-5 space-y-1.5"
            >
              <ImageIcon className="w-5 h-5 text-[#159447]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Hero Carousel Photos', 'होम पेज क्यारोसेल फोटो व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Add, upload, change, reorder, show/hide, or delete the fixed-size poster & showcase cards shown on the Home page.
              </p>
            </button>

            {hasPerm('manageDatabase') && (
              <button
                type="button"
                onClick={() => setTab('database')}
                className="text-left bg-[#F5F8FC] border border-[#2385D1]/40 hover:border-[#102A43] rounded-xl p-5 space-y-1.5"
              >
                <Database className="w-5 h-5 text-[#102A43]" aria-hidden="true" />
                <div className="font-display font-bold text-base text-[#102A43]">
                  {t('Full Database & Data Export', 'पूर्ण डाटाबेस र फाइल डाउनलोड')}
                </div>
                <p className="text-xs text-slate-600">
                  Inspect server database details, view/add/edit/delete rows across all 56 tables, and download ZIP, Excel, CSV, JSON or SQL dumps.
                </p>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. SITE, THEME, COLORS & SOCIAL APP LINKS */}
      {tab === 'branding' && (
        <div className="space-y-6">
          <AdminSocialLinksManager onSuccess={flashSuccess} onError={flashError} />

          <form onSubmit={saveSiteSettings} className="space-y-6">
          {/* Live Logo & Header/Footer Preview */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  Live Header, Logo & Footer Color Preview
                </h2>
                <p className="text-xs text-slate-500">
                  Adjust any color below and click Save All Website Settings to apply live site-wide.
                </p>
              </div>
              <button
                type="button"
                onClick={resetDefaultColors}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Default Colors</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
              <div
                className="px-4 py-2 text-white flex flex-wrap items-center justify-end gap-3"
                style={{ backgroundColor: siteForm.headerTopBarBgColor }}
              >
                <span>{siteForm.email} · {siteForm.workingHoursEn}</span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span>{siteForm.phone} ({siteForm.phoneLabelEn})</span>
                  <NepalFlag className="w-3.5 h-3.5 shrink-0" />
                </span>
              </div>
              <div
                className="px-4 py-3 flex items-center justify-between border-b border-slate-200"
                style={{ backgroundColor: siteForm.headerBgColor, color: siteForm.headerTextColor }}
              >
                <div className="flex items-center gap-2">
                  <Logo
                    className="w-8 h-8"
                    bgColor={siteForm.logoBgColor}
                    accentColor={siteForm.logoAccentColor}
                    highlightColor={siteForm.logoHighlightColor}
                  />
                  <span className="font-display font-bold text-base">{siteForm.brandNameEn}</span>
                </div>
                <span
                  className="px-3 py-1.5 rounded text-white font-semibold"
                  style={{ backgroundColor: siteForm.primaryColor }}
                >
                  Request Assistance
                </span>
              </div>
              <div
                className="px-4 py-3 flex items-center justify-between"
                style={{ backgroundColor: siteForm.footerBgColor, color: siteForm.footerTextColor }}
              >
                <span>Footer Preview · {siteForm.officeAddressEn}</span>
                <span
                  className="px-2 py-0.5 rounded"
                  style={{ backgroundColor: siteForm.footerBottomBgColor }}
                >
                  {siteForm.domainName}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 pt-2">
              {(
                [
                  { key: 'logoBgColor', label: 'Logo Background' },
                  { key: 'logoAccentColor', label: 'Logo Mountain / Accent' },
                  { key: 'logoHighlightColor', label: 'Logo Highlight Dot' },
                  { key: 'primaryColor', label: 'Primary Button Color' },
                  { key: 'headerTopBarBgColor', label: 'Header Top Bar BG' },
                  { key: 'headerBgColor', label: 'Header Main BG' },
                  { key: 'headerTextColor', label: 'Header Text Color' },
                  { key: 'secondaryColor', label: 'Secondary Brand Color' },
                  { key: 'footerBgColor', label: 'Footer Background' },
                  { key: 'footerBottomBgColor', label: 'Footer Bottom Bar BG' },
                  { key: 'footerTextColor', label: 'Footer Text Color' },
                ] as const
              ).map((c) => (
                <div key={c.key} className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-2.5">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">{c.label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={siteForm[c.key]}
                      onChange={(e) => setSiteForm({ ...siteForm, [c.key]: e.target.value })}
                      className="w-9 h-8 rounded border border-slate-300 cursor-pointer bg-white"
                    />
                    <input
                      type="text"
                      value={siteForm[c.key]}
                      onChange={(e) => setSiteForm({ ...siteForm, [c.key]: e.target.value })}
                      className="flex-1 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono-tabular uppercase"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Contact, Brand & YouTube Settings */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              Contact Details, Brand & Global YouTube Button
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone Number</label>
                <input
                  value={siteForm.phone}
                  onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone Label</label>
                <input
                  value={siteForm.phoneLabelEn}
                  onChange={(e) => setSiteForm({ ...siteForm, phoneLabelEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Support Email</label>
                <input
                  value={siteForm.email}
                  onChange={(e) => setSiteForm({ ...siteForm, email: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Brand Name (EN)</label>
                <input
                  value={siteForm.brandNameEn}
                  onChange={(e) => setSiteForm({ ...siteForm, brandNameEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Brand Name (NE)</label>
                <input
                  value={siteForm.brandNameNe}
                  onChange={(e) => setSiteForm({ ...siteForm, brandNameNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Domain Display</label>
                <input
                  value={siteForm.domainName}
                  onChange={(e) => setSiteForm({ ...siteForm, domainName: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Working Hours (EN)</label>
                <input
                  value={siteForm.workingHoursEn}
                  onChange={(e) => setSiteForm({ ...siteForm, workingHoursEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Working Hours (NE)</label>
                <input
                  value={siteForm.workingHoursNe}
                  onChange={(e) => setSiteForm({ ...siteForm, workingHoursNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Office Address (EN)</label>
                <input
                  value={siteForm.officeAddressEn}
                  onChange={(e) => setSiteForm({ ...siteForm, officeAddressEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Office Address (NE)</label>
                <input
                  value={siteForm.officeAddressNe}
                  onChange={(e) => setSiteForm({ ...siteForm, officeAddressNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Default YouTube Link (Over All Services)
                </label>
                <input
                  value={siteForm.defaultYoutubeUrl}
                  onChange={(e) => setSiteForm({ ...siteForm, defaultYoutubeUrl: e.target.value })}
                  placeholder="https://www.youtube.com/@NagrikSewa"
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">YouTube Button Label (EN / NE)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    value={siteForm.youtubeButtonLabelEn}
                    onChange={(e) => setSiteForm({ ...siteForm, youtubeButtonLabelEn: e.target.value })}
                    className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-2 py-2 text-xs"
                  />
                  <input
                    value={siteForm.youtubeButtonLabelNe}
                    onChange={(e) => setSiteForm({ ...siteForm, youtubeButtonLabelNe: e.target.value })}
                    className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-2 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Website Text Content */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              Homepage Hero, Tagline, About & Footer Text
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tagline (EN)</label>
                <input
                  value={siteForm.taglineEn}
                  onChange={(e) => setSiteForm({ ...siteForm, taglineEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tagline (NE)</label>
                <input
                  value={siteForm.taglineNe}
                  onChange={(e) => setSiteForm({ ...siteForm, taglineNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Hero Headline (EN)</label>
                <input
                  value={siteForm.heroHeadlineEn}
                  onChange={(e) => setSiteForm({ ...siteForm, heroHeadlineEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Hero Headline (NE)</label>
                <input
                  value={siteForm.heroHeadlineNe}
                  onChange={(e) => setSiteForm({ ...siteForm, heroHeadlineNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Hero Subheadline (EN)</label>
                <textarea
                  rows={2}
                  value={siteForm.heroSubheadlineEn}
                  onChange={(e) => setSiteForm({ ...siteForm, heroSubheadlineEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Hero Subheadline (NE)</label>
                <textarea
                  rows={2}
                  value={siteForm.heroSubheadlineNe}
                  onChange={(e) => setSiteForm({ ...siteForm, heroSubheadlineNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Footer Description (EN)</label>
                <textarea
                  rows={2}
                  value={siteForm.footerDescriptionEn}
                  onChange={(e) => setSiteForm({ ...siteForm, footerDescriptionEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Footer Description (NE)</label>
                <textarea
                  rows={2}
                  value={siteForm.footerDescriptionNe}
                  onChange={(e) => setSiteForm({ ...siteForm, footerDescriptionNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">About Page Summary (EN)</label>
                <textarea
                  rows={3}
                  value={siteForm.aboutSummaryEn}
                  onChange={(e) => setSiteForm({ ...siteForm, aboutSummaryEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">About Page Summary (NE)</label>
                <textarea
                  rows={3}
                  value={siteForm.aboutSummaryNe}
                  onChange={(e) => setSiteForm({ ...siteForm, aboutSummaryNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Disclaimer Notice (EN)</label>
                <textarea
                  rows={2}
                  value={siteForm.disclaimerBannerEn}
                  onChange={(e) => setSiteForm({ ...siteForm, disclaimerBannerEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Disclaimer Notice (NE)</label>
                <textarea
                  rows={2}
                  value={siteForm.disclaimerBannerNe}
                  onChange={(e) => setSiteForm({ ...siteForm, disclaimerBannerNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Save All Website Settings & Theme</span>
              </button>
            </div>
          </div>
          </form>
        </div>
      )}

      {/* 3. SERVICES, LINE-BY-LINE STEPS & MEDIA */}
      {tab === 'services' && (
        <div className="space-y-6">
          <form onSubmit={saveService} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display font-bold text-lg text-[#102A43]">
                {editingServiceId !== null
                  ? t('Edit Service, Pricing & Step-by-Step Media', 'सेवा, शुल्क र चरणबद्ध मिडिया सम्पादन')
                  : t('Add New Service Guide', 'नयाँ सेवा थप्नुहोस्')}
              </h2>
              {editingServiceId !== null && (
                <button
                  type="button"
                  onClick={cancelEditService}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#102A43]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('Cancel Edit', 'सम्पादन रद्द गर्नुहोस्')}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">URL Slug *</label>
                <input
                  required
                  disabled={editingServiceId !== null}
                  placeholder="e.g. voter-registration"
                  value={svcForm.slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSvcForm({ ...svcForm, slug: e.target.value });
                  }}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Category *</label>
                <select
                  required
                  value={svcForm.categoryId}
                  onChange={(e) => setSvcForm({ ...svcForm, categoryId: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  NagrikSewa Assistance Fee (NPR) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="e.g. 250"
                  value={svcForm.assistanceFeeNpr}
                  onChange={(e) => setSvcForm({ ...svcForm, assistanceFeeNpr: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">English Title *</label>
                <input
                  required
                  placeholder="English Title"
                  value={svcForm.titleEn}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    if (editingServiceId === null && !slugManuallyEdited) {
                      const autoSlug = nextTitle
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-+|-+$/g, '')
                        .slice(0, 90);
                      setSvcForm({ ...svcForm, titleEn: nextTitle, slug: autoSlug });
                    } else {
                      setSvcForm({ ...svcForm, titleEn: nextTitle });
                    }
                  }}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nepali Title *</label>
                <input
                  required
                  placeholder="नेपाली शीर्षक"
                  value={svcForm.titleNe}
                  onChange={(e) => setSvcForm({ ...svcForm, titleNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Responsible Authority (EN)</label>
                <input
                  placeholder="e.g. Department of Passports"
                  value={svcForm.authorityEn}
                  onChange={(e) => setSvcForm({ ...svcForm, authorityEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Summary (EN)</label>
                <input
                  placeholder="Short English summary"
                  value={svcForm.summaryEn}
                  onChange={(e) => setSvcForm({ ...svcForm, summaryEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Summary (NE)</label>
                <input
                  placeholder="छोटो नेपाली विवरण"
                  value={svcForm.summaryNe}
                  onChange={(e) => setSvcForm({ ...svcForm, summaryNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Official Portal URL</label>
                <input
                  placeholder="https://..."
                  value={svcForm.officialUrl}
                  onChange={(e) => setSvcForm({ ...svcForm, officialUrl: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  YouTube Video Tutorial URL (Service Button)
                </label>
                <input
                  placeholder="https://www.youtube.com/watch?v=... (optional; falls back to global link)"
                  value={svcForm.youtubeUrl}
                  onChange={(e) => setSvcForm({ ...svcForm, youtubeUrl: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Government Fee Info (EN)</label>
                <input
                  placeholder="e.g. NPR 5,000"
                  value={svcForm.govFeeEn}
                  onChange={(e) => setSvcForm({ ...svcForm, govFeeEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Government Fee Info (NE)</label>
                <input
                  placeholder="सरकारी राजस्व विवरण"
                  value={svcForm.govFeeNe}
                  onChange={(e) => setSvcForm({ ...svcForm, govFeeNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Processing Time (EN)</label>
                <input
                  placeholder="e.g. 5–15 working days"
                  value={svcForm.processingTimeEn}
                  onChange={(e) => setSvcForm({ ...svcForm, processingTimeEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Authority Contact Info</label>
                <input
                  placeholder="Phone / desk info"
                  value={svcForm.contactInfo}
                  onChange={(e) => setSvcForm({ ...svcForm, contactInfo: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Verification Status</label>
                <select
                  value={svcForm.verificationStatus}
                  onChange={(e) => setSvcForm({ ...svcForm, verificationStatus: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="verified">Verified</option>
                  <option value="pending_verification">Pending Verification</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Service Card Photo URL / Upload (Shown on Home & Catalog Cards)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    placeholder="https://... or /uploads/... (optional)"
                    value={svcForm.imageUrl}
                    onChange={(e) => setSvcForm({ ...svcForm, imageUrl: e.target.value })}
                    className="flex-1 min-w-[200px] bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploadingServiceImg ? '...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => uploadServiceImage(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Line-by-Line Step Builder with Image & Video per step */}
            <div className="border-t border-slate-200 pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base text-[#102A43]">
                    Line-by-Line Task Steps (Image & Video for Each Step)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Add steps line by line to guide citizens visually. Attach an image and/or YouTube or MP4 video for each step.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addStepLine}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Step Line</span>
                </button>
              </div>

              {stepsList.length === 0 ? (
                <div className="bg-[#F5F8FC] border border-dashed border-slate-300 rounded-lg p-4 text-xs text-slate-500 text-center">
                  No custom steps added yet. Click &ldquo;Add Step Line&rdquo; to build step-by-step instructions with images and videos.
                </div>
              ) : (
                <div className="space-y-3">
                  {stepsList.map((st, idx) => (
                    <div
                      key={idx}
                      className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-[#159447]">
                          STEP {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveStepLine(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveStepLine(idx, 1)}
                            disabled={idx === stepsList.length - 1}
                            className="p-1 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStepLine(idx)}
                            className="p-1 rounded border border-red-200 bg-white text-red-600"
                            title="Remove Step"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          placeholder="Step Title (EN)"
                          value={st.titleEn}
                          onChange={(e) => updateStepField(idx, 'titleEn', e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
                        />
                        <input
                          placeholder="चरण शीर्षक (NE)"
                          value={st.titleNe}
                          onChange={(e) => updateStepField(idx, 'titleNe', e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
                        />
                        <textarea
                          rows={2}
                          placeholder="Step Details / Instructions (EN)"
                          value={st.detailEn}
                          onChange={(e) => updateStepField(idx, 'detailEn', e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                        <textarea
                          rows={2}
                          placeholder="चरण विवरण (NE)"
                          value={st.detailNe}
                          onChange={(e) => updateStepField(idx, 'detailNe', e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
                          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                            <span className="inline-flex items-center gap-1">
                              <ImageIcon className="w-3.5 h-3.5 text-[#2385D1]" />
                              Step Image URL or Upload
                            </span>
                            <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#F5F8FC] border border-slate-200 cursor-pointer hover:bg-slate-100 text-[11px] font-semibold">
                              <Upload className="w-3 h-3" />
                              <span>
                                {uploadingStepIdx === `${idx}-imageUrl` ? 'Uploading...' : 'Upload Image'}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={(e) =>
                                  uploadStepMedia(idx, 'imageUrl', e.target.files?.[0])
                                }
                              />
                            </label>
                          </div>
                          <input
                            placeholder="https://... or /api/media/..."
                            value={st.imageUrl}
                            onChange={(e) => updateStepField(idx, 'imageUrl', e.target.value)}
                            className="w-full bg-[#F5F8FC] border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                          />
                        </div>

                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
                          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                            <span className="inline-flex items-center gap-1">
                              <Video className="w-3.5 h-3.5 text-red-600" />
                              Step Video (YouTube URL or MP4 Upload)
                            </span>
                            <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#F5F8FC] border border-slate-200 cursor-pointer hover:bg-slate-100 text-[11px] font-semibold">
                              <Upload className="w-3 h-3" />
                              <span>
                                {uploadingStepIdx === `${idx}-videoUrl` ? 'Uploading...' : 'Upload Video'}
                              </span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm"
                                className="hidden"
                                onChange={(e) =>
                                  uploadStepMedia(idx, 'videoUrl', e.target.files?.[0])
                                }
                              />
                            </label>
                          </div>
                          <input
                            placeholder="https://youtube.com/watch?v=... or /api/media/..."
                            value={st.videoUrl}
                            onChange={(e) => updateStepField(idx, 'videoUrl', e.target.value)}
                            className="w-full bg-[#F5F8FC] border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={svcForm.isPopular}
                  onChange={(e) => setSvcForm({ ...svcForm, isPopular: e.target.checked })}
                />
                <span>{t('Show in Popular Services', 'लोकप्रिय सेवामा देखाउनुहोस्')}</span>
              </label>

              <button
                type="submit"
                disabled={savingService}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg disabled:opacity-50"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>
                  {savingService
                    ? t('Saving...', 'सुरक्षित हुँदैछ...')
                    : editingServiceId !== null
                    ? t('Save Service & Steps', 'सेवा र चरणहरू सुरक्षित गर्नुहोस्')
                    : t('Add Service', 'सेवा थप्नुहोस्')}
                </span>
              </button>
            </div>
          </form>

          {/* Existing Services List */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#102A43]">
                  {t('Existing Services, Pricing & Steps', 'हालका सेवाहरू र शुल्क तालिका')} ({filteredServices.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Click Edit to update price, YouTube link, or line-by-line steps with images & videos.
                </p>
              </div>
              <input
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder={t('Filter services...', 'सेवा खोज्नुहोस्...')}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-1.5 text-sm w-60"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Assistance Price</th>
                    <th className="py-3 px-4">Steps & Video</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredServices.map((svc) => {
                    let stepCount = 0;
                    try {
                      const arr = JSON.parse(svc.stepsJson || '[]');
                      if (Array.isArray(arr)) stepCount = arr.length;
                    } catch {
                      stepCount = 0;
                    }
                    return (
                      <tr key={svc.id} className="hover:bg-[#F5F8FC]/60">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#102A43]">{lang === 'ne' ? svc.titleNe : svc.titleEn}</div>
                          <div className="text-xs text-slate-500 font-mono-tabular">/{svc.slug}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {categoryNameById.get(svc.categoryId) || `#${svc.categoryId}`}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-[#159447]">
                          NPR {svc.assistanceFeeNpr}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          <span>{stepCount} steps</span>
                          {svc.youtubeUrl && (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-red-600 font-medium">
                              <Youtube className="w-3 h-3" /> Custom YT
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => startEditService(svc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-100"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>Edit / Steps</span>
                          </button>
                          {confirmDeleteKey === `svc-${svc.id}` ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => deleteService(svc.id)}
                                className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                              >
                                Confirm Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="px-2 py-1 rounded border border-slate-200 text-xs text-slate-600"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(`svc-${svc.id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3B. ASSISTANCE TYPES & PSC DATA COLLECTION BUILDER */}
      {tab === 'assistance_types' && (
        <div className="space-y-6">
          <form onSubmit={saveAssistanceType} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {editingAssistId !== null
                    ? `Editing Assistance Type: ${assistForm.nameEn}`
                    : 'Add New Assistance Type & Configure PSC / Data Collection Fields'}
                </h2>
                <p className="text-xs text-slate-500">
                  Add custom assistance options to /request-service, set fees, choose which Personal/Family/Address/Academic/Experience/Inclusive sections appear, and define extra fields.
                </p>
              </div>
              {editingAssistId !== null && (
                <button
                  type="button"
                  onClick={cancelEditAssistType}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Type Code *</label>
                <input
                  required
                  disabled={editingAssistId !== null}
                  placeholder="e.g. teacher_tsc_form"
                  value={assistForm.code}
                  onChange={(e) => setAssistForm({ ...assistForm, code: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:opacity-60 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Display Name (EN) *</label>
                <input
                  required
                  placeholder="e.g. TSC / Teacher License Form"
                  value={assistForm.nameEn}
                  onChange={(e) => setAssistForm({ ...assistForm, nameEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Display Name (NE) *</label>
                <input
                  required
                  placeholder="उदा: शिक्षक सेवा आयोग फारम"
                  value={assistForm.nameNe}
                  onChange={(e) => setAssistForm({ ...assistForm, nameNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Fee (NPR)</label>
                  <input
                    type="number"
                    min={0}
                    value={assistForm.defaultFeeNpr}
                    onChange={(e) => setAssistForm({ ...assistForm, defaultFeeNpr: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={assistForm.sortOrder}
                    onChange={(e) => setAssistForm({ ...assistForm, sortOrder: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Description (EN)"
                value={assistForm.descriptionEn}
                onChange={(e) => setAssistForm({ ...assistForm, descriptionEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Description (NE)"
                value={assistForm.descriptionNe}
                onChange={(e) => setAssistForm({ ...assistForm, descriptionNe: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="font-semibold text-xs text-[#102A43]">
                Data Collection Sections Enabled for This Assistance Type:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {INTAKE_SECTION_LABELS.map((sec) => (
                  <label
                    key={sec.key}
                    className="flex items-center gap-2 p-2.5 bg-[#F5F8FC] border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={assistForm.enabledSections.includes(sec.key)}
                      onChange={() => toggleAssistSection(sec.key)}
                    />
                    <span className="text-[#102A43]">{sec.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-xs text-[#102A43]">
                    Extra Custom Data Collection Fields (Optional)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Add custom questions or fields (text, date, number, dropdown) specific to this assistance type.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addCustomFieldRow}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2385D1] text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Custom Field</span>
                </button>
              </div>

              {assistForm.customFields.map((cf, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-[#F5F8FC] border border-slate-200 rounded-lg p-3">
                  <input
                    placeholder="Field Key (e.g. rollNo)"
                    value={cf.key}
                    onChange={(e) => updateCustomFieldRow(idx, { key: e.target.value })}
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-mono-tabular"
                  />
                  <input
                    placeholder="Label (EN)"
                    value={cf.labelEn}
                    onChange={(e) => updateCustomFieldRow(idx, { labelEn: e.target.value })}
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  />
                  <input
                    placeholder="Label (NE)"
                    value={cf.labelNe}
                    onChange={(e) => updateCustomFieldRow(idx, { labelNe: e.target.value })}
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={cf.fieldType}
                    onChange={(e) =>
                      updateCustomFieldRow(idx, {
                        fieldType: e.target.value as CustomIntakeField['fieldType'],
                      })
                    }
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  >
                    <option value="text">Text</option>
                    <option value="textarea">Long Text</option>
                    <option value="number">Number</option>
                    <option value="date">Date</option>
                    <option value="select">Dropdown</option>
                  </select>
                  <input
                    placeholder="Dropdown options (comma separated)"
                    value={(cf.options || []).join(', ')}
                    onChange={(e) =>
                      updateCustomFieldRow(idx, {
                        options: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={cf.required}
                        onChange={(e) => updateCustomFieldRow(idx, { required: e.target.checked })}
                      />
                      <span>Req</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeCustomFieldRow(idx)}
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={assistForm.isActive}
                    onChange={(e) => setAssistForm({ ...assistForm, isActive: e.target.checked })}
                  />
                  <span>Active on Request Form</span>
                </label>
                <label className="inline-flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={assistForm.collectApplicantDetails}
                    onChange={(e) =>
                      setAssistForm({ ...assistForm, collectApplicantDetails: e.target.checked })
                    }
                  />
                  <span>Collect Full PSC Applicant Profile</span>
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#159447] text-white text-sm font-semibold rounded-lg"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{editingAssistId !== null ? 'Update Assistance Type' : 'Save Assistance Type'}</span>
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4">Assistance Type</th>
                  <th className="py-3 px-4">Default Fee</th>
                  <th className="py-3 px-4">Enabled Sections</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminAssistanceTypes.map((at) => (
                  <tr key={at.id}>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#102A43]">{at.nameEn}</div>
                      <div className="text-xs text-slate-500 font-mono-tabular">{at.code} · {at.nameNe}</div>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-[#159447]">
                      NPR {at.defaultFeeNpr}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{at.enabledSectionsJson}</td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {at.isActive ? (
                        <span className="text-[#159447]">Active</span>
                      ) : (
                        <span className="text-slate-400">Hidden</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => startEditAssistType(at)}
                        className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-[#102A43]"
                      >
                        Edit
                      </button>
                      {confirmDeleteKey === `ast-${at.id}` ? (
                        <span className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => deleteAssistanceType(at.id)}
                            className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="px-2 py-1 rounded border border-slate-200 text-xs"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(`ast-${at.id}`)}
                          className="px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. OFFICES */}
      {tab === 'offices' && (
        <div className="space-y-6">
          <form onSubmit={saveOffice} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#102A43]">
                {editingOfficeId !== null ? 'Edit Office Entry' : 'Add Office Directory Entry'}
              </h2>
              {editingOfficeId !== null && (
                <button type="button" onClick={cancelEditOffice} className="text-xs font-semibold text-slate-600">
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input required disabled={editingOfficeId !== null} placeholder="Slug" value={offForm.slug} onChange={(e) => setOffForm({ ...offForm, slug: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:opacity-60" />
              <select value={offForm.provinceId} onChange={(e) => setOffForm({ ...offForm, provinceId: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm">
                <option value="">Select Province</option>
                {provinces.map((p) => <option key={p.id} value={p.id}>{p.nameEn}</option>)}
              </select>
              <input placeholder="Office Type" value={offForm.officeType} onChange={(e) => setOffForm({ ...offForm, officeType: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input required placeholder="Office Name (EN)" value={offForm.nameEn} onChange={(e) => setOffForm({ ...offForm, nameEn: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input required placeholder="Office Name (NE)" value={offForm.nameNe} onChange={(e) => setOffForm({ ...offForm, nameNe: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Phone" value={offForm.phone} onChange={(e) => setOffForm({ ...offForm, phone: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input required placeholder="Address (EN)" value={offForm.addressEn} onChange={(e) => setOffForm({ ...offForm, addressEn: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Email" value={offForm.email} onChange={(e) => setOffForm({ ...offForm, email: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Official Website (https://...)" value={offForm.website} onChange={(e) => setOffForm({ ...offForm, website: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-[#159447] text-white text-sm font-semibold rounded-lg">
              {editingOfficeId !== null ? 'Update Office' : 'Save Office'}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4">Office Name</th>
                  <th className="py-3 px-4">Phone / Address</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offices.map((off) => (
                  <tr key={off.id}>
                    <td className="py-3 px-4 font-medium text-[#102A43]">{off.nameEn}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{off.phone} · {off.addressEn}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button type="button" onClick={() => startEditOffice(off)} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-[#102A43]">Edit</button>
                      {confirmDeleteKey === `off-${off.id}` ? (
                        <span className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => deleteOffice(off.id)} className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold">Confirm</button>
                          <button type="button" onClick={() => setConfirmDeleteKey(null)} className="px-2 py-1 rounded border border-slate-200 text-xs">Cancel</button>
                        </span>
                      ) : (
                        <button type="button" onClick={() => setConfirmDeleteKey(`off-${off.id}`)} className="px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700">Remove</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. PRIVATE / NON-GOV INSTITUTIONS */}
      {tab === 'institutions' && (
        <div className="space-y-6">
          <form onSubmit={saveInstitution} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#102A43]">
                {editingInstId !== null ? 'Edit Private / NGO Institution' : 'Add Non-Government / Private Institution'}
              </h2>
              {editingInstId !== null && (
                <button type="button" onClick={() => { setEditingInstId(null); setInstForm(EMPTY_INST_FORM); }} className="text-xs font-semibold text-slate-600">Cancel Edit</button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input required disabled={editingInstId !== null} placeholder="Slug" value={instForm.slug} onChange={(e) => setInstForm({ ...instForm, slug: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:opacity-60" />
              <input required placeholder="Name (EN)" value={instForm.nameEn} onChange={(e) => setInstForm({ ...instForm, nameEn: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Name (NE)" value={instForm.nameNe} onChange={(e) => setInstForm({ ...instForm, nameNe: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input required placeholder="Sector (e.g. Banking & Finance)" value={instForm.sector} onChange={(e) => setInstForm({ ...instForm, sector: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input required placeholder="Address" value={instForm.addressEn} onChange={(e) => setInstForm({ ...instForm, addressEn: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Phone" value={instForm.contactPhone} onChange={(e) => setInstForm({ ...instForm, contactPhone: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Email" value={instForm.contactEmail} onChange={(e) => setInstForm({ ...instForm, contactEmail: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Website" value={instForm.website} onChange={(e) => setInstForm({ ...instForm, website: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Services Offered" value={instForm.availableServicesEn} onChange={(e) => setInstForm({ ...instForm, availableServicesEn: e.target.value })} className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-[#159447] text-white text-sm font-semibold rounded-lg">
              {editingInstId !== null ? 'Update Institution' : 'Add Institution'}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {institutions.map((inst) => (
              <div key={inst.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-sm text-[#102A43]">{inst.nameEn}</div>
                  <div className="text-xs text-slate-500">{inst.sector} · {inst.contactPhone} · {inst.addressEn}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => startEditInstitution(inst)} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-[#102A43]">Edit</button>
                  {confirmDeleteKey === `inst-${inst.id}` ? (
                    <span className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => deleteInstitution(inst.id)} className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold">Confirm</button>
                      <button type="button" onClick={() => setConfirmDeleteKey(null)} className="px-2 py-1 rounded border border-slate-200 text-xs">Cancel</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteKey(`inst-${inst.id}`)} className="px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700">Remove</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. NEWS & NOTICES (WITH IMAGE, VIDEO & FULL TEXT) */}
      {tab === 'news' && (
        <div className="space-y-6">
          <form onSubmit={saveNews} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {editingNewsId !== null ? 'Edit Notice & Media' : 'Publish Verified Notice (Text, Image & Video)'}
                </h2>
                <p className="text-xs text-slate-500">
                  Notices with photos, videos, and full text appear on the News portal, Home Page feed, and Featured Slide Carousel.
                </p>
              </div>
              {editingNewsId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNewsId(null);
                    setNewsForm(EMPTY_NEWS_FORM);
                  }}
                  className="text-xs font-semibold text-slate-600"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                disabled={editingNewsId !== null}
                placeholder="Slug (e.g. psc-calendar-2083)"
                value={newsForm.slug}
                onChange={(e) => setNewsForm({ ...newsForm, slug: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:opacity-60"
              />
              <input
                placeholder="Category (e.g. Official Notice, PSC, Advisory)"
                value={newsForm.category}
                onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Source Authority Name"
                value={newsForm.sourceName}
                onChange={(e) => setNewsForm({ ...newsForm, sourceName: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Title (EN)"
                value={newsForm.titleEn}
                onChange={(e) => setNewsForm({ ...newsForm, titleEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Title (NE)"
                value={newsForm.titleNe}
                onChange={(e) => setNewsForm({ ...newsForm, titleNe: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Source URL (https://...)"
                value={newsForm.sourceUrl}
                onChange={(e) => setNewsForm({ ...newsForm, sourceUrl: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Summary (EN)"
                value={newsForm.summaryEn}
                onChange={(e) => setNewsForm({ ...newsForm, summaryEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Summary (NE)"
                value={newsForm.summaryNe}
                onChange={(e) => setNewsForm({ ...newsForm, summaryNe: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={newsForm.publishedDate}
                  onChange={(e) => setNewsForm({ ...newsForm, publishedDate: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                />
                <input
                  placeholder="Nepali BS Date"
                  value={newsForm.nepaliDate}
                  onChange={(e) => setNewsForm({ ...newsForm, nepaliDate: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Body Text (English)
                </label>
                <textarea
                  rows={3}
                  placeholder="Full English notice details..."
                  value={newsForm.bodyEn}
                  onChange={(e) => setNewsForm({ ...newsForm, bodyEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Body Text (Nepali)
                </label>
                <textarea
                  rows={3}
                  placeholder="पूरा नेपाली सूचना विवरण..."
                  value={newsForm.bodyNe}
                  onChange={(e) => setNewsForm({ ...newsForm, bodyNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#F5F8FC] border border-slate-200 rounded-xl p-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#102A43]">
                  Notice Image (Upload JPG/PNG/WEBP or Paste URL)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    placeholder="Image URL (/api/media/... or https://...)"
                    value={newsForm.imageUrl}
                    onChange={(e) => setNewsForm({ ...newsForm, imageUrl: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0">
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploadingNewsMedia === 'image' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => uploadNewsMedia('image', e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#102A43]">
                  Notice Video (Upload MP4/WEBM or Paste YouTube / Video URL)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    placeholder="YouTube URL or MP4 URL"
                    value={newsForm.videoUrl}
                    onChange={(e) => setNewsForm({ ...newsForm, videoUrl: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-2 bg-[#2385D1] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0">
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploadingNewsMedia === 'video' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="sr-only"
                      onChange={(e) => uploadNewsMedia('video', e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            </div>

            {(newsForm.imageUrl || newsForm.videoUrl) && (
              <RichMediaViewer
                imageUrl={newsForm.imageUrl}
                videoUrl={newsForm.videoUrl}
                alt={newsForm.titleEn || 'Notice preview'}
                compact
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <select
                value={newsForm.verificationStatus}
                onChange={(e) => setNewsForm({ ...newsForm, verificationStatus: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
              >
                <option value="verified">Verified Notice</option>
                <option value="pending_verification">Pending Verification</option>
              </select>

              <button type="submit" className="px-5 py-2.5 bg-[#159447] text-white text-sm font-semibold rounded-lg">
                {editingNewsId !== null ? 'Update Notice' : 'Publish Notice'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {news.map((item) => (
              <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-sm text-[#102A43]">{item.titleEn}</div>
                  <div className="text-xs text-slate-500">
                    {item.category} · {item.sourceName} · {item.publishedDate}
                    {item.imageUrl ? ' · Image' : ''}
                    {item.videoUrl ? ' · Video' : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => startEditNews(item)} className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-[#102A43]">Edit</button>
                  {confirmDeleteKey === `news-${item.id}` ? (
                    <span className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => deleteNews(item.id)} className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold">Confirm</button>
                      <button type="button" onClick={() => setConfirmDeleteKey(null)} className="px-2 py-1 rounded border border-slate-200 text-xs">Cancel</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteKey(`news-${item.id}`)} className="px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700">Remove</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3B. BOOKINGS CATALOG & ALL USER ORDERS CONTROL (FLIGHTS, EV/BUS, MARKETING, STUDY ABROAD, ESEWA GOV BILLS) */}
      {tab === 'bookings' && (
        <div className="space-y-6">
          {/* Sub-section A: Offerings Catalog CRUD */}
          <form onSubmit={saveOffering} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {editingOfferingId !== null
                    ? `Edit Booking / Billing Service Offering #${editingOfferingId}`
                    : 'Add Booking or eSewa Gov Billing Showcase Card'}
                </h2>
                <p className="text-xs text-slate-500">
                  Control Home Page showcase cards, photos, walkthrough videos, NPR pricing, and eSewa merchant codes across all 5 service portals.
                </p>
              </div>
              {editingOfferingId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingOfferingId(null);
                    setOfferingForm(EMPTY_OFFERING_FORM);
                  }}
                  className="text-xs font-semibold text-slate-600 hover:text-[#102A43]"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Service Division *</label>
                <select
                  value={offeringForm.division}
                  onChange={(e) =>
                    setOfferingForm({ ...offeringForm, division: e.target.value as BookingDivision })
                  }
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  {BOOKING_DIVISIONS.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.titleEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Slug *</label>
                <input
                  required
                  placeholder="e.g. domestic-nepal-flights"
                  value={offeringForm.slug}
                  onChange={(e) => setOfferingForm({ ...offeringForm, slug: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Price Label (EN)</label>
                <input
                  placeholder="e.g. From NPR 4,200"
                  value={offeringForm.priceLabelEn}
                  onChange={(e) => setOfferingForm({ ...offeringForm, priceLabelEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Title (English) *</label>
                <input
                  required
                  value={offeringForm.titleEn}
                  onChange={(e) => setOfferingForm({ ...offeringForm, titleEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Title (Nepali)</label>
                <input
                  value={offeringForm.titleNe}
                  onChange={(e) => setOfferingForm({ ...offeringForm, titleNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Base Price / Fee (NPR)</label>
                <input
                  type="number"
                  min={0}
                  value={offeringForm.baseFeeNpr}
                  onChange={(e) => setOfferingForm({ ...offeringForm, baseFeeNpr: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Summary (English) *</label>
                <input
                  required
                  value={offeringForm.summaryEn}
                  onChange={(e) => setOfferingForm({ ...offeringForm, summaryEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">eSewa Code / Label</label>
                <input
                  placeholder="e.g. NS-ESEWA-GOV"
                  value={offeringForm.esewaCode}
                  onChange={(e) =>
                    setOfferingForm({ ...offeringForm, esewaCode: e.target.value })
                  }
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Summary (Nepali)</label>
                <input
                  value={offeringForm.summaryNe}
                  onChange={(e) => setOfferingForm({ ...offeringForm, summaryNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Sort Order</label>
                <input
                  type="number"
                  value={offeringForm.sortOrder}
                  onChange={(e) => setOfferingForm({ ...offeringForm, sortOrder: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Card Photo URL / Upload
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      placeholder="/src/assets/images/... or upload"
                      value={offeringForm.imageUrl}
                      onChange={(e) => setOfferingForm({ ...offeringForm, imageUrl: e.target.value })}
                      className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                    <label className="px-3 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap">
                      {uploadingOfferingMedia === 'image' ? '...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => uploadOfferingMedia('image', e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Video URL / Upload (YouTube or MP4)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      placeholder="https://youtube.com/... or /uploads/..."
                      value={offeringForm.videoUrl}
                      onChange={(e) => setOfferingForm({ ...offeringForm, videoUrl: e.target.value })}
                      className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                    <label className="px-3 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap">
                      {uploadingOfferingMedia === 'video' ? '...' : 'Upload Video'}
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        className="sr-only"
                        onChange={(e) => uploadOfferingMedia('video', e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div className="sm:col-span-3 flex flex-wrap items-center gap-5 pt-1 text-xs font-semibold text-[#102A43]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offeringForm.isFeaturedOnHome}
                    onChange={(e) => setOfferingForm({ ...offeringForm, isFeaturedOnHome: e.target.checked })}
                    className="accent-[#159447]"
                  />
                  <span>Show on Home Page Showcase</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offeringForm.isActive}
                    onChange={(e) => setOfferingForm({ ...offeringForm, isActive: e.target.checked })}
                    className="accent-[#159447]"
                  />
                  <span>Active Publicly</span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingOffering}
              className="px-5 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold rounded-lg disabled:opacity-50"
            >
              {savingOffering
                ? 'Saving...'
                : editingOfferingId !== null
                ? 'Save Offering Changes'
                : 'Add Service Offering Card'}
            </button>
          </form>

          {/* Existing Offerings Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 bg-[#F5F8FC] border-b border-slate-200 font-display font-bold text-sm text-[#102A43]">
              Active Booking & eSewa Billing Offerings ({adminOfferings.length})
            </div>
            <div className="divide-y divide-slate-100">
              {adminOfferings.map((off) => {
                const divMeta = getDivisionMeta(off.division);
                const previewImg = getSafeUrl(off.imageUrl) || divMeta.defaultImage;
                return (
                  <div key={off.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                        <SafeImage src={previewImg} alt={off.titleEn} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                            style={{ backgroundColor: divMeta.accentHex }}
                          >
                            {divMeta.shortEn}
                          </span>
                          <span className="font-semibold text-sm text-[#102A43] truncate">{off.titleEn}</span>
                          {!off.isFeaturedOnHome && <span className="text-[11px] text-slate-400">· Hidden from Home</span>}
                          {!off.isActive && <span className="text-[11px] text-red-600">· Inactive</span>}
                        </div>
                        <div className="text-xs text-slate-500 font-mono-tabular">
                          {off.priceLabelEn || `NPR ${off.baseFeeNpr}`} · {off.slug} {off.videoUrl ? '· Video Attached' : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEditOffering(off)}
                        className="px-3 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      {confirmDeleteKey === `bo-${off.id}` ? (
                        <span className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => deleteOffering(off.id)}
                            className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="px-2 py-1.5 rounded border border-slate-200 text-xs"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(`bo-${off.id}`)}
                          className="px-3 py-1.5 rounded border border-red-200 text-xs font-semibold text-red-700"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sub-section B: All User Bookings & eSewa Gov Billing Control */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  All User Bookings, Charters & eSewa Gov Bills ({adminBookings.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Review, edit status/amount/eSewa reference/notes, or delete any user booking across all 5 booking portals.
                </p>
              </div>
              <select
                value={bookingDivisionFilter}
                onChange={(e) =>
                  setBookingDivisionFilter(e.target.value as 'all' | BookingDivision)
                }
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#102A43]"
              >
                <option value="all">All Divisions</option>
                {BOOKING_DIVISIONS.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.shortEn}
                  </option>
                ))}
              </select>
            </div>

            {editingBookingId !== null && (
              <form
                onSubmit={saveBookingOrderEdit}
                className="p-4 rounded-xl bg-[#F5F8FC] border-2 border-[#2385D1]/40 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="font-display font-bold text-sm text-[#102A43]">
                    Edit User Booking #{editingBookingId}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingBookingId(null)}
                    className="text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Service Title</label>
                    <input
                      value={bookingEditForm.serviceTitle}
                      onChange={(e) =>
                        setBookingEditForm({ ...bookingEditForm, serviceTitle: e.target.value })
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Amount (NPR)</label>
                    <input
                      type="number"
                      min={0}
                      value={bookingEditForm.amountNpr}
                      onChange={(e) =>
                        setBookingEditForm({ ...bookingEditForm, amountNpr: e.target.value })
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">eSewa / Gateway Ref</label>
                    <input
                      value={bookingEditForm.esewaRef}
                      onChange={(e) =>
                        setBookingEditForm({ ...bookingEditForm, esewaRef: e.target.value })
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Order Status</label>
                    <select
                      value={bookingEditForm.status}
                      onChange={(e) =>
                        setBookingEditForm({ ...bookingEditForm, status: e.target.value })
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                    >
                      <option value="submitted">Submitted</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Payment Status</label>
                    <select
                      value={bookingEditForm.paymentStatus}
                      onChange={(e) =>
                        setBookingEditForm({ ...bookingEditForm, paymentStatus: e.target.value })
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                    >
                      <option value="unpaid">Unpaid</option>
                      <option value="initiated">eSewa Initiated</option>
                      <option value="paid">Paid</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Operator Note to User</label>
                    <input
                      value={bookingEditForm.adminNotes}
                      onChange={(e) =>
                        setBookingEditForm({ ...bookingEditForm, adminNotes: e.target.value })
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#159447] text-white text-xs font-bold rounded-lg"
                >
                  Save Booking Update
                </button>
              </form>
            )}

            <div className="divide-y divide-slate-200">
              {adminBookings
                .filter((bk) => bookingDivisionFilter === 'all' || bk.division === bookingDivisionFilter)
                .map((bk) => {
                  const divMeta = getDivisionMeta(bk.division);
                  let payloadText = '';
                  try {
                    const parsed = JSON.parse(bk.formPayloadJson || '{}');
                    payloadText = Object.entries(parsed)
                      .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' · ');
                  } catch {
                    payloadText = '';
                  }
                  return (
                    <div key={bk.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                            style={{ backgroundColor: divMeta.accentHex }}
                          >
                            {divMeta.shortEn}
                          </span>
                          <span className="font-mono-tabular font-bold text-[#102A43]">{bk.referenceNo}</span>
                          <span className="text-slate-600">
                            {bk.applicantName} ({bk.applicantPhone} · {bk.applicantEmail})
                          </span>
                        </div>
                        <div className="font-semibold text-sm text-[#102A43]">
                          {bk.serviceTitle} —{' '}
                          <span className="font-mono-tabular text-[#159447]">NPR {bk.amountNpr.toLocaleString()}</span>
                        </div>
                        {payloadText && (
                          <div className="text-[11px] text-slate-500 break-words">{payloadText}</div>
                        )}
                        <div className="text-[11px] font-mono-tabular text-slate-600">
                          Status: <strong>{bk.status}</strong> · Payment: <strong>{bk.paymentProvider} ({bk.paymentStatus})</strong>{' '}
                          {bk.esewaRef ? `· ${bk.esewaRef}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditBookingOrder(bk)}
                          className="px-3 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                        >
                          Edit / Control
                        </button>
                        {confirmDeleteKey === `bk-${bk.id}` ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => deleteBookingOrder(bk.id)}
                              className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2 py-1.5 rounded border border-slate-200 text-xs"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`bk-${bk.id}`)}
                            className="px-3 py-1.5 rounded border border-red-200 text-xs font-semibold text-red-700"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              {adminBookings.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-500">
                  No user booking orders submitted yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6A-ACADEMY. EDUCATION ACADEMY CATEGORIES, COURSES, PDF/VIDEO & ENROLLMENTS */}
      {tab === 'academy' && (
        <AdminAcademyManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6A-SHOP. E-COMMERCE SHOP CATEGORIES, PRODUCTS & CUSTOMER ORDERS */}
      {tab === 'shop' && (
        <AdminShopManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6A-BIZ. BUSINESS NEAR ME CATEGORIES, STOREFRONTS, PRODUCTS & PRICES */}
      {tab === 'business_near_me' && (
        <AdminBusinessNearMeManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6A-WECARE. WECARE4LOVE HOSPITAL, PHARMACY, LAB, BLOOD, AMBULANCE, RECORDS & MARQUEE */}
      {tab === 'wecare' && (
        <AdminWecareManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6A-HERO-GALLERY. HOME PAGE HERO CAROUSEL PHOTOS FULL CRUD */}
      {tab === 'hero_gallery' && (
        <AdminHeroGalleryManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6B. COMMUNITY, POST TOPICS & MENTOR POST MODERATION */}
      {tab === 'community' && (
        <div className="space-y-6">
          {/* Our Partner Profile & Progress Manager */}
          <AdminPartnerManager />

          {/* Post Topics CRUD Manager */}
          <form onSubmit={saveTopic} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {editingTopicId !== null
                    ? `Edit Post Topic #${editingTopicId}`
                    : `Post Topics Manager (${adminTopics.length})`}
                </h2>
                <p className="text-xs text-slate-500">
                  Add, rename, reorder, deactivate, or delete topics shown in the Community Post Composer and Feed Filter. Renaming updates existing posts automatically.
                </p>
              </div>
              {editingTopicId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTopicId(null);
                    setTopicForm(EMPTY_TOPIC_FORM);
                  }}
                  className="text-xs font-semibold text-slate-600"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                required
                placeholder="Topic Name (English) *"
                value={topicForm.nameEn}
                onChange={(e) => setTopicForm({ ...topicForm, nameEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Topic Name (Nepali)"
                value={topicForm.nameNe}
                onChange={(e) => setTopicForm({ ...topicForm, nameNe: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Slug (auto if blank)"
                value={topicForm.slug}
                onChange={(e) => setTopicForm({ ...topicForm, slug: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Order"
                  value={topicForm.sortOrder}
                  onChange={(e) => setTopicForm({ ...topicForm, sortOrder: e.target.value })}
                  className="w-20 bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-2 text-sm font-mono-tabular"
                />
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A43] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={topicForm.isActive}
                    onChange={(e) => setTopicForm({ ...topicForm, isActive: e.target.checked })}
                    className="accent-[#159447]"
                  />
                  <span>Active</span>
                </label>
                <button
                  type="submit"
                  className="ml-auto px-4 py-2 bg-[#159447] text-white text-xs font-bold rounded-lg whitespace-nowrap"
                >
                  {editingTopicId !== null ? 'Save Topic' : 'Add Topic'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              {adminTopics.map((tp) => (
                <div
                  key={tp.id}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${
                    tp.isActive
                      ? 'bg-[#F5F8FC] border-slate-200 text-[#102A43]'
                      : 'bg-slate-100 border-slate-200 text-slate-400'
                  }`}
                >
                  <span className="font-semibold">{tp.nameEn}</span>
                  <button
                    type="button"
                    onClick={() => startEditTopic(tp)}
                    className="text-[#2385D1] hover:underline font-semibold"
                  >
                    Edit
                  </button>
                  {confirmDeleteKey === `tp-${tp.id}` ? (
                    <>
                      <button
                        type="button"
                        onClick={() => deleteTopic(tp.id)}
                        className="text-red-600 font-bold"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="text-slate-500"
                      >
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(`tp-${tp.id}`)}
                      className="text-red-600 hover:underline font-semibold"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#102A43]">
                Our Partner Posts & Q&A Comments Moderation ({communityPosts.length})
              </h2>
              <p className="text-xs text-slate-500">
                Pin featured partner posts, hide inappropriate items, edit content/media, or delete posts and Q&A comments.
              </p>
            </div>
            <Link
              to="/partners"
              className="px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
            >
              Open Live Our Partner Feed →
            </Link>
          </div>

          {editingCommunityId !== null && (
            <form
              onSubmit={saveEditCommunityPost}
              className="bg-white border-2 border-[#2385D1]/40 rounded-xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#102A43]">
                  Edit Community Post #{editingCommunityId}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCommunityId(null)}
                  className="text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Title"
                  value={editCommunityForm.title}
                  onChange={(e) => setEditCommunityForm({ ...editCommunityForm, title: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={editCommunityForm.topic}
                  onChange={(e) => setEditCommunityForm({ ...editCommunityForm, topic: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  {Array.from(
                    new Set([
                      editCommunityForm.topic,
                      ...adminTopics.map((tp) => tp.nameEn),
                    ].filter(Boolean))
                  ).map((tpName) => (
                    <option key={tpName} value={tpName}>
                      {tpName}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Image URL"
                  value={editCommunityForm.imageUrl}
                  onChange={(e) => setEditCommunityForm({ ...editCommunityForm, imageUrl: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
                <input
                  placeholder="Video / YouTube URL"
                  value={editCommunityForm.videoUrl}
                  onChange={(e) => setEditCommunityForm({ ...editCommunityForm, videoUrl: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <textarea
                rows={3}
                required
                value={editCommunityForm.content}
                onChange={(e) => setEditCommunityForm({ ...editCommunityForm, content: e.target.value })}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
              >
                Save Post Changes
              </button>
            </form>
          )}

          <div className="space-y-4">
            {communityPosts.map((cp) => (
              <div
                key={cp.id}
                className={`bg-white border rounded-xl p-5 space-y-3 ${
                  cp.isHidden ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#102A43] flex flex-wrap items-center gap-2">
                      <span>{cp.authorName}</span>
                      {cp.authorEmail && <span className="text-slate-500 font-normal">({cp.authorEmail})</span>}
                      <span>· {cp.postType}</span>
                      <span>· {cp.topic}</span>
                      {cp.isPinned && <span className="text-[#2385D1]">· Pinned</span>}
                      {cp.isHidden && <span className="text-amber-700">· Hidden</span>}
                    </div>
                    {cp.title && (
                      <div className="font-display font-bold text-base text-[#102A43] mt-1">{cp.title}</div>
                    )}
                    <p className="text-sm text-slate-700 mt-1 whitespace-pre-line">{cp.content}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePinCommunityPost(cp.id, cp.isPinned)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                    >
                      <Pin className="w-3.5 h-3.5 text-[#2385D1]" aria-hidden="true" />
                      <span>{cp.isPinned ? 'Unpin' : 'Pin'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleHideCommunityPost(cp.id, cp.isHidden)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50"
                    >
                      {cp.isHidden ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                          <span>Unhide</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                          <span>Hide</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCommunityId(cp.id);
                        setEditCommunityForm({
                          title: cp.title,
                          content: cp.content,
                          topic: cp.topic,
                          imageUrl: cp.imageUrl,
                          videoUrl: cp.videoUrl,
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43]"
                    >
                      Edit
                    </button>
                    {confirmDeleteKey === `cp-${cp.id}` ? (
                      <span className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => deleteCommunityPost(cp.id)}
                          className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1.5 rounded border border-slate-200 text-xs"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`cp-${cp.id}`)}
                        className="px-2.5 py-1.5 rounded border border-red-200 text-xs font-semibold text-red-700"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                {(cp.imageUrl || cp.videoUrl) && (
                  <RichMediaViewer
                    imageUrl={cp.imageUrl}
                    videoUrl={cp.videoUrl}
                    alt={cp.title || cp.authorName}
                    compact
                  />
                )}

                {cp.comments.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-semibold text-slate-600">
                      Partner & Community Replies ({cp.comments.length})
                    </div>
                    {cp.comments.map((cm) => (
                      <div
                        key={cm.id}
                        className="p-2.5 rounded-lg bg-[#F5F8FC] border border-slate-200 flex items-start justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#102A43]">{cm.authorName}</span>
                          {cm.isMentorReply && <span className="text-[#159447]"> · Partner Reply</span>}
                          <p className="text-slate-700 mt-0.5">{cm.content}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCommunityComment(cm.id)}
                          className="text-red-700 font-semibold hover:underline shrink-0"
                        >
                          Delete Reply
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. JOB VACANCY & CANDIDATE APPLICATIONS */}
      {tab === 'vacancies' && (
        <div className="space-y-6">
          {/* Publish / Edit Rich Job Vacancy Form */}
          <form onSubmit={saveVacancy} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {editingVacId !== null ? 'Edit Job Vacancy' : 'Publish Verified Job Vacancy (Photo, Video & Text)'}
                </h2>
                <p className="text-xs text-slate-500">
                  Full control over admin and community/employer-submitted job posts, media attachments, and Home page visibility.
                </p>
              </div>
              {editingVacId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingVacId(null);
                    setVacForm(EMPTY_VAC_FORM);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                disabled={editingVacId !== null}
                placeholder="Slug (auto if blank)"
                value={vacForm.slug}
                onChange={(e) => setVacForm({ ...vacForm, slug: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:opacity-60"
              />
              <input
                required
                placeholder="Position Title (EN) *"
                value={vacForm.titleEn}
                onChange={(e) => setVacForm({ ...vacForm, titleEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Position Title (NE)"
                value={vacForm.titleNe}
                onChange={(e) => setVacForm({ ...vacForm, titleNe: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Organization / Company *"
                value={vacForm.organizationEn}
                onChange={(e) => setVacForm({ ...vacForm, organizationEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Category (e.g. IT & Software, Banking Jobs)"
                value={vacForm.category}
                onChange={(e) => setVacForm({ ...vacForm, category: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={vacForm.employmentType}
                onChange={(e) => setVacForm({ ...vacForm, employmentType: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
                <option value="Remote / Hybrid">Remote / Hybrid</option>
              </select>
              <input
                placeholder="Experience Level"
                value={vacForm.experienceLevel}
                onChange={(e) => setVacForm({ ...vacForm, experienceLevel: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                placeholder="Openings"
                value={vacForm.openingsCount}
                onChange={(e) => setVacForm({ ...vacForm, openingsCount: Number(e.target.value) || 1 })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Location (EN)"
                value={vacForm.locationEn}
                onChange={(e) => setVacForm({ ...vacForm, locationEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Qualification Required"
                value={vacForm.qualificationEn}
                onChange={(e) => setVacForm({ ...vacForm, qualificationEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Salary / Pay Scale"
                value={vacForm.salary}
                onChange={(e) => setVacForm({ ...vacForm, salary: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Deadline (YYYY-MM-DD) *"
                value={vacForm.deadline}
                onChange={(e) => setVacForm({ ...vacForm, deadline: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Contact Email"
                value={vacForm.contactEmail}
                onChange={(e) => setVacForm({ ...vacForm, contactEmail: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Contact Phone"
                value={vacForm.contactPhone}
                onChange={(e) => setVacForm({ ...vacForm, contactPhone: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                placeholder="Official Notice URL"
                value={vacForm.officialNoticeUrl}
                onChange={(e) => setVacForm({ ...vacForm, officialNoticeUrl: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={vacForm.verificationStatus}
                onChange={(e) => setVacForm({ ...vacForm, verificationStatus: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="verified">Verified</option>
                <option value="community_posted">Community / Employer Posted</option>
                <option value="pending_verification">Pending Verification</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <textarea
                rows={3}
                placeholder="Full Job Description (EN)"
                value={vacForm.descriptionEn}
                onChange={(e) => setVacForm({ ...vacForm, descriptionEn: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                placeholder="Full Job Description (NE)"
                value={vacForm.descriptionNe}
                onChange={(e) => setVacForm({ ...vacForm, descriptionNe: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#F5F8FC] border border-slate-200 rounded-xl p-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#102A43]">
                  <span className="inline-flex items-center gap-1.5"><ImageIcon className="w-4 h-4 text-[#159447]" /> Job Banner Photo</span>
                  <label className="px-2.5 py-1 rounded bg-[#159447] text-white text-[11px] cursor-pointer">
                    {uploadingVacMedia === 'image' ? 'Uploading...' : 'Upload Image'}
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => e.target.files?.[0] && uploadVacMediaFile(e.target.files[0], 'image')} />
                  </label>
                </div>
                <input
                  placeholder="Image URL"
                  value={vacForm.imageUrl}
                  onChange={(e) => setVacForm({ ...vacForm, imageUrl: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#102A43]">
                  <span className="inline-flex items-center gap-1.5"><Video className="w-4 h-4 text-[#2385D1]" /> Intro Video / YouTube URL</span>
                  <label className="px-2.5 py-1 rounded bg-[#2385D1] text-white text-[11px] cursor-pointer">
                    {uploadingVacMedia === 'video' ? 'Uploading...' : 'Upload Video'}
                    <input type="file" accept=".mp4,.webm" className="hidden" onChange={(e) => e.target.files?.[0] && uploadVacMediaFile(e.target.files[0], 'video')} />
                  </label>
                </div>
                <input
                  placeholder="Video / YouTube URL"
                  value={vacForm.videoUrl}
                  onChange={(e) => setVacForm({ ...vacForm, videoUrl: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[#102A43]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vacForm.isActive}
                    onChange={(e) => setVacForm({ ...vacForm, isActive: e.target.checked })}
                  />
                  <span>Active / Visible Live</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vacForm.isFeaturedOnHome}
                    onChange={(e) => setVacForm({ ...vacForm, isFeaturedOnHome: e.target.checked })}
                  />
                  <span>Feature on Home Page</span>
                </label>
              </div>

              <button type="submit" className="px-5 py-2.5 bg-[#159447] hover:bg-[#117a3a] text-white text-sm font-semibold rounded-lg">
                {editingVacId !== null ? 'Update Job Vacancy' : 'Publish Job Vacancy'}
              </button>
            </div>
          </form>

          {/* All Job Vacancies (Admin + User Posted) */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#102A43]">
                All Published & User-Submitted Job Vacancies ({(overview?.vacancies || vacancies).length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {(overview?.vacancies || vacancies).map((vac) => (
                <div key={vac.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {getSafeUrl(vac.imageUrl) && (
                      <img
                        src={getSafeUrl(vac.imageUrl)}
                        alt={vac.titleEn}
                        className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#102A43]">{vac.titleEn}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-700">
                          {vac.category}
                        </span>
                        {vac.videoUrl && (
                          <span className="px-2 py-0.5 rounded bg-red-50 text-[11px] font-semibold text-red-700">
                            Video
                          </span>
                        )}
                        {!vac.isActive && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-[11px] font-semibold text-amber-800">
                            Paused
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {vac.organizationEn} · Deadline: {vac.deadline} · By: {vac.postedByName || 'Admin'} ({vac.postedByRole || 'admin'}) · {vac.verificationStatus}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleVacancyFlag(vac, 'isFeaturedOnHome')}
                      className={`px-2.5 py-1 rounded border text-xs font-semibold ${
                        vac.isFeaturedOnHome ? 'bg-[#159447] border-[#159447] text-white' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {vac.isFeaturedOnHome ? 'Featured' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleVacancyFlag(vac, 'isActive')}
                      className={`px-2.5 py-1 rounded border text-xs font-semibold ${
                        vac.isActive ? 'border-slate-200 text-[#102A43]' : 'bg-amber-100 border-amber-300 text-amber-900'
                      }`}
                    >
                      {vac.isActive ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditVacancy(vac)}
                      className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-[#2385D1]"
                    >
                      Edit
                    </button>
                    {confirmDeleteKey === `vac-${vac.id}` ? (
                      <span className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => deleteVacancy(vac.id)} className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold">
                          Confirm
                        </button>
                        <button type="button" onClick={() => setConfirmDeleteKey(null)} className="px-2 py-1 rounded border border-slate-200 text-xs">
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`vac-${vac.id}`)}
                        className="px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* All Job Applications Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#102A43]">
                Candidate Job Applications ({(overview?.jobApplications || []).length})
              </h3>
            </div>
            {(overview?.jobApplications || []).length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No job applications received yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                      <th className="py-3 px-4">App Ref</th>
                      <th className="py-3 px-4">Candidate</th>
                      <th className="py-3 px-4">Job & Company</th>
                      <th className="py-3 px-4">CV / Portfolio</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(overview?.jobApplications || []).map((app) => (
                      <tr key={app.id}>
                        <td className="py-3 px-4 font-mono-tabular text-xs font-bold text-[#1D4ED8]">{app.applicationNo}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#102A43]">{app.applicantName}</div>
                          <div className="text-xs text-slate-500">
                            {app.applicantPhone} · {app.applicantEmail}
                          </div>
                          {app.highestQualification && (
                            <div className="text-[11px] text-slate-600">{app.highestQualification} · {app.experienceSummary}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#102A43]">{app.jobTitle}</div>
                          <div className="text-xs text-slate-500">{app.organizationName}</div>
                        </td>
                        <td className="py-3 px-4 text-xs space-y-1">
                          {app.resumeStorageKey ? (
                            <button
                              type="button"
                              onClick={() => downloadApplicantResume(app.id, app.resumeFileName)}
                              className="inline-flex items-center gap-1 text-[#159447] font-semibold hover:underline"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download CV</span>
                            </button>
                          ) : (
                            <span className="text-slate-400">No CV attached</span>
                          )}
                          {getSafeUrl(app.portfolioUrl) && (
                            <div>
                              <a
                                href={getSafeUrl(app.portfolioUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#2385D1] hover:underline"
                              >
                                Portfolio →
                              </a>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={app.status}
                            onChange={(e) => updateJobApplicationStatus(app.id, e.target.value, app.adminNotes)}
                            className="bg-[#F5F8FC] border border-slate-200 rounded px-2 py-1 text-xs font-semibold"
                          >
                            <option value="submitted">Submitted</option>
                            <option value="under_review">Under Review</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interview_scheduled">Interview Scheduled</option>
                            <option value="hired">Hired</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          {confirmDeleteKey === `jobapp-${app.id}` ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => deleteJobApplication(app.id)}
                                className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="px-2 py-1 rounded border border-slate-200 text-xs"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(`jobapp-${app.id}`)}
                              className="px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. REQUESTS */}
      {tab === 'requests' && overview && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                <th className="py-3 px-4">Ref</th>
                <th className="py-3 px-4">Applicant & Service</th>
                <th className="py-3 px-4">Fee (NPR)</th>
                <th className="py-3 px-4">Current Status</th>
                <th className="py-3 px-4">PSC / Form Data</th>
                <th className="py-3 px-4">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.requests.map((r) => (
                <React.Fragment key={r.id}>
                  <tr>
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold">{r.referenceNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#102A43]">{r.serviceTitle}</div>
                      <div className="text-xs text-slate-500">
                        {r.applicantName} · {r.applicantPhone} · {r.applicantEmail}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs">NPR {r.assistanceFeeNpr}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#159447]">
                      {formatNepaliStatus(r.status, lang)}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRequestId(expandedRequestId === r.id ? null : r.id)
                        }
                        className="px-2.5 py-1 rounded border border-[#2385D1]/40 text-xs font-semibold text-[#2385D1] hover:bg-[#2385D1]/10 whitespace-nowrap"
                      >
                        {expandedRequestId === r.id ? 'Hide Dossier' : 'View Full Details'}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={r.status}
                        onChange={(e) => updateRequestStatus(r.id, e.target.value, r.adminNotes)}
                        className="bg-[#F5F8FC] border border-slate-200 rounded px-2 py-1 text-xs"
                      >
                        <option value="submitted">Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="more_info_required">More Info Required</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                  {expandedRequestId === r.id && (
                    <tr>
                      <td colSpan={6} className="p-4 bg-slate-50 border-t border-slate-200">
                        <PscDetailsViewer
                          rawJson={r.applicantDetailsJson || '{}'}
                          provinces={provinces}
                          districts={districts}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 9. REPORTS */}
      {tab === 'reports' && overview && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                <th className="py-3 px-4">Ref</th>
                <th className="py-3 px-4">Category & Issue</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.reports.map((rep) => (
                <tr key={rep.id}>
                  <td className="py-3 px-4 font-mono-tabular text-xs font-semibold">{rep.referenceNo}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#102A43]">{rep.category}</div>
                    <div className="text-xs text-slate-600 line-clamp-2">{rep.description}</div>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">{formatNepaliStatus(rep.status, lang)}</td>
                  <td className="py-3 px-4">
                    <select
                      value={rep.status}
                      onChange={(e) => updateReportStatus(rep.id, e.target.value, rep.adminResponse)}
                      className="bg-[#F5F8FC] border border-slate-200 rounded px-2 py-1 text-xs"
                    >
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="categorized">Categorized</option>
                      <option value="responded">Responded</option>
                      <option value="closed">Closed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 10. USERS & PERMISSIONS */}
      {tab === 'users' && (
        <div className="space-y-6">
          <form onSubmit={inviteStaff} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              Grant Admin Panel Permission by Email
            </h2>
            <p className="text-xs text-slate-600">
              Enter any Google email address below and pick their role. When they sign in at /login, they immediately get full access to the tabs permitted for their role.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                required
                type="email"
                placeholder="staff@gmail.com"
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                placeholder="Full Name (optional)"
                value={inviteForm.fullName}
                onChange={(e) => setInviteForm({ ...inviteForm, fullName: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={inviteForm.role}
                onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as UserRole })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="admin">Administrator</option>
                <option value="content_editor">Content Editor</option>
                <option value="service_operator">Service Operator</option>
                {profile?.role === 'super_admin' && (
                  <option value="super_admin">Super Administrator</option>
                )}
              </select>
            </div>
            <button type="submit" className="px-5 py-2 bg-[#159447] text-white text-sm font-semibold rounded-lg">
              Grant Access
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  Role Permission Matrix (Control What Each Role Can Open & Edit)
                </h2>
                <p className="text-xs text-slate-500">
                  Super Administrator always has full access to everything. Customize permissions for Admin, Content Editor, and Service Operator below.
                </p>
              </div>
              <button
                type="button"
                onClick={savePermissionsMatrix}
                className="px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
              >
                Save Permissions
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F8FC] border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Edit Site, Phone & Colors</th>
                    <th className="py-2.5 px-3">Edit Services, Prices & Steps</th>
                    <th className="py-2.5 px-3">Add / Edit Assistance Types</th>
                    <th className="py-2.5 px-3">Manage Offices</th>
                    <th className="py-2.5 px-3">News / Vacancies / NGOs</th>
                    <th className="py-2.5 px-3">Moderate Community Posts</th>
                    <th className="py-2.5 px-3">Requests / Reports / Tickets</th>
                    <th className="py-2.5 px-3">Manage Users (Email & Password)</th>
                    <th className="py-2.5 px-3">Manage & Download Database</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(['admin', 'content_editor', 'service_operator'] as const).map((r) => (
                    <tr key={r}>
                      <td className="py-2.5 px-3 font-semibold capitalize text-[#102A43]">
                        {r.replace('_', ' ')}
                      </td>
                      {(
                        [
                          'editSiteSettings',
                          'manageServices',
                          'manageAssistanceTypes',
                          'manageOffices',
                          'manageContent',
                          'manageCommunity',
                          'manageRequests',
                          'manageUsers',
                          'manageDatabase',
                        ] as PermissionKey[]
                      ).map((perm) => (
                        <td key={perm} className="py-2.5 px-3">
                          <input
                            type="checkbox"
                            checked={Boolean(permissionsState[r]?.[perm])}
                            onChange={(e) =>
                              setPermissionsState((prev) => ({
                                ...prev,
                                [r]: { ...prev[r], [perm]: e.target.checked },
                              }))
                            }
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {editingUserId !== null && (
            <form
              onSubmit={saveUserCredentials}
              className="bg-white border-2 border-[#102A43]/25 rounded-xl p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#102A43]">
                    Edit User Details, Email & Login Password
                  </h2>
                  <p className="text-xs text-slate-500">
                    Leave Password blank to keep their existing password, or enter a new 8+ character password to set/reset Email & Password sign-in.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUserId(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Close user editor"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={userEditForm.fullName}
                    onChange={(e) => setUserEditForm({ ...userEditForm, fullName: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Login Email *</label>
                  <input
                    type="email"
                    required
                    value={userEditForm.email}
                    onChange={(e) => setUserEditForm({ ...userEditForm, email: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={userEditForm.phone}
                    onChange={(e) => setUserEditForm({ ...userEditForm, phone: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Gender</label>
                  <select
                    value={userEditForm.gender}
                    onChange={(e) => setUserEditForm({ ...userEditForm, gender: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="">Not Set</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Full Address</label>
                  <input
                    type="text"
                    value={userEditForm.address}
                    onChange={(e) => setUserEditForm({ ...userEditForm, address: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Set / Reset Password (Optional, min 8 chars)
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    placeholder="Leave blank to keep existing"
                    value={userEditForm.newPassword}
                    onChange={(e) => setUserEditForm({ ...userEditForm, newPassword: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Role & Status</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={userEditForm.role}
                      onChange={(e) => setUserEditForm({ ...userEditForm, role: e.target.value as UserRole })}
                      className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                    >
                      <option value="customer">Customer</option>
                      <option value="service_operator">Service Operator</option>
                      <option value="content_editor">Content Editor</option>
                      <option value="admin">Administrator</option>
                      {profile?.role === 'super_admin' && (
                        <option value="super_admin">Super Administrator</option>
                      )}
                    </select>
                    <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#102A43]">
                      <input
                        type="checkbox"
                        checked={userEditForm.isActive}
                        onChange={(e) => setUserEditForm({ ...userEditForm, isActive: e.target.checked })}
                      />
                      <span>Active</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <OccupationAndDobFields
                  dateOfBirth={userEditForm.dateOfBirth}
                  onDateOfBirthChange={(val) => setUserEditForm({ ...userEditForm, dateOfBirth: val })}
                  occupationType={userEditForm.occupationType}
                  onOccupationTypeChange={(val) =>
                    setUserEditForm({ ...userEditForm, occupationType: val })
                  }
                  details={userEditOccDetails}
                  onDetailsChange={setUserEditOccDetails}
                  showExtraPersonal={true}
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUserId(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save User Details, Email & Password</span>
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 px-4">User & Contact</th>
                  <th className="py-3 px-4">Email & Auth</th>
                  <th className="py-3 px-4">Gender / DOB / Occupation</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Edit Email / Password</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const lockedSuperAdmin = u.role === 'super_admin' && profile?.role !== 'super_admin';
                  return (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#102A43]">{u.fullName || 'User'}</div>
                        <div className="text-xs text-slate-500 font-mono-tabular">
                          {u.phone || 'No mobile'} · {u.isActive ? 'Active' : 'Disabled'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-medium text-[#102A43]">{u.email}</div>
                        <div className="text-[11px] text-slate-500">
                          {u.hasPassword ? 'Password Login Enabled' : 'Google / Pending'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>
                          {u.gender || '—'}
                          {u.dateOfBirth ? ` · DOB ${u.dateOfBirth}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                          {u.occupationType ? `[${u.occupationType}] ` : ''}
                          {u.address || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          disabled={lockedSuperAdmin}
                          onChange={(e) => updateRole(u.id, e.target.value as UserRole)}
                          className="bg-[#F5F8FC] border border-slate-200 rounded px-2 py-1 text-xs disabled:opacity-50"
                        >
                          <option value="customer">Customer</option>
                          <option value="service_operator">Service Operator</option>
                          <option value="content_editor">Content Editor</option>
                          <option value="admin">Administrator</option>
                          {profile?.role === 'super_admin' && (
                            <option value="super_admin">Super Administrator</option>
                          )}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {lockedSuperAdmin ? (
                          <span className="text-[11px] text-slate-400">Super Admin Only</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditUserCredentials(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 hover:border-[#102A43] text-xs font-semibold text-[#102A43]"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>Edit Email / Password</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 11. DATABASE & DATA EXPORT CONSOLE */}
      {tab === 'database' && hasPerm('manageDatabase') && (
        <AdminDatabaseManager
          onSuccess={flashSuccess}
          onError={flashError}
          onDatabaseMutated={() => {
            refreshData();
            loadAdmin();
          }}
        />
      )}

      {/* 12. AUDIT & TICKETS */}
      {tab === 'settings' && overview && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display font-bold text-lg text-[#102A43] mb-3">Support & Correction Tickets</h2>
            <div className="divide-y divide-slate-100 text-sm">
              {overview.tickets.map((tk) => (
                <div key={tk.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#102A43]">{tk.subject}</div>
                    <div className="text-xs text-slate-500">{tk.name} ({tk.email}) · {tk.ticketType} · {tk.status}</div>
                  </div>
                  <select
                    value={tk.status}
                    onChange={(e) => updateTicketStatus(tk.id, e.target.value)}
                    className="bg-[#F5F8FC] border border-slate-200 rounded px-2 py-1 text-xs"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display font-bold text-lg text-[#102A43] mb-3">Security & Audit Logs</h2>
            <div className="divide-y divide-slate-100 text-xs font-mono-tabular">
              {overview.auditLogs.map((log) => (
                <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <span>{log.action} · {log.entityType} ({log.entityId})</span>
                  <span className="text-slate-500">{log.actorEmail} · {new Date(log.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
