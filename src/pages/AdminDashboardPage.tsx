import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Flag,
  Globe,
  Image as ImageIcon,
  Megaphone,
  MessageSquare,
  Palette,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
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
  type CommunityTopicItem,
  type InstitutionItem,
  type NewsItem,
  type OfficeItem,
  type ServiceItem,
  type SiteSettings,
} from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { Logo } from '../components/Logo';
import { NepalFlag } from '../components/NepalFlag';
import { OccupationAndDobFields } from '../components/OccupationAndDobFields';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { AdminShopManager } from '../components/AdminShopManager';
import { AdminMarqueeManager } from '../components/AdminMarqueeManager';
import { AdminHeroGalleryManager } from '../components/AdminHeroGalleryManager';
import { AdminBusinessNearMeManager } from '../components/AdminBusinessNearMeManager';
import { AdminLocalServicesManager } from '../components/AdminLocalServicesManager';
import { AdminPartnerManager } from '../components/AdminPartnerManager';
import { AdminBatchGroupsManager } from '../components/AdminBatchGroupsManager';
import { AdminMessagesManager } from '../components/AdminMessagesManager';
import { AdminSocialLinksManager } from '../components/AdminSocialLinksManager';
import { AdminDatabaseManager } from '../components/AdminDatabaseManager';
import { getSafeUrl } from '../lib/media';
import {
  backupProfilesToFirestore,
  fetchAllFirestoreUserRecords,
} from '../lib/firestoreUsers';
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
  | 'shop'
  | 'business_near_me'
  | 'offices'
  | 'institutions'
  | 'news'
  | 'community'
  | 'batches'
  | 'messages'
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
    manageCommunity: true,
    manageDatabase: false,
  },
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
    services,
    offices,
    institutions,
    news,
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
  } | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSummary, setUserSummary] = useState<{
    totalUsers: number;
    activeUsers: number;
    customers: number;
    partners: number;
    staffAndAdmins: number;
    passwordAccounts: number;
  } | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'customer' | 'partner' | 'staff'>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [inspectingUser, setInspectingUser] = useState<UserProfile | null>(null);
  const [syncingCloudUsers, setSyncingCloudUsers] = useState(false);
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
    provinceId: '',
    address: '',
    dateOfBirth: '',
    dobBs: '',
    occupationType: '' as OccupationType,
    accountDetailsCompleted: false,
    newPassword: '',
    role: 'customer' as UserRole,
    isActive: true,
    isMentor: false,
    isPartnerFeatured: false,
    officeName: '',
    officeAddress: '',
    partnerPosition: '',
    headline: '',
    expertise: '',
    bio: '',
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

  // Offices, Institutions, News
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
    isHighlight: false,
  };

  const [editingNewsId, setEditingNewsId] = useState<number | null>(null);
  const [newsForm, setNewsForm] = useState(EMPTY_NEWS_FORM);
  const [uploadingNewsMedia, setUploadingNewsMedia] = useState<'image' | 'video' | null>(null);

  // Facebook @SarlahiMalangwa AI Assistant Bot state
  const [fbBotPageUrl, setFbBotPageUrl] = useState(
    siteSettings.facebookBotPageUrl || 'https://www.facebook.com/SarlahiMalangwa'
  );
  const [fbBotPostText, setFbBotPostText] = useState('');
  const [fbBotImageUrl, setFbBotImageUrl] = useState('');
  const [fbBotLoading, setFbBotLoading] = useState(false);
  const [fbBotSavingFlag, setFbBotSavingFlag] = useState(false);
  const [fbBotManualNeeded, setFbBotManualNeeded] = useState(false);
  const [fbBotDraft, setFbBotDraft] = useState<{
    slug: string;
    category: string;
    sourceName: string;
    sourceUrl: string;
    imageUrl: string;
    videoUrl: string;
    titleEn: string;
    titleNe: string;
    summaryEn: string;
    summaryNe: string;
    bodyEn: string;
    bodyNe: string;
    marqueeTextEn: string;
    marqueeTextNe: string;
    publishedDate: string;
    nepaliDate: string;
    verificationStatus: string;
    isHighlight: boolean;
  } | null>(null);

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

  interface AdminReportedPost {
    id: number;
    postId: number;
    reporterUid: string;
    reporterName: string;
    reporterEmail?: string;
    reason: string;
    details: string;
    status: string;
    adminNote?: string;
    createdAt: string;
    postTitle?: string;
    postContent?: string;
    postTopic?: string;
    postHidden?: boolean;
    postAuthorName?: string;
  }

  const [communityPosts, setCommunityPosts] = useState<AdminCommunityPost[]>([]);
  const [reportedPosts, setReportedPosts] = useState<AdminReportedPost[]>([]);
  const [reportFilter, setReportFilter] = useState<'pending' | 'all'>('pending');
  const [moderatingReportId, setModeratingReportId] = useState<number | null>(null);
  const [editingCommunityId, setEditingCommunityId] = useState<number | null>(null);
  const [editCommunityForm, setEditCommunityForm] = useState({
    title: '',
    content: '',
    topic: 'General',
    imageUrl: '',
    videoUrl: '',
  });
  const [newAdminPostForm, setNewAdminPostForm] = useState({
    publishAs: 'official' as 'official' | 'self',
    postType: 'update',
    topic: 'General',
    batchGroupId: '',
    title: '',
    content: '',
    imageUrl: '',
    videoUrl: '',
    isPinned: false,
  });
  const [adminBatchGroups, setAdminBatchGroups] = useState<
    { id: number; name: string; category?: string; isActive?: boolean }[]
  >([]);
  const [publishingAdminPost, setPublishingAdminPost] = useState(false);
  const [uploadingAdminPostMedia, setUploadingAdminPostMedia] = useState<'image' | 'video' | null>(null);

  // Post Topics Manager state
  const [adminTopics, setAdminTopics] = useState<CommunityTopicItem[]>([]);
  const [editingTopicId, setEditingTopicId] = useState<number | null>(null);
  const [topicForm, setTopicForm] = useState(EMPTY_TOPIC_FORM);

  const [uploadingServiceImg, setUploadingServiceImg] = useState(false);

  useEffect(() => {
    setTab(section);
  }, [section]);

  useEffect(() => {
    setSiteForm(siteSettings);
    setFbBotPageUrl(siteSettings.facebookBotPageUrl || 'https://www.facebook.com/SarlahiMalangwa');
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
      setUserSummary(uData.summary || null);
    }
    const cmRes = await authFetch('/api/admin/community/posts');
    if (cmRes.ok) {
      const cmData = await cmRes.json();
      setCommunityPosts(cmData.posts || []);
    }
    const rpRes = await authFetch('/api/admin/community/reports');
    if (rpRes.ok) {
      const rpData = await rpRes.json();
      setReportedPosts(rpData.reports || []);
    }
    const tpRes = await authFetch('/api/admin/community/topics');
    if (tpRes.ok) {
      const tpData = await tpRes.json();
      setAdminTopics(tpData.topics || []);
    }
    const bgRes = await authFetch('/api/admin/batch-groups');
    if (bgRes.ok) {
      const bgData = await bgRes.json();
      setAdminBatchGroups(Array.isArray(bgData.groups) ? bgData.groups : []);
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
    const parsedOcc = parseOccupationDetails(u.occupationDetailsJson);
    const resolvedDobBs = u.dobBs || parsedOcc.dobBs || '';
    setEditingUserId(u.id);
    setUserEditForm({
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      gender: u.gender || '',
      provinceId: u.provinceId ? String(u.provinceId) : '',
      address: u.address || '',
      dateOfBirth: u.dateOfBirth || '',
      dobBs: resolvedDobBs,
      occupationType: sanitizeOccupationType(u.occupationType),
      accountDetailsCompleted: Boolean(u.accountDetailsCompleted),
      newPassword: '',
      role: u.role,
      isActive: u.isActive,
      isMentor: Boolean(u.isMentor),
      isPartnerFeatured: Boolean(u.isPartnerFeatured),
      officeName: u.officeName || '',
      officeAddress: u.officeAddress || '',
      partnerPosition: u.partnerPosition || '',
      headline: u.headline || '',
      expertise: u.expertise || '',
      bio: u.bio || '',
    });
    setUserEditOccDetails({ ...parsedOcc, dobBs: resolvedDobBs });
  };

  const saveUserCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUserId === null) return;
    const syncedDobBs = (userEditOccDetails.dobBs || userEditForm.dobBs || '').trim();
    const res = await authFetch(`/api/admin/users/${editingUserId}/credentials`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...userEditForm,
        provinceId: userEditForm.provinceId ? Number(userEditForm.provinceId) : null,
        dobBs: syncedDobBs,
        accountDetailsCompleted: userEditForm.accountDetailsCompleted,
        occupationDetailsJson: JSON.stringify({
          ...userEditOccDetails,
          dobBs: syncedDobBs,
        }),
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

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const isPartner = Boolean(
        u.isMentor || u.uid.startsWith('mentor:') || u.uid.startsWith('partner:')
      );
      const isAdminStaff = ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(
        u.role
      );
      if (userRoleFilter === 'customer' && (isAdminStaff || isPartner)) return false;
      if (userRoleFilter === 'partner' && !isPartner) return false;
      if (userRoleFilter === 'staff' && !isAdminStaff) return false;
      if (userStatusFilter === 'active' && !u.isActive) return false;
      if (userStatusFilter === 'inactive' && u.isActive) return false;
      if (!q) return true;
      const provName =
        provinces.find((p) => p.id === u.provinceId)?.nameEn.toLowerCase() || '';
      return (
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.uid || '').toLowerCase().includes(q) ||
        (u.address || '').toLowerCase().includes(q) ||
        (u.dobBs || '').toLowerCase().includes(q) ||
        provName.includes(q) ||
        (u.occupationType || '').toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter, provinces]);

  const handleSyncCloudUsers = async () => {
    setSyncingCloudUsers(true);
    try {
      let cloudRecords: Awaited<ReturnType<typeof fetchAllFirestoreUserRecords>> = [];
      try {
        cloudRecords = await fetchAllFirestoreUserRecords();
      } catch {
        cloudRecords = [];
      }

      const syncRes = await authFetch('/api/admin/users/sync-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: cloudRecords }),
      });
      const syncData = await syncRes.json();
      if (!syncRes.ok) {
        flashError(syncData.error || 'Unable to synchronize user records.');
        return;
      }

      const latestUsers: UserProfile[] = syncData.users || users;
      let pushedToCloud = 0;
      try {
        const pushRes = await backupProfilesToFirestore(latestUsers);
        pushedToCloud = pushRes.pushed;
      } catch {
        pushedToCloud = 0;
      }

      await loadAdmin();
      flashSuccess(
        `Lifetime User Records synced: ${latestUsers.length} total users (${syncData.insertedCount || 0} recovered from Firestore, ${pushedToCloud} backed up to Cloud Firestore).`
      );
    } catch {
      flashError('Failed to synchronize lifetime user records.');
    } finally {
      setSyncingCloudUsers(false);
    }
  };

  const downloadUserRecords = (
    targetUsers: UserProfile[],
    format: 'csv' | 'json' | 'xls',
    filePrefix = 'nagriksewa_all_user_records'
  ) => {
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `${filePrefix}_${stamp}.${format}`;
    if (format === 'json') {
      const payload = {
        exportedAt: new Date().toISOString(),
        platform: 'NagrikSewa Lifetime User Directory',
        totalRecords: targetUsers.length,
        records: targetUsers,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      flashSuccess(`Exported ${targetUsers.length} user record(s) to JSON.`);
      return;
    }

    const headers = [
      'ID',
      'UID',
      'Full Name',
      'Email',
      'Phone',
      'Gender',
      'Province',
      'DOB (B.S.)',
      'Date Of Birth (A.D.)',
      'Address',
      'Occupation',
      'Account Details Completed',
      'Role',
      'Auth Provider',
      'Password Enabled',
      'Status',
      'Login Count',
      'Member Since',
      'Last Login',
      'Service Requests',
      'Shop Orders',
      'Bookings',
    ];
    const rows = targetUsers.map((u) => [
      u.id,
      u.uid,
      u.fullName || '',
      u.email || '',
      u.phone || '',
      u.gender || '',
      provinces.find((p) => p.id === u.provinceId)?.nameEn || '',
      u.dobBs || '',
      u.dateOfBirth || '',
      u.address || '',
      u.occupationType || '',
      u.accountDetailsCompleted ? 'Completed' : 'Pending',
      u.role,
      u.authProvider || (u.hasPassword ? 'password' : 'google'),
      u.hasPassword ? 'Yes' : 'No',
      u.isActive ? 'Active' : 'Inactive',
      u.loginCount ?? 1,
      u.createdAt ? new Date(u.createdAt).toISOString() : '',
      u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : '',
      u.activitySummary?.serviceRequests ?? 0,
      u.activitySummary?.shopOrders ?? 0,
      u.activitySummary?.bookings ?? 0,
    ]);

    if (format === 'csv') {
      const esc = (v: unknown) => {
        let s = String(v ?? '');
        if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
        return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const csv = `\uFEFF${[headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n')}`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      flashSuccess(`Exported ${targetUsers.length} user record(s) to CSV.`);
      return;
    }

    const escXml = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="UserRecords"><Table><Row>${headers
      .map((h) => `<Cell><Data ss:Type="String">${escXml(h)}</Data></Cell>`)
      .join('')}</Row>${rows
      .map(
        (r) =>
          `<Row>${r
            .map((cell) =>
              typeof cell === 'number'
                ? `<Cell><Data ss:Type="Number">${cell}</Data></Cell>`
                : `<Cell><Data ss:Type="String">${escXml(cell)}</Data></Cell>`
            )
            .join('')}</Row>`
      )
      .join('')}</Table></Worksheet></Workbook>`;
    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    flashSuccess(`Exported ${targetUsers.length} user record(s) to Excel (.xls).`);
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
      isHighlight: Boolean(item.isHighlight),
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

  const toggleNewsHighlight = async (item: NewsItem) => {
    const nextHighlight = !item.isHighlight;
    const res = await authFetch(`/api/admin/news/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isHighlight: nextHighlight }),
    });
    if (res.ok) {
      flashSuccess(
        nextHighlight
          ? `Notice "${item.titleEn}" added to Home Highlight carousel.`
          : `Notice "${item.titleEn}" removed from Highlight tab.`
      );
      await refreshData();
      loadAdmin();
    } else {
      flashError('Unable to update notice highlight setting.');
    }
  };

  const toggleFacebookBotFlag = async () => {
    setFbBotSavingFlag(true);
    try {
      const nextEnabled = !siteForm.facebookBotEnabled;
      const res = await authFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facebookBotEnabled: nextEnabled,
          facebookBotPageUrl: fbBotPageUrl.trim() || 'https://www.facebook.com/SarlahiMalangwa',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        flashError(data.error || 'Unable to update Facebook AI Bot flag.');
        return;
      }
      setSiteForm((prev) => ({
        ...prev,
        facebookBotEnabled: nextEnabled,
        facebookBotPageUrl: fbBotPageUrl.trim() || 'https://www.facebook.com/SarlahiMalangwa',
      }));
      await refreshData();
      flashSuccess(
        nextEnabled
          ? 'Facebook AI Notice Bot Flag turned ON. Ready to refresh and prepare posts.'
          : 'Facebook AI Notice Bot Flag turned OFF.'
      );
    } catch {
      flashError('Unable to update Facebook AI Bot flag.');
    } finally {
      setFbBotSavingFlag(false);
    }
  };

  const refreshFacebookBot = async () => {
    setFbBotLoading(true);
    setFbBotManualNeeded(false);
    try {
      const res = await authFetch('/api/admin/facebook-bot/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageUrl: fbBotPageUrl.trim() || 'https://www.facebook.com/SarlahiMalangwa',
          pastedPostText: fbBotPostText.trim(),
          postImageUrl: fbBotImageUrl.trim(),
          force: true,
        }),
      });
      const data = await res.json();
      if (res.status === 422 && data.requiresManualPaste) {
        setFbBotManualNeeded(true);
        flashError(
          data.error ||
            'Facebook requires login to read full posts automatically. Paste the post text from SarlahiMalangwa below and click Refresh again.'
        );
        return;
      }
      if (!res.ok) {
        flashError(data.error || 'Facebook AI Bot refresh failed.');
        return;
      }
      setFbBotDraft(data.draft);
      setSiteForm((prev) => ({
        ...prev,
        facebookBotLastSyncedAt: data.syncedAt || new Date().toISOString(),
      }));
      await refreshData();
      flashSuccess('AI prepared the Facebook post into a bilingual News & Notice draft below.');
    } catch {
      flashError('Unable to connect to Facebook AI Bot.');
    } finally {
      setFbBotLoading(false);
    }
  };

  const publishFacebookDraftToNews = async (alsoAddMarquee: boolean) => {
    if (!fbBotDraft) return;
    try {
      const newsRes = await authFetch('/api/admin/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: fbBotDraft.slug,
          titleEn: fbBotDraft.titleEn,
          titleNe: fbBotDraft.titleNe,
          summaryEn: fbBotDraft.summaryEn,
          summaryNe: fbBotDraft.summaryNe,
          bodyEn: fbBotDraft.bodyEn,
          bodyNe: fbBotDraft.bodyNe,
          category: fbBotDraft.category,
          sourceName: fbBotDraft.sourceName,
          sourceUrl: fbBotDraft.sourceUrl,
          imageUrl: fbBotDraft.imageUrl,
          videoUrl: fbBotDraft.videoUrl,
          publishedDate: fbBotDraft.publishedDate,
          nepaliDate: fbBotDraft.nepaliDate,
          verificationStatus: 'verified',
          isHighlight: true,
        }),
      });
      const newsData = await newsRes.json();
      if (!newsRes.ok) {
        flashError(newsData.error || 'Unable to publish AI draft to News.');
        return;
      }

      if (alsoAddMarquee && fbBotDraft.marqueeTextEn) {
        await authFetch('/api/admin/marquee-notices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            titleEn: fbBotDraft.marqueeTextEn,
            titleNe: fbBotDraft.marqueeTextNe || fbBotDraft.marqueeTextEn,
            serviceCategory: 'news',
            linkUrl: '/news',
            highlightColor: '#DC2626',
            sortOrder: 1,
            isActive: true,
          }),
        });
      }

      setFbBotDraft(null);
      setFbBotPostText('');
      setFbBotImageUrl('');
      await refreshData();
      loadAdmin();
      flashSuccess(
        alsoAddMarquee
          ? 'Published to Home News Carousel, News Page & Top Red-White Notice Marquee!'
          : 'Published Facebook AI draft to News & Home Page Highlight Carousel!'
      );
    } catch {
      flashError('Unable to publish Facebook AI draft.');
    }
  };

  const loadFacebookDraftIntoEditor = () => {
    if (!fbBotDraft) return;
    setEditingNewsId(null);
    setNewsForm({
      slug: fbBotDraft.slug,
      titleEn: fbBotDraft.titleEn,
      titleNe: fbBotDraft.titleNe,
      summaryEn: fbBotDraft.summaryEn,
      summaryNe: fbBotDraft.summaryNe,
      bodyEn: fbBotDraft.bodyEn,
      bodyNe: fbBotDraft.bodyNe,
      category: fbBotDraft.category,
      sourceName: fbBotDraft.sourceName,
      sourceUrl: fbBotDraft.sourceUrl,
      imageUrl: fbBotDraft.imageUrl,
      videoUrl: fbBotDraft.videoUrl,
      publishedDate: fbBotDraft.publishedDate,
      nepaliDate: fbBotDraft.nepaliDate,
      verificationStatus: 'verified',
      isHighlight: true,
    });
    flashSuccess('AI draft loaded into the Publish Notice editor below.');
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

  const moderateReportedPost = async (
    reportId: number,
    action: 'dismiss' | 'hide_post' | 'delete_post'
  ) => {
    setModeratingReportId(reportId);
    try {
      const res = await authFetch(`/api/admin/community/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to process report.');
      flashSuccess(
        action === 'delete_post'
          ? 'Reported post permanently deleted.'
          : action === 'hide_post'
            ? 'Reported post hidden from public feed.'
            : 'Report dismissed.'
      );
      loadAdmin();
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to moderate report.');
    } finally {
      setModeratingReportId(null);
    }
  };

  const handleUploadAdminPostMedia = async (
    kind: 'image' | 'video',
    file?: File,
    target: 'new' | 'edit' = 'new'
  ) => {
    if (!file) return;
    setUploadingAdminPostMedia(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (target === 'edit') {
        if (kind === 'video' || data.mediaType === 'video') {
          setEditCommunityForm((prev) => ({ ...prev, videoUrl: data.url }));
        } else {
          setEditCommunityForm((prev) => ({ ...prev, imageUrl: data.url }));
        }
      } else if (kind === 'video' || data.mediaType === 'video') {
        setNewAdminPostForm((prev) => ({ ...prev, videoUrl: data.url }));
      } else {
        setNewAdminPostForm((prev) => ({ ...prev, imageUrl: data.url }));
      }
      flashSuccess(`Uploaded ${file.name} for community post.`);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to upload media.');
    } finally {
      setUploadingAdminPostMedia(null);
    }
  };

  const createAdminCommunityPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminPostForm.content.trim() && !newAdminPostForm.imageUrl.trim() && !newAdminPostForm.videoUrl.trim()) {
      flashError('Write post content or attach a photo, reel, or video.');
      return;
    }
    setPublishingAdminPost(true);
    try {
      const res = await authFetch('/api/admin/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newAdminPostForm,
          batchGroupId: newAdminPostForm.batchGroupId ? Number(newAdminPostForm.batchGroupId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to publish post.');
      setNewAdminPostForm({
        publishAs: newAdminPostForm.publishAs,
        postType: 'update',
        topic: 'General',
        batchGroupId: '',
        title: '',
        content: '',
        imageUrl: '',
        videoUrl: '',
        isPinned: false,
      });
      flashSuccess(
        newAdminPostForm.publishAs === 'official'
          ? 'Published to Official NagrikSewa Profile & Our Partners feed!'
          : 'Published to Admin Profile & Our Partners feed!'
      );
      loadAdmin();
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setPublishingAdminPost(false);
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

  const pendingCommunityReports = reportedPosts.filter((r) => r.status === 'pending');

  const adminTabs: { key: AdminSection; label: string; show: boolean }[] = [
    { key: 'overview', label: t('Analytics', 'सारांश'), show: true },
    { key: 'hero_gallery', label: t('Hero Carousel Photos', 'होम क्यारोसेल फोटो'), show: hasPerm('manageContent') },
    { key: 'branding', label: t('Site, Theme & Social Links', 'रङ, सम्पर्क र सामाजिक लिङ्क'), show: hasPerm('editSiteSettings') },
    { key: 'services', label: t('Services, Steps & Media', 'सेवा, चरण र मिडिया'), show: hasPerm('manageServices') },
    { key: 'bookings', label: t('Local Services & Providers', 'स्थानीय सेवा र दर्ता'), show: hasPerm('manageServices') || hasPerm('manageRequests') },
    { key: 'shop', label: t('Shop & E-Commerce', 'पसल र ई-कमर्स'), show: hasPerm('manageServices') || hasPerm('manageRequests') },
    { key: 'business_near_me', label: t('Business Near Me', 'नजिकैको व्यवसाय CMS'), show: hasPerm('manageContent') || hasPerm('manageServices') },
    { key: 'offices', label: t('Offices', 'कार्यालय'), show: hasPerm('manageOffices') },
    { key: 'institutions', label: t('Private / NGO', 'निजी संस्था'), show: hasPerm('manageContent') },
    { key: 'news', label: t('News, Notices & Marquee', 'सूचना, समाचार र पट्टी'), show: hasPerm('manageContent') },
    {
      key: 'community',
      label:
        pendingCommunityReports.length > 0
          ? `${t('Our Partner, Batches & Q&A', 'साझेदार, ब्याच र प्रश्नोत्तर')} (${pendingCommunityReports.length})`
          : t('Our Partner, Batches & Q&A', 'साझेदार, ब्याच र प्रश्नोत्तर'),
      show: hasPerm('manageCommunity'),
    },
    {
      key: 'batches',
      label:
        adminBatchGroups.length > 0
          ? `${t('Occupational & Batch Groups', 'पेशागत र ब्याच समूह')} (${adminBatchGroups.length})`
          : t('Occupational & Batch Groups', 'पेशागत र ब्याच समूह'),
      show: hasPerm('manageCommunity'),
    },
    {
      key: 'messages',
      label: t('Messages & Inbox', 'सन्देश र इनबक्स'),
      show: hasPerm('manageCommunity'),
    },
    { key: 'requests', label: t('Requests', 'अनुरोध'), show: hasPerm('manageRequests') },
    { key: 'reports', label: t('Reports', 'रिपोर्ट'), show: hasPerm('manageRequests') },
    { key: 'users', label: t('Users & Permissions', 'प्रयोगकर्ता र अनुमति'), show: hasPerm('manageUsers') },
    { key: 'database', label: t('Database & Download', 'डाटाबेस र डाउनलोड'), show: hasPerm('manageDatabase') },
    { key: 'settings', label: t('Audit & Tickets', 'अडिट र टिकट'), show: true },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <SeoHead title="NagrikSewa Admin Console" />

      <div className="bg-gradient-to-r from-[#102A43] via-[#13324F] to-[#173B5E] border border-[#D6A84B]/50 rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#D6A84B]">
            NagrikSewa Command & Moderation Center
          </div>
          <h1 className="font-editorial font-bold text-2xl sm:text-3xl text-white mt-0.5">
            {t('NagrikSewa Full CMS & Admin Console', 'नागरिक सेवा पूर्ण प्रशासन कन्सोल')}
          </h1>
          <div className="text-xs text-white/80 mt-1">
            {profile?.email} · Role:{' '}
            <span className="font-semibold text-[#D6A84B]">{profile?.role}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasPerm('manageCommunity') && pendingCommunityReports.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('community')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#102A43] text-xs font-extrabold whitespace-nowrap shadow-sm transition-colors"
            >
              <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {pendingCommunityReports.length}{' '}
                {t('Reported Posts Pending', 'रिपोर्ट गरिएको पोस्ट बाँकी')}
              </span>
            </button>
          )}

          {hasPerm('manageDatabase') && (
            <button
              type="button"
              onClick={() => setTab('database')}
              className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors border ${
                tab === 'database'
                  ? 'bg-[#167B62] border-[#167B62] text-white'
                  : 'bg-[#D6A84B] hover:bg-[#E2BA64] border-[#D6A84B] text-[#102A43]'
              }`}
            >
              <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('Database & Download Data', 'डाटाबेस र डाटा डाउनलोड')}</span>
            </button>
          )}
        </div>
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
              onClick={() => setTab('batches')}
              className="text-left bg-white border border-slate-200 hover:border-[#1877F2] rounded-xl p-5 space-y-1.5"
            >
              <Users className="w-5 h-5 text-[#1877F2]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Occupational & Batch Groups', 'पेशागत र ब्याच समूह व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Create and manage occupational batches (Employee, Businessman, Student, Technical & IT, Healthcare, Legal) and batch members.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('bookings')}
              className="text-left bg-white border border-slate-200 hover:border-[#159447] rounded-xl p-5 space-y-1.5"
            >
              <Wallet className="w-5 h-5 text-[#159447]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage Local Services & Categories', 'स्थानीय सेवा र वर्ग व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Add, edit/update, verify, or delete Local Services (Cameraman, Scorpio, EV Gadi, Electrician, Plumber) and manage categories separately.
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
              onClick={() => setTab('news')}
              className="text-left bg-white border border-slate-200 hover:border-[#D93829] rounded-xl p-5 space-y-1.5"
            >
              <Megaphone className="w-5 h-5 text-[#D93829]" aria-hidden="true" />
              <div className="font-display font-bold text-base text-[#102A43]">
                {t('Manage News, Notices & Live Marquee', 'समाचार, सूचना र लाइभ पट्टी व्यवस्थापन')}
              </div>
              <p className="text-xs text-slate-600">
                Edit live top marquee service notices, publish verified official news & notices with images or videos, and manage Home highlights.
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
                  Inspect server database details, view/add/edit/delete rows across all 44 active tables, and download ZIP, Excel, CSV, JSON or SQL dumps.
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
                  placeholder="https://www.youtube.com/@nagriksewaonline"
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

      {/* 6. NEWS & NOTICES (WITH FACEBOOK @SarlahiMalangwa AI ASSISTANT + IMAGE, VIDEO & FULL TEXT) */}
      {tab === 'news' && (
        <div className="space-y-6">
          {/* Facebook AI Notice Assistant Panel */}
          <div className="bg-gradient-to-br from-[#F0F7FF] via-white to-[#FEF2F2] border-2 border-[#1877F2]/30 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#1877F2]">
                  <Sparkles className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                  <span>Facebook AI Assistant · Sarlahi Malangwa Auto-Prepare</span>
                </div>
                <h2 className="font-display font-bold text-lg sm:text-xl text-[#102A43] mt-0.5">
                  Monitor & Prepare Posts from Facebook Profile as News & Home Notices
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Turn on the Bot Flag, click <strong>Refresh with AI</strong> to fetch public updates from{' '}
                  <span className="font-mono text-[#1877F2]">facebook.com/SarlahiMalangwa</span> (or paste any new Facebook post text below), and publish directly to Home &amp; News.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={fbBotSavingFlag}
                  onClick={toggleFacebookBotFlag}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                    siteForm.facebookBotEnabled
                      ? 'bg-[#159447] border-[#159447] text-white shadow-sm'
                      : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {fbBotSavingFlag
                      ? 'Saving...'
                      : siteForm.facebookBotEnabled
                        ? 'Bot Flag: ACTIVE (ON)'
                        : 'Bot Flag: PAUSED (OFF)'}
                  </span>
                </button>

                <a
                  href={fbBotPageUrl || 'https://www.facebook.com/SarlahiMalangwa'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs sm:text-sm font-bold"
                >
                  <Globe className="w-4 h-4" aria-hidden="true" />
                  <span>Open SarlahiMalangwa</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-5 space-y-1">
                <label className="block text-xs font-bold text-[#102A43]">
                  Facebook Profile / Specific Post URL
                </label>
                <input
                  type="url"
                  value={fbBotPageUrl}
                  onChange={(e) => setFbBotPageUrl(e.target.value)}
                  placeholder="https://www.facebook.com/SarlahiMalangwa"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-[#102A43]"
                />
              </div>

              <div className="lg:col-span-4 space-y-1">
                <label className="block text-xs font-bold text-[#102A43]">
                  Optional Post Photo URL
                </label>
                <input
                  type="url"
                  value={fbBotImageUrl}
                  onChange={(e) => setFbBotImageUrl(e.target.value)}
                  placeholder="https://... (optional image from post)"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-[#102A43]"
                />
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  disabled={fbBotLoading}
                  onClick={refreshFacebookBot}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-extrabold shadow-sm disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${fbBotLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{fbBotLoading ? 'AI Reading Post...' : 'Refresh & Prepare Post'}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">
                Paste New Facebook Post Text from SarlahiMalangwa {fbBotManualNeeded ? '(Required — Facebook blocked direct auto-fetch)' : '(Recommended for full post accuracy)'}
              </label>
              <textarea
                rows={3}
                value={fbBotPostText}
                onChange={(e) => setFbBotPostText(e.target.value)}
                placeholder="Paste the Nepali or English post copied from https://www.facebook.com/SarlahiMalangwa here and click 'Refresh & Prepare Post'..."
                className={`w-full bg-white rounded-xl px-3 py-2 text-xs sm:text-sm ${
                  fbBotManualNeeded ? 'border-2 border-[#DC2626]' : 'border border-slate-300'
                }`}
              />
              {siteForm.facebookBotLastSyncedAt && (
                <div className="text-[11px] text-slate-500 mt-1">
                  Last AI Bot Refresh: {new Date(siteForm.facebookBotLastSyncedAt).toLocaleString()}
                </div>
              )}
            </div>

            {fbBotDraft && (
              <div className="bg-white border-2 border-[#159447]/40 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#159447] uppercase tracking-wide">
                    AI Prepared Draft Ready to Publish
                  </div>
                  <span className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                    {fbBotDraft.slug}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 space-y-1">
                    <div className="font-bold text-[#102A43]">{fbBotDraft.titleEn}</div>
                    <p className="text-slate-600">{fbBotDraft.summaryEn}</p>
                  </div>
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 space-y-1">
                    <div className="font-bold text-[#102A43]">{fbBotDraft.titleNe}</div>
                    <p className="text-slate-600">{fbBotDraft.summaryNe}</p>
                  </div>
                </div>

                <div className="bg-black text-white rounded-lg px-3 py-2 text-xs flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#DC2626] font-extrabold text-[11px]">
                    NOTICE BAR
                  </span>
                  <span>{fbBotDraft.marqueeTextNe || fbBotDraft.marqueeTextEn}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => publishFacebookDraftToNews(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Publish to News &amp; Home Highlight</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => publishFacebookDraftToNews(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold"
                  >
                    <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Publish News + Add Top Notice Bar</span>
                  </button>
                  <button
                    type="button"
                    onClick={loadFacebookDraftIntoEditor}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[#102A43] text-xs font-bold hover:bg-slate-50"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Load into Editor Below</span>
                  </button>
                </div>
              </div>
            )}
          </div>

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
                placeholder="Slug (e.g. official-notice-2083)"
                value={newsForm.slug}
                onChange={(e) => setNewsForm({ ...newsForm, slug: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:opacity-60"
              />
              <input
                placeholder="Category (e.g. Official Notice, Advisory, Civic Update)"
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={newsForm.verificationStatus}
                  onChange={(e) => setNewsForm({ ...newsForm, verificationStatus: e.target.value })}
                  className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                >
                  <option value="verified">Verified Notice</option>
                  <option value="pending_verification">Pending Verification</option>
                </select>

                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50/70 text-xs font-semibold text-[#102A43] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newsForm.isHighlight}
                    onChange={(e) => setNewsForm({ ...newsForm, isHighlight: e.target.checked })}
                    className="rounded border-slate-300 text-[#159447]"
                  />
                  <Sparkles className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                  <span>Highlight on Home Carousel</span>
                </label>
              </div>

              <button type="submit" className="px-5 py-2.5 bg-[#159447] text-white text-sm font-semibold rounded-lg">
                {editingNewsId !== null ? 'Update Notice' : 'Publish Notice'}
              </button>
            </div>
          </form>

          <AdminMarqueeManager onSuccess={flashSuccess} onError={flashError} />

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {[...news]
              .sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || '') || b.id - a.id)
              .map((item) => (
              <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-sm text-[#102A43] flex flex-wrap items-center gap-2">
                    <span>{item.titleEn}</span>
                    {item.isHighlight && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309]">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        Highlight
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.category} · {item.sourceName} · {item.publishedDate}
                    {item.imageUrl ? ' · Image' : ''}
                    {item.videoUrl ? ' · Video' : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleNewsHighlight(item)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                      item.isHighlight
                        ? 'bg-amber-50 border-amber-300 text-[#B45309]'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-[#102A43]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>{item.isHighlight ? 'Highlighted' : 'Highlight'}</span>
                  </button>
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

          <AdminMarqueeManager onSuccess={flashSuccess} onError={flashError} />
        </div>
      )}

      {/* 3B. LOCAL SERVICES & PROVIDERS CMS (CAMERAMAN, SCORPIO, EV GADI, ELECTRICIAN, PLUMBER, ETC.) */}
      {tab === 'bookings' && (
        <AdminLocalServicesManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6A-SHOP. E-COMMERCE SHOP CATEGORIES, PRODUCTS & CUSTOMER ORDERS */}
      {tab === 'shop' && (
        <AdminShopManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6A-BIZ. BUSINESS NEAR ME CATEGORIES, STOREFRONTS, PRODUCTS & PRICES */}
      {tab === 'business_near_me' && (
        <AdminBusinessNearMeManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6A-HERO-GALLERY. HOME PAGE HERO CAROUSEL PHOTOS FULL CRUD */}
      {tab === 'hero_gallery' && (
        <AdminHeroGalleryManager onSuccess={flashSuccess} onError={flashError} />
      )}

      {/* 6B. COMMUNITY, POST TOPICS & MENTOR POST MODERATION */}
      {tab === 'messages' && <AdminMessagesManager />}

      {tab === 'community' && (
        <div className="space-y-6">
          {/* Publish Official NagrikSewa / Admin Post Form */}
          <form onSubmit={createAdminCommunityPost} className="bg-white border-2 border-[#0B2D6B]/25 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#0B2D6B]">
                  Publish Post from NagrikSewa Official / Admin (Posts, Reels, Videos & Photos)
                </h2>
                <p className="text-xs text-slate-600">
                  Posts published as NagrikSewa Official appear directly under the "Post from NagrikSewa" button on Our Partners page and live society feed.
                </p>
              </div>
              <Link
                to="/partners/partner%3Anagriksewa-official"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] text-[#FACC15] text-xs font-black shadow-sm"
              >
                <span>Open Official NagrikSewa Profile →</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={newAdminPostForm.publishAs}
                onChange={(e) =>
                  setNewAdminPostForm({ ...newAdminPostForm, publishAs: e.target.value as 'official' | 'self' })
                }
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0B2D6B]"
              >
                <option value="official">Publish as NagrikSewa Official</option>
                <option value="self">Publish as My Admin Profile</option>
              </select>
              <select
                value={newAdminPostForm.postType}
                onChange={(e) => setNewAdminPostForm({ ...newAdminPostForm, postType: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0B2D6B]"
              >
                <option value="update">Official Update</option>
                <option value="guide">Post / Citizen Guide</option>
                <option value="reel">Reel (Short Video)</option>
                <option value="video">Video</option>
                <option value="photo">Photo Post</option>
                <option value="mentor_tip">Partner Tip</option>
              </select>
              <select
                value={newAdminPostForm.topic}
                onChange={(e) => setNewAdminPostForm({ ...newAdminPostForm, topic: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0B2D6B]"
              >
                {Array.from(new Set(['General', ...adminTopics.map((tp) => tp.nameEn)].filter(Boolean))).map(
                  (tpName) => (
                    <option key={tpName} value={tpName}>
                      {tpName}
                    </option>
                  )
                )}
              </select>
              <select
                value={newAdminPostForm.batchGroupId}
                onChange={(e) => setNewAdminPostForm({ ...newAdminPostForm, batchGroupId: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0B2D6B]"
              >
                <option value="">General Feed (No Batch)</option>
                {adminBatchGroups
                  .filter((bg) => bg.isActive !== false)
                  .map((bg) => (
                    <option key={bg.id} value={String(bg.id)}>
                      Batch: {bg.name}
                    </option>
                  ))}
              </select>
              <input
                type="text"
                placeholder="Post Title (optional)"
                value={newAdminPostForm.title}
                onChange={(e) => setNewAdminPostForm({ ...newAdminPostForm, title: e.target.value })}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-[#102A43]"
              />
            </div>

            <textarea
              rows={3}
              placeholder="Write official NagrikSewa announcement, step-by-step notice, reel caption, or citizen update..."
              value={newAdminPostForm.content}
              onChange={(e) => setNewAdminPostForm({ ...newAdminPostForm, content: e.target.value })}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43]"
            />

            {(newAdminPostForm.imageUrl || newAdminPostForm.videoUrl) && (
              <div className="space-y-2">
                <RichMediaViewer
                  imageUrl={newAdminPostForm.imageUrl}
                  videoUrl={newAdminPostForm.videoUrl}
                  alt={newAdminPostForm.title || 'Admin post preview'}
                  compact
                />
                <div className="flex flex-wrap items-center gap-3">
                  {newAdminPostForm.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setNewAdminPostForm((prev) => ({ ...prev, imageUrl: '' }))}
                      className="text-xs font-bold text-red-700 hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                  {newAdminPostForm.videoUrl && (
                    <button
                      type="button"
                      onClick={() => setNewAdminPostForm((prev) => ({ ...prev, videoUrl: '' }))}
                      className="text-xs font-bold text-red-700 hover:underline"
                    >
                      Remove Video
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-xs font-bold text-white cursor-pointer">
                  <ImageIcon className="w-4 h-4" />
                  <span>
                    {uploadingAdminPostMedia === 'image'
                      ? 'Uploading Photo...'
                      : newAdminPostForm.imageUrl
                        ? 'Change Photo'
                        : 'Upload Photo (All Formats)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff,.svg"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = '';
                      handleUploadAdminPostMedia('image', file, 'new');
                    }}
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-xs font-bold text-white cursor-pointer">
                  <Video className="w-4 h-4" />
                  <span>
                    {uploadingAdminPostMedia === 'video'
                      ? 'Uploading Video...'
                      : newAdminPostForm.videoUrl
                        ? 'Change Video'
                        : 'Upload Reel / Video (All Formats)'}
                  </span>
                  <input
                    type="file"
                    accept="video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.3gp,.3g2,.ogv,.ogg,.mpeg,.mpg,.flv,.wmv,.ts"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = '';
                      handleUploadAdminPostMedia('video', file, 'new');
                    }}
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2D6B] cursor-pointer px-2">
                  <input
                    type="checkbox"
                    checked={newAdminPostForm.isPinned}
                    onChange={(e) => setNewAdminPostForm({ ...newAdminPostForm, isPinned: e.target.checked })}
                    className="accent-[#159447]"
                  />
                  <span>Pin to Top</span>
                </label>
              </div>
              <button
                type="submit"
                disabled={publishingAdminPost}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#159447] to-[#0D9488] hover:from-[#166534] hover:to-[#0F766E] text-white font-black text-xs sm:text-sm shadow-sm disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{publishingAdminPost ? 'Publishing...' : 'Publish Official Post'}</span>
              </button>
            </div>
          </form>

          {/* Our Partner Profile & Progress Manager */}
          <AdminPartnerManager
            onPartnerChanged={loadAdmin}
            onOpenUsersTab={() => setTab('users')}
          />

          {/* Batch Groups & Society Communities Manager */}
          <AdminBatchGroupsManager onChanged={loadAdmin} />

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

          {/* Reported Community Posts Moderation Queue */}
          <div className="bg-white border border-amber-300 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43] inline-flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-600" aria-hidden="true" />
                  <span>
                    {t('Reported Community Posts Moderation', 'रिपोर्ट गरिएका सामुदायिक पोस्ट जाँच')} (
                    <span className="tabular-nums">{pendingCommunityReports.length}</span>{' '}
                    {t('pending', 'बाँकी')})
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review citizen reports on community posts and dismiss, hide, or permanently remove violating posts.
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-[#F5F7FA]">
                <button
                  type="button"
                  onClick={() => setReportFilter('pending')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    reportFilter === 'pending'
                      ? 'bg-[#102A43] text-white'
                      : 'text-slate-600 hover:text-[#102A43]'
                  }`}
                >
                  Pending ({pendingCommunityReports.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReportFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    reportFilter === 'all'
                      ? 'bg-[#102A43] text-white'
                      : 'text-slate-600 hover:text-[#102A43]'
                  }`}
                >
                  All ({reportedPosts.length})
                </button>
              </div>
            </div>

            {reportedPosts.filter((r) => (reportFilter === 'pending' ? r.status === 'pending' : true))
              .length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200 text-xs text-slate-600">
                {reportFilter === 'pending'
                  ? 'No pending reported community posts.'
                  : 'No community post reports recorded yet.'}
              </div>
            ) : (
              <div className="space-y-3">
                {reportedPosts
                  .filter((r) => (reportFilter === 'pending' ? r.status === 'pending' : true))
                  .map((rep) => (
                    <div
                      key={rep.id}
                      className={`p-4 rounded-xl border space-y-2.5 ${
                        rep.status === 'pending'
                          ? 'bg-amber-50/50 border-amber-200'
                          : 'bg-[#F5F7FA] border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                              {rep.reason}
                            </span>
                            <span className="font-semibold text-[#102A43]">
                              Reporter: {rep.reporterName}
                            </span>
                            {rep.reporterEmail && (
                              <span className="text-slate-500">({rep.reporterEmail})</span>
                            )}
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-700">
                              {rep.status}
                            </span>
                          </div>
                          {rep.details && (
                            <p className="text-xs text-slate-700 italic">“{rep.details}”</p>
                          )}
                          <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                            <div className="font-bold text-[#102A43]">
                              Post #{rep.postId} · Author: {rep.postAuthorName || 'Deleted Post'}
                              {rep.postHidden && (
                                <span className="ml-2 text-amber-700">(Currently Hidden)</span>
                              )}
                            </div>
                            {rep.postTitle && (
                              <div className="font-semibold text-slate-800">{rep.postTitle}</div>
                            )}
                            <p className="text-slate-600 line-clamp-3">
                              {rep.postContent || 'Post content no longer exists.'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={moderatingReportId === rep.id}
                            onClick={() => moderateReportedPost(rep.id, 'dismiss')}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50"
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            disabled={moderatingReportId === rep.id || !rep.postContent}
                            onClick={() => moderateReportedPost(rep.id, 'hide_post')}
                            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            Hide Post
                          </button>
                          <button
                            type="button"
                            disabled={moderatingReportId === rep.id || !rep.postContent}
                            onClick={() => moderateReportedPost(rep.id, 'delete_post')}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            Delete Post
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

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
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#42B72A] hover:bg-[#36A420] text-white text-xs font-bold cursor-pointer">
                  <ImageIcon className="w-4 h-4" />
                  <span>{editCommunityForm.imageUrl ? 'Change Photo' : 'Upload Photo (All Formats)'}</span>
                  <input
                    type="file"
                    accept="image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff,.svg"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = '';
                      handleUploadAdminPostMedia('image', file, 'edit');
                    }}
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold cursor-pointer">
                  <Video className="w-4 h-4" />
                  <span>{editCommunityForm.videoUrl ? 'Change Video' : 'Upload Video (All Formats)'}</span>
                  <input
                    type="file"
                    accept="video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.3gp,.3g2,.ogv,.ogg,.mpeg,.mpg,.flv,.wmv,.ts"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = '';
                      handleUploadAdminPostMedia('video', file, 'edit');
                    }}
                  />
                </label>
                {editCommunityForm.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setEditCommunityForm((prev) => ({ ...prev, imageUrl: '' }))}
                    className="text-xs font-bold text-red-700 hover:underline"
                  >
                    Remove Photo
                  </button>
                )}
                {editCommunityForm.videoUrl && (
                  <button
                    type="button"
                    onClick={() => setEditCommunityForm((prev) => ({ ...prev, videoUrl: '' }))}
                    className="text-xs font-bold text-red-700 hover:underline"
                  >
                    Remove Video
                  </button>
                )}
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

      {/* 7B. DEDICATED BATCH GROUPS & OCCUPATIONAL SOCIETIES TAB */}
      {tab === 'batches' && hasPerm('manageCommunity') && (
        <div className="space-y-6">
          <AdminBatchGroupsManager onChanged={loadAdmin} />
        </div>
      )}

      {/* 8. REQUESTS */}
      {tab === 'requests' && overview && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                <th className="py-3 px-4">Ref</th>
                <th className="py-3 px-4">Customer &amp; Service</th>
                <th className="py-3 px-4">Fee (NPR)</th>
                <th className="py-3 px-4">Current Status</th>
                <th className="py-3 px-4">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.requests.map((r) => (
                <tr key={r.id}>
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

      {/* 10. LIFETIME USER RECORDS & PERMISSIONS */}
      {tab === 'users' && (
        <div className="space-y-6">
          {/* Lifetime Retention Header & KPI Summary */}
          <div className="bg-gradient-to-r from-[#102A43] via-[#173A5E] to-[#102A43] text-white rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lifetime Retention Active · Zero User Auto-Deletion</span>
                </div>
                <h2 className="font-display font-bold text-xl sm:text-2xl">
                  All User Records & Access Directory ({users.length})
                </h2>
                <p className="text-xs text-slate-300 max-w-2xl">
                  Every citizen, business owner, partner, and staff login is retained permanently in PostgreSQL and mirrored to Cloud Firestore. Self-deletion is disabled across the platform.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('community')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-[#111827] text-xs font-extrabold"
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Partner Manager →</span>
                </button>
                <button
                  type="button"
                  disabled={syncingCloudUsers}
                  onClick={handleSyncCloudUsers}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingCloudUsers ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{syncingCloudUsers ? 'Syncing Cloud...' : 'Sync Firestore & PostgreSQL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadUserRecords(filteredUsers, 'csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadUserRecords(filteredUsers, 'xls')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadUserRecords(filteredUsers, 'json')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>JSON</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Total Lifetime Users', val: userSummary?.totalUsers ?? users.length },
                { label: 'Active Accounts', val: userSummary?.activeUsers ?? users.filter((u) => u.isActive).length },
                { label: 'Registered Citizens', val: userSummary?.customers ?? users.filter((u) => u.role === 'customer' && !u.uid.startsWith('mentor:') && !u.uid.startsWith('partner:')).length },
                { label: 'Our Partners', val: userSummary?.partners ?? users.filter((u) => u.isMentor || u.uid.startsWith('mentor:') || u.uid.startsWith('partner:')).length },
                { label: 'Staff & Admins', val: userSummary?.staffAndAdmins ?? users.filter((u) => ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(u.role)).length },
                { label: 'Password Logins', val: userSummary?.passwordAccounts ?? users.filter((u) => u.hasPassword).length },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-300">{kpi.label}</div>
                  <div className="font-mono-tabular font-bold text-xl text-white mt-0.5">{kpi.val}</div>
                </div>
              ))}
            </div>
          </div>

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
                    <th className="py-2.5 px-3">Manage Offices</th>
                    <th className="py-2.5 px-3">News / Notices / NGOs</th>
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
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Province</label>
                  <select
                    value={userEditForm.provinceId}
                    onChange={(e) => setUserEditForm({ ...userEditForm, provinceId: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="">Not Set</option>
                    {provinces.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameEn}
                      </option>
                    ))}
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
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Role, Active & Onboarding Status</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={userEditForm.role}
                      onChange={(e) => setUserEditForm({ ...userEditForm, role: e.target.value as UserRole })}
                      className="flex-1 min-w-[160px] bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                    >
                      <option value="customer">Customer</option>
                      <option value="service_operator">Service Operator</option>
                      <option value="content_editor">Content Editor</option>
                      <option value="admin">Administrator</option>
                      {profile?.role === 'super_admin' && (
                        <option value="super_admin">Super Administrator</option>
                      )}
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A43]">
                      <input
                        type="checkbox"
                        checked={userEditForm.isActive}
                        onChange={(e) => setUserEditForm({ ...userEditForm, isActive: e.target.checked })}
                      />
                      <span>Active</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#159447]">
                      <input
                        type="checkbox"
                        checked={userEditForm.accountDetailsCompleted}
                        onChange={(e) =>
                          setUserEditForm({ ...userEditForm, accountDetailsCompleted: e.target.checked })
                        }
                      />
                      <span>Account Details Completed</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0B2D6B]">
                    Our Partner & Society Profile Settings
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#159447] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={userEditForm.isMentor}
                        onChange={(e) => setUserEditForm({ ...userEditForm, isMentor: e.target.checked })}
                        className="accent-[#159447]"
                      />
                      <span>Active in Our Partner</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={userEditForm.isPartnerFeatured}
                        onChange={(e) => setUserEditForm({ ...userEditForm, isPartnerFeatured: e.target.checked })}
                        className="accent-amber-500"
                      />
                      <span>Highlight Partner</span>
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Office Name</label>
                    <input
                      type="text"
                      value={userEditForm.officeName}
                      onChange={(e) => setUserEditForm({ ...userEditForm, officeName: e.target.value })}
                      placeholder="e.g. Nepal Sewa Desk"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Office Address</label>
                    <input
                      type="text"
                      value={userEditForm.officeAddress}
                      onChange={(e) => setUserEditForm({ ...userEditForm, officeAddress: e.target.value })}
                      placeholder="e.g. Putalisadak, Kathmandu"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Partner Position / Role</label>
                    <input
                      type="text"
                      value={userEditForm.partnerPosition}
                      onChange={(e) => setUserEditForm({ ...userEditForm, partnerPosition: e.target.value })}
                      placeholder="e.g. Regional Service Partner"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Headline</label>
                    <input
                      type="text"
                      value={userEditForm.headline}
                      onChange={(e) => setUserEditForm({ ...userEditForm, headline: e.target.value })}
                      placeholder="e.g. Passport & Tax Specialist"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Services / Expertise</label>
                    <input
                      type="text"
                      value={userEditForm.expertise}
                      onChange={(e) => setUserEditForm({ ...userEditForm, expertise: e.target.value })}
                      placeholder="e.g. PAN, Passport, Bluebook"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Partner Bio</label>
                    <textarea
                      rows={2}
                      value={userEditForm.bio}
                      onChange={(e) => setUserEditForm({ ...userEditForm, bio: e.target.value })}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                    />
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
                  details={{
                    ...userEditOccDetails,
                    dobBs: userEditOccDetails.dobBs || userEditForm.dobBs,
                  }}
                  onDetailsChange={(next) => {
                    setUserEditOccDetails(next);
                    if (next.dobBs !== userEditForm.dobBs) {
                      setUserEditForm((prev) => ({ ...prev, dobBs: next.dobBs }));
                    }
                  }}
                  showExtraPersonal={true}
                  requireOccupation={false}
                  useBsPicker={true}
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

          {/* Filter Toolbar + Complete Lifetime User Records Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by full name, email, phone, UID, address, or occupation..."
                  className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-[#102A43]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value as typeof userRoleFilter)}
                  aria-label="Filter by account category"
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-[#102A43]"
                >
                  <option value="all">All Accounts ({users.length})</option>
                  <option value="customer">Registered Citizens</option>
                  <option value="partner">Our Partners</option>
                  <option value="staff">Staff & Admins</option>
                </select>
                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value as typeof userStatusFilter)}
                  aria-label="Filter by status"
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-xs text-[#102A43]"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Archived / Inactive</option>
                </select>
                <span className="text-xs font-mono-tabular text-slate-500 px-2">
                  Showing {filteredUsers.length} of {users.length}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4">Record & Citizen</th>
                    <th className="py-3 px-4">Email, UID & Login Method</th>
                    <th className="py-3 px-4">Personal, Occupation & Address</th>
                    <th className="py-3 px-4">Lifetime Activity</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4 text-right">Records & Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-xs text-slate-500">
                        No user records match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const lockedSuperAdmin = u.role === 'super_admin' && profile?.role !== 'super_admin';
                      const act = u.activitySummary;
                      const totalActivities =
                        (act?.serviceRequests ?? 0) +
                        (act?.shopOrders ?? 0) +
                        (act?.bookings ?? 0);
                      return (
                        <tr key={u.id} className="hover:bg-[#F5F8FC]/70">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              {u.avatarUrl ? (
                                <SafeImage
                                  src={u.avatarUrl}
                                  alt={u.fullName || 'User'}
                                  className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-[#102A43] text-white text-xs font-bold flex items-center justify-center shrink-0">
                                  {(u.fullName || u.email || 'U').slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-semibold text-[#102A43] flex flex-wrap items-center gap-1.5">
                                  <span>{u.fullName || 'User'}</span>
                                  <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                    #{u.id}
                                  </span>
                                  {u.isMentor && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-[#159447]">
                                      Partner{u.officeName ? ` · ${u.officeName}` : ''}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 font-mono-tabular">
                                  {u.phone || 'No mobile'} ·{' '}
                                  <span className={u.isActive ? 'text-[#159447] font-semibold' : 'text-amber-700 font-semibold'}>
                                    {u.isActive ? 'Active' : 'Archived'}
                                  </span>
                                  {' · '}
                                  <span className={u.accountDetailsCompleted ? 'text-[#1877F2] font-semibold' : 'text-amber-600 font-semibold'}>
                                    {u.accountDetailsCompleted ? 'Details Completed' : 'Pending Details'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-xs font-medium text-[#102A43]">{u.email}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#2385D1] font-medium">
                                {u.authProvider || (u.hasPassword ? 'password' : 'google')}
                              </span>
                              <span>·</span>
                              <span>{u.hasPassword ? 'Password Set' : 'Google Auth'}</span>
                            </div>
                            <div className="text-[10px] font-mono-tabular text-slate-400 truncate max-w-[200px] mt-0.5" title={u.uid}>
                              UID: {u.uid}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            <div>
                              {u.gender || '—'}
                              {u.dobBs ? ` · BS ${u.dobBs}` : u.dateOfBirth ? ` · AD ${u.dateOfBirth}` : ''}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[240px]">
                              {provinces.find((p) => p.id === u.provinceId)?.nameEn ? `${provinces.find((p) => p.id === u.provinceId)?.nameEn} · ` : ''}
                              {u.occupationType ? `[${u.occupationType}] ` : ''}
                              {u.address || '—'}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <div className="font-mono-tabular text-[#102A43] font-medium">
                              Logins: {u.loginCount ?? 1} · Activity: {totalActivities}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono-tabular">
                              Joined: {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono-tabular">
                              Last: {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : '—'}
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
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                            {u.isMentor && (
                              <Link
                                to={`/partners/${encodeURIComponent(u.uid)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#2385D1]/40 text-[#0B2D6B] hover:bg-blue-50 text-xs font-semibold"
                              >
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                <span>Partner Profile</span>
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => setInspectingUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 hover:border-[#102A43] text-xs font-semibold text-[#102A43]"
                            >
                              <Eye className="w-3 h-3" aria-hidden="true" />
                              <span>View Record</span>
                            </button>
                            {lockedSuperAdmin ? (
                              <span className="text-[11px] text-slate-400">Super Admin Only</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => startEditUserCredentials(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 hover:border-[#102A43] text-xs font-semibold text-[#102A43]"
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Lifetime User Record Dossier Modal */}
          {inspectingUser && (
            <div
              className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="User lifetime record dossier"
            >
              <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
                <div className="px-6 py-4 bg-[#102A43] text-white flex items-center justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Lifetime Protected Record · #{inspectingUser.id}</span>
                    </div>
                    <h3 className="font-display font-bold text-lg">
                      {inspectingUser.fullName || inspectingUser.email}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectingUser(null)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                    aria-label="Close user record"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-4 text-xs">
                  {inspectingUser.avatarUrl && (
                    <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-3">
                      <SafeImage
                        src={inspectingUser.avatarUrl}
                        alt={inspectingUser.fullName || 'Citizen photo'}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div>
                        <div className="font-bold text-sm text-[#102A43]">{inspectingUser.fullName || inspectingUser.email}</div>
                        <div className="text-xs text-slate-500">
                          Account Details:{' '}
                          <strong className={inspectingUser.accountDetailsCompleted ? 'text-[#159447]' : 'text-amber-600'}>
                            {inspectingUser.accountDetailsCompleted ? 'Completed' : 'Pending Completion'}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F5F8FC] border border-slate-200 rounded-xl p-4">
                    <div><span className="text-slate-500">Email:</span> <strong className="text-[#102A43]">{inspectingUser.email}</strong></div>
                    <div><span className="text-slate-500">Phone:</span> <strong className="font-mono-tabular text-[#102A43]">{inspectingUser.phone || '—'}</strong></div>
                    <div><span className="text-slate-500">Role:</span> <strong className="text-[#102A43]">{inspectingUser.role}</strong></div>
                    <div><span className="text-slate-500">Auth Provider:</span> <strong className="text-[#102A43]">{inspectingUser.authProvider || 'google'}</strong></div>
                    <div><span className="text-slate-500">Gender:</span> <strong className="text-[#102A43]">{inspectingUser.gender || '—'}</strong></div>
                    <div><span className="text-slate-500">DOB (B.S.):</span> <strong className="font-mono-tabular text-[#102A43]">{inspectingUser.dobBs || '—'}</strong></div>
                    <div><span className="text-slate-500">Province:</span> <strong className="text-[#102A43]">{provinces.find((p) => p.id === inspectingUser.provinceId)?.nameEn || '—'}</strong></div>
                    <div><span className="text-slate-500">Occupation:</span> <strong className="text-[#102A43]">{inspectingUser.occupationType || 'Optional / Not Set'}</strong></div>
                    <div><span className="text-slate-500">Details Status:</span> <strong className={inspectingUser.accountDetailsCompleted ? 'text-[#159447]' : 'text-amber-600'}>{inspectingUser.accountDetailsCompleted ? 'Completed' : 'Pending'}</strong></div>
                    <div><span className="text-slate-500">DOB (A.D.):</span> <strong className="font-mono-tabular text-[#102A43]">{inspectingUser.dateOfBirth || '—'}</strong></div>
                    <div className="sm:col-span-2"><span className="text-slate-500">Address:</span> <strong className="text-[#102A43]">{inspectingUser.address || '—'}</strong></div>
                    <div className="sm:col-span-2 font-mono-tabular text-[11px] text-slate-600 break-all">
                      <span className="text-slate-500">UID:</span> {inspectingUser.uid}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] text-slate-500">Recorded Logins</div>
                      <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                        {inspectingUser.loginCount ?? 1}
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] text-slate-500">Service Requests</div>
                      <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                        {inspectingUser.activitySummary?.serviceRequests ?? 0}
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] text-slate-500">Shop Orders</div>
                      <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                        {inspectingUser.activitySummary?.shopOrders ?? 0}
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="text-[11px] text-slate-500">Bookings</div>
                      <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                        {inspectingUser.activitySummary?.bookings ?? 0}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-600 bg-white border border-slate-200 rounded-xl p-3">
                    <div>
                      <span className="text-slate-500">Member Since:</span>{' '}
                      <span className="font-mono-tabular font-semibold text-[#102A43]">
                        {inspectingUser.createdAt ? new Date(inspectingUser.createdAt).toLocaleString() : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Last Sign-In:</span>{' '}
                      <span className="font-mono-tabular font-semibold text-[#102A43]">
                        {inspectingUser.lastLoginAt ? new Date(inspectingUser.lastLoginAt).toLocaleString() : '—'}
                      </span>
                    </div>
                  </div>

                  {inspectingUser.isMentor && (
                    <div className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-4 space-y-1">
                      <div className="font-semibold text-[#102A43]">Our Partner Details</div>
                      <div>Office: {inspectingUser.officeName || '—'} · Position: {inspectingUser.partnerPosition || '—'}</div>
                      <div>Office Address: {inspectingUser.officeAddress || '—'}</div>
                      <div className="font-mono-tabular text-[#159447] font-semibold">
                        Clients Found: {inspectingUser.clientsFound ?? 0} · Work Done: {inspectingUser.workDoneCount ?? 0} · Commission: NPR {inspectingUser.commissionFeeNpr ?? 0}
                      </div>
                    </div>
                  )}
                </div>

                <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadUserRecords(
                        [inspectingUser],
                        'json',
                        `user_record_${inspectingUser.id}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Download Record (JSON)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectingUser(null)}
                    className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg text-[#102A43]"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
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
