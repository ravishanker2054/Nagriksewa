import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Check,
  Edit3,
  FileText,
  Globe,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  ThumbsUp,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { parseJsonResponse } from '../lib/api';
import { getSafeUrl } from '../lib/media';
import { RichMediaViewer } from './RichMediaViewer';
import { SafeImage } from './SafeImage';
import { MessageComposerModal, type MessageRecipient } from './MessageComposerModal';
import type { CommunityPostItem } from './CommunityFeedSection';

export interface BatchGroupMemberItem {
  id: number;
  uid: string;
  fullName: string;
  avatarUrl: string;
  headline: string;
  officeName: string;
  occupationSummary: string;
  address: string;
  isPartnerFeatured: boolean;
  role: string;
  addedByUid: string;
  joinedAt: string;
}

export interface BatchGroupItem {
  id: number;
  slug: string;
  name: string;
  batchYear: string;
  organizationOrSchool: string;
  category: string;
  address: string;
  description: string;
  creatorUid: string;
  creatorName: string;
  creatorAvatarUrl: string;
  privacy: 'public' | 'friends' | string;
  isFeatured: boolean;
  isActive: boolean;
  memberCount: number;
  postsCount?: number;
  isMember: boolean;
  isOwner: boolean;
  members: BatchGroupMemberItem[];
  createdAt: string;
  updatedAt: string;
}

interface DirectoryPersonOption {
  uid: string;
  fullName: string;
  avatarUrl: string;
  headline: string;
  officeName: string;
  occupationSummary: string;
  address: string;
  isFriend: boolean;
  isPartnerFeatured: boolean;
}

const EMPTY_CREATE_FORM = {
  name: '',
  batchYear: '',
  organizationOrSchool: '',
  category: 'Batch & Society',
  address: '',
  description: '',
  privacy: 'public' as 'public' | 'friends',
};

interface BatchGroupsSectionProps {
  compact?: boolean;
  mineDefault?: boolean;
  onSelectProfileUid?: (uid: string) => void;
}

export function BatchGroupsSection({
  compact = false,
  mineDefault = false,
  onSelectProfileUid,
}: BatchGroupsSectionProps) {
  const { user, profile, authFetch } = useAuth();
  const { t } = useLanguage();

  const [groups, setGroups] = useState<BatchGroupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'occupational' | 'mine'>(
    mineDefault ? 'mine' : 'all'
  );

  const [peopleOptions, setPeopleOptions] = useState<DirectoryPersonOption[]>([]);
  const [peopleSearch, setPeopleSearch] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({ ...EMPTY_CREATE_FORM });
  const [selectedInitialUids, setSelectedInitialUids] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [activeGroup, setActiveGroup] = useState<BatchGroupItem | null>(null);
  const [modalTab, setModalTab] = useState<'posts' | 'members'>('posts');
  const [groupPosts, setGroupPosts] = useState<CommunityPostItem[]>([]);
  const [loadingGroupPosts, setLoadingGroupPosts] = useState(false);
  const [batchPostTitle, setBatchPostTitle] = useState('');
  const [batchPostContent, setBatchPostContent] = useState('');
  const [batchPostImageUrl, setBatchPostImageUrl] = useState('');
  const [batchPostVideoUrl, setBatchPostVideoUrl] = useState('');
  const [uploadingBatchMedia, setUploadingBatchMedia] = useState<'image' | 'video' | null>(null);
  const [publishingBatchPost, setPublishingBatchPost] = useState(false);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<number | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [submittingCommentId, setSubmittingCommentId] = useState<number | null>(null);

  const [editingGroup, setEditingGroup] = useState(false);
  const [editForm, setEditForm] = useState({ ...EMPTY_CREATE_FORM });
  const [memberAddSearch, setMemberAddSearch] = useState('');
  const [busyActionUid, setBusyActionUid] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [friendRequestSentUids, setFriendRequestSentUids] = useState<Record<string, boolean>>({});
  const [messageTarget, setMessageTarget] = useState<MessageRecipient | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/batch-groups');
      if (res.ok) {
        const data = await parseJsonResponse<{ groups?: BatchGroupItem[] }>(res);
        const list = Array.isArray(data?.groups) ? data.groups : [];
        setGroups(list);
        setActiveGroup((prev) => (prev ? list.find((g) => g.id === prev.id) || null : null));
      } else {
        setGroups([]);
      }
    } catch {
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  const loadPeopleDirectory = useCallback(async () => {
    if (!user) {
      setPeopleOptions([]);
      return;
    }
    try {
      const res = await authFetch('/api/batch-groups-people');
      if (res.ok) {
        const data = await parseJsonResponse<{ people?: DirectoryPersonOption[] }>(res);
        setPeopleOptions(Array.isArray(data?.people) ? data.people : []);
      }
    } catch {
      setPeopleOptions([]);
    }
  }, [user, authFetch]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups, user?.uid]);

  useEffect(() => {
    loadPeopleDirectory();
  }, [loadPeopleDirectory]);

  const loadGroupPosts = useCallback(
    async (groupId: number) => {
      setLoadingGroupPosts(true);
      try {
        const res = await authFetch(`/api/community/feed?batchGroupId=${groupId}&limit=40`);
        if (res.ok) {
          const data = await parseJsonResponse<{ posts?: CommunityPostItem[] }>(res);
          setGroupPosts(Array.isArray(data?.posts) ? data.posts : []);
        } else {
          setGroupPosts([]);
        }
      } catch {
        setGroupPosts([]);
      } finally {
        setLoadingGroupPosts(false);
      }
    },
    [authFetch]
  );

  useEffect(() => {
    if (activeGroup?.id) {
      loadGroupPosts(activeGroup.id);
    } else {
      setGroupPosts([]);
      setBatchPostTitle('');
      setBatchPostContent('');
      setBatchPostImageUrl('');
      setBatchPostVideoUrl('');
      setOpenCommentsPostId(null);
    }
  }, [activeGroup?.id, loadGroupPosts]);

  const isOccupationalGroup = (g: BatchGroupItem) =>
    (g.category || '').startsWith('Occupation:') ||
    /occupation|employee|business|student|technical|health|legal|profession/i.test(g.category || '');

  const displayedGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return groups.filter((g) => {
      if (scopeFilter === 'occupational' && !isOccupationalGroup(g)) {
        return false;
      }
      if (scopeFilter === 'mine' && user && !g.isMember && g.creatorUid !== user.uid) {
        return false;
      }
      if (!q) return true;
      const memberText = g.members
        .map((m) => `${m.fullName} ${m.officeName} ${m.address}`)
        .join(' ');
      return `${g.name} ${g.batchYear} ${g.organizationOrSchool} ${g.category} ${g.address} ${g.description} ${g.creatorName} ${memberText}`
        .toLowerCase()
        .includes(q);
    });
  }, [groups, scopeFilter, searchQuery, user]);

  const filteredInitialPeople = useMemo(() => {
    const q = peopleSearch.trim().toLowerCase();
    const base = peopleOptions;
    if (!q) return base.slice(0, 18);
    return base
      .filter((p) =>
        `${p.fullName} ${p.officeName} ${p.occupationSummary} ${p.address} ${p.headline}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 24);
  }, [peopleOptions, peopleSearch]);

  const filteredModalAddPeople = useMemo(() => {
    if (!activeGroup) return [];
    const existingSet = new Set(activeGroup.members.map((m) => m.uid));
    const q = memberAddSearch.trim().toLowerCase();
    return peopleOptions
      .filter((p) => !existingSet.has(p.uid))
      .filter((p) =>
        !q
          ? true
          : `${p.fullName} ${p.officeName} ${p.occupationSummary} ${p.address} ${p.headline}`
              .toLowerCase()
              .includes(q)
      )
      .slice(0, 20);
  }, [activeGroup, peopleOptions, memberAddSearch]);

  const toggleInitialUid = (uid: string) => {
    setSelectedInitialUids((prev) =>
      prev.includes(uid) ? prev.filter((item) => item !== uid) : [...prev, uid]
    );
  };

  const handleCreateBatchGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    setStatusMsg(null);
    if (createForm.name.trim().length < 2) {
      setErrorMsg(t('Please enter a batch group name.', 'कृपया ब्याच समूहको नाम लेख्नुहोस्।'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/batch-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...createForm,
          memberUids: selectedInitialUids,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || t('Unable to create batch group.', 'ब्याच समूह सिर्जना गर्न सकिएन।'));
        return;
      }
      setCreateForm({ ...EMPTY_CREATE_FORM });
      setSelectedInitialUids([]);
      setPeopleSearch('');
      setShowCreateForm(false);
      await loadGroups();
      if (data.group) {
        setActiveGroup(data.group);
        setModalTab('posts');
      }
      setStatusMsg(
        t(
          'Batch group created! You can now add or invite more friends anytime.',
          'ब्याच समूह सिर्जना भयो! अब तपाईं जुनसुकै बेला थप साथीहरू थप्न सक्नुहुन्छ।'
        )
      );
    } catch {
      setErrorMsg(t('Network error while creating batch group.', 'नेटवर्क त्रुटि भयो।'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinBatchGroup = async (group: BatchGroupItem) => {
    if (!user) return;
    setErrorMsg(null);
    setBusyActionUid(`join:${group.id}`);
    try {
      const res = await authFetch(`/api/batch-groups/${group.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberUid: user.uid }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || t('Unable to join batch group.', 'ब्याच समूहमा जोडिन सकिएन।'));
        return;
      }
      await loadGroups();
      setStatusMsg(t(`Joined "${group.name}"!`, `"${group.name}" ब्याचमा जोडिनुभयो!`));
    } finally {
      setBusyActionUid(null);
    }
  };

  const handleAddMemberToGroup = async (groupId: number, memberUid: string) => {
    if (!user) return;
    setErrorMsg(null);
    setBusyActionUid(memberUid);
    try {
      const res = await authFetch(`/api/batch-groups/${groupId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberUid }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || t('Unable to add friend to batch.', 'ब्याचमा थप्न सकिएन।'));
        return;
      }
      await loadGroups();
      setStatusMsg(t('Added to batch group!', 'ब्याच समूहमा थपियो!'));
    } finally {
      setBusyActionUid(null);
    }
  };

  const handleRemoveMember = async (groupId: number, memberUid: string) => {
    if (!user) return;
    setErrorMsg(null);
    setBusyActionUid(memberUid);
    try {
      const res = await authFetch(
        `/api/batch-groups/${groupId}/members/${encodeURIComponent(memberUid)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        await loadGroups();
        setStatusMsg(
          memberUid === user.uid
            ? t('You left the batch group.', 'तपाईं ब्याच समूहबाट बाहिरिनुभयो।')
            : t('Member removed from batch group.', 'सदस्य ब्याच समूहबाट हटाइयो।')
        );
      }
    } finally {
      setBusyActionUid(null);
    }
  };

  const handleSaveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await authFetch(`/api/batch-groups/${activeGroup.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || t('Update failed.', 'अपडेट असफल भयो।'));
        return;
      }
      setEditingGroup(false);
      await loadGroups();
      setStatusMsg(t('Batch group updated.', 'ब्याच समूह अद्यावधिक भयो।'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGroup = async (groupId: number) => {
    setErrorMsg(null);
    const res = await authFetch(`/api/batch-groups/${groupId}`, { method: 'DELETE' });
    if (res.ok) {
      setConfirmDeleteId(null);
      if (activeGroup?.id === groupId) setActiveGroup(null);
      await loadGroups();
      setStatusMsg(t('Batch group deleted.', 'ब्याच समूह हटाइयो।'));
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || t('Could not delete batch group.', 'ब्याच समूह हटाउन सकिएन।'));
    }
  };

  const handleSendFriendRequest = async (targetUid: string) => {
    if (!user) return;
    const res = await authFetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetUid }),
    });
    if (res.ok) {
      setFriendRequestSentUids((prev) => ({ ...prev, [targetUid]: true }));
      setStatusMsg(t('Friend request sent!', 'साथी अनुरोध पठाइयो!'));
    }
  };

  const handleUploadBatchMedia = async (kind: 'image' | 'video', file?: File) => {
    if (!file || !user) return;
    setUploadingBatchMedia(kind);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed.');
      if (kind === 'image') setBatchPostImageUrl(data.url);
      else setBatchPostVideoUrl(data.url);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('Upload failed.', 'अपलोड असफल भयो।'));
    } finally {
      setUploadingBatchMedia(null);
    }
  };

  const handlePublishBatchPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeGroup) return;
    setPublishingBatchPost(true);
    setErrorMsg(null);
    try {
      const postType = batchPostVideoUrl.trim()
        ? 'video'
        : batchPostImageUrl.trim()
        ? 'photo'
        : 'guide';
      const res = await authFetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postType,
          title: batchPostTitle.trim(),
          content: batchPostContent.trim(),
          topic: activeGroup.category || 'General',
          location: activeGroup.address || '',
          audience: activeGroup.privacy === 'friends' ? 'friends' : 'public',
          batchGroupId: activeGroup.id,
          imageUrl: batchPostImageUrl.trim(),
          videoUrl: batchPostVideoUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || t('Unable to publish batch post.', 'ब्याच पोस्ट प्रकाशन गर्न सकिएन।'));
        return;
      }
      setBatchPostTitle('');
      setBatchPostContent('');
      setBatchPostImageUrl('');
      setBatchPostVideoUrl('');
      await Promise.all([loadGroupPosts(activeGroup.id), loadGroups()]);
      setStatusMsg(t('Posted to batch group!', 'ब्याच समूहमा पोस्ट प्रकाशित भयो!'));
    } finally {
      setPublishingBatchPost(false);
    }
  };

  const handleToggleGroupPostLike = async (postId: number) => {
    if (!user) return;
    const res = await authFetch(`/api/community/posts/${postId}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setGroupPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isLikedByMe: data.liked, likesCount: data.likesCount } : p))
      );
    }
  };

  const handleSubmitGroupComment = async (postId: number) => {
    if (!user) return;
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    setSubmittingCommentId(postId);
    try {
      const res = await authFetch(`/api/community/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, isMentorReply: Boolean(profile?.isMentor) }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
        setGroupPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, data.comment] } : p))
        );
      }
    } finally {
      setSubmittingCommentId(null);
    }
  };

  const handleDeleteGroupPost = async (postId: number) => {
    if (!activeGroup) return;
    const res = await authFetch(`/api/community/posts/${postId}`, { method: 'DELETE' });
    if (res.ok) {
      setGroupPosts((prev) => prev.filter((p) => p.id !== postId));
      loadGroups();
    }
  };

  const isAdminUser = profile?.role === 'super_admin' || profile?.role === 'admin';

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div
        className={`bg-white border-2 border-[#D4E4F8] rounded-3xl shadow-sm ${
          compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#0066FF]">
              <Sparkles className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
              <span>{t('Society & Alumni Batch Groups', 'समाज तथा ब्याच समूहहरू')}</span>
            </div>
            <h2 className="font-display font-black text-xl sm:text-2xl text-[#0B2D6B]">
              {t('Create Your Batch Group & Add Friends', 'आफ्नो ब्याच समूह बनाउनुहोस् र साथी थप्नुहोस्')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              {t(
                'Build a society or batch of any name (school, college, office, ward, or study group) and add friends directly by batch.',
                'विद्यालय, कलेज, कार्यालय, वडा वा कुनै पनि नामको ब्याच समूह बनाउनुहोस् र साथीहरूलाई सिधै ब्याचमा थप्नुहोस्।'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#0B2D6B] via-[#155EEF] to-[#0066FF] hover:brightness-105 text-white font-black text-sm shadow-md transition-all"
              >
                {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>
                  {showCreateForm
                    ? t('Close Form', 'बन्द गर्नुहोस्')
                    : t('Create Batch Group', 'ब्याच समूह बनाउनुहोस्')}
                </span>
              </button>
            ) : (
              <Link
                to="/login"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-black text-sm shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>{t('Sign In to Create Batch', 'ब्याच बनाउन लगइन गर्नुहोस्')}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#0B2D6B] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'Search batch group by name, school/org, year, address, or member...',
                'ब्याच नाम, संस्था/स्कुल, वर्ष, ठेगाना वा साथीको नामले खोज्नुहोस्...'
              )}
              className="w-full bg-[#F4F8FF] border border-[#D4E4F8] focus:border-[#1877F2] focus:bg-white rounded-xl pl-10 pr-4 py-2.5 text-sm font-semibold text-[#0B224B] focus:outline-none"
            />
          </div>

          <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#F4F8FF] p-1 rounded-xl border border-[#D4E4F8] shrink-0">
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-black transition-colors ${
                scopeFilter === 'all'
                  ? 'bg-[#0B2D6B] text-white shadow-xs'
                  : 'text-[#0B2D6B] hover:bg-white'
              }`}
            >
              {t('All Batches', 'सबै ब्याच')} ({groups.length})
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('occupational')}
              className={`px-3.5 py-2 rounded-lg text-xs font-black transition-colors ${
                scopeFilter === 'occupational'
                  ? 'bg-[#159447] text-white shadow-xs'
                  : 'text-[#159447] hover:bg-white'
              }`}
            >
              {t('Occupational', 'पेशागत ब्याच')} ({groups.filter(isOccupationalGroup).length})
            </button>
            {user && (
              <button
                type="button"
                onClick={() => setScopeFilter('mine')}
                className={`px-3.5 py-2 rounded-lg text-xs font-black transition-colors ${
                  scopeFilter === 'mine'
                    ? 'bg-[#0B2D6B] text-white shadow-xs'
                    : 'text-[#0B2D6B] hover:bg-white'
                }`}
              >
                {t('My Batches', 'मेरो ब्याच')} (
                {groups.filter((g) => g.isMember || g.creatorUid === user.uid).length})
              </button>
            )}
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 bg-emerald-50 border-2 border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-50 border-2 border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create Batch Group Form */}
      {showCreateForm && user && (
        <form
          onSubmit={handleCreateBatchGroup}
          className="bg-white border-2 border-[#1877F2]/40 rounded-3xl p-5 sm:p-6 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display font-black text-lg text-[#0B2D6B]">
                {t('Create a New Batch Group or Society', 'नयाँ ब्याच समूह वा समाज सिर्जना गर्नुहोस्')}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {t(
                  'Give your batch any custom name and add friends immediately below.',
                  'आफूले चाहेको कुनै पनि नाम राख्नुहोस् र तल साथीहरू छान्नुहोस्।'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                {t('Batch Group Name *', 'ब्याच समूहको नाम *')}
              </label>
              <input
                required
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                placeholder={t('e.g. SLC 2070 Batch, TU CSIT, Ward 4 Society', 'उदा: एसईई २०७५ ब्याच, टियू समूह')}
                className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#1877F2] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B224B]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                {t('Organization / School / Office', 'संस्था / विद्यालय / कार्यालय')}
              </label>
              <input
                value={createForm.organizationOrSchool}
                onChange={(e) => setCreateForm({ ...createForm, organizationOrSchool: e.target.value })}
                placeholder={t('e.g. Tribhuvan University, Ward Office...', 'उदा: विद्यालय वा कार्यालयको नाम')}
                className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#1877F2] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B224B]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                {t('Batch Year / Code', 'ब्याच वर्ष / कोड')}
              </label>
              <input
                value={createForm.batchYear}
                onChange={(e) => setCreateForm({ ...createForm, batchYear: e.target.value })}
                placeholder={t('e.g. 2078 BS / 2024', 'उदा: २०८० / 2024')}
                className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#1877F2] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B224B]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                {t('Category', 'समूह प्रकार')}
              </label>
              <select
                value={createForm.category}
                onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#0B2D6B]"
              >
                <option value="Batch & Society">{t('Batch & Society', 'ब्याच र समाज')}</option>
                <option value="Occupation: Employee">{t('Occupation: Employee & Civil Service', 'पेशा: कर्मचारी तथा निजामती')}</option>
                <option value="Occupation: Businessman">{t('Occupation: Business & Entrepreneurs', 'पेशा: व्यापारी तथा व्यवसायी')}</option>
                <option value="Occupation: Student">{t('Occupation: Students & Scholars', 'पेशा: विद्यार्थी तथा क्याम्पस')}</option>
                <option value="Occupation: Technical & IT">{t('Occupation: Engineers & IT Professionals', 'पेशा: इन्जिनियर तथा प्राविधिक')}</option>
                <option value="Occupation: Healthcare">{t('Occupation: Healthcare & Medical', 'पेशा: स्वास्थ्य तथा चिकित्सा')}</option>
                <option value="Occupation: Legal & Finance">{t('Occupation: Legal, Banking & Tax', 'पेशा: कानुन, बैंकिङ तथा कर')}</option>
                <option value="School / College Batch">{t('School / College Batch', 'विद्यालय / कलेज ब्याच')}</option>
                <option value="Ward / Community Society">{t('Ward / Community Society', 'वडा / टोल समाज')}</option>
                <option value="Office / Profession">{t('Office / Profession', 'कार्यालय / पेशागत समूह')}</option>
                <option value="Study / Exam Group">{t('Study / Exam Group', 'अध्ययन / लोकसेवा समूह')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                {t('Address / City', 'ठेगाना / शहर')}
              </label>
              <input
                value={createForm.address}
                onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                placeholder={t('e.g. Malangwa, Sarlahi or Kathmandu', 'उदा: मलंगवा, सर्लाही वा काठमाडौं')}
                className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#1877F2] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B224B]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                {t('Visibility', 'गोपनीयता')}
              </label>
              <select
                value={createForm.privacy}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    privacy: e.target.value === 'friends' ? 'friends' : 'public',
                  })
                }
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#0B2D6B]"
              >
                <option value="public">{t('Public Society (Anyone can join)', 'सार्वजनिक (सबैले देख्ने)')}</option>
                <option value="friends">{t('Friends & Members Only', 'साथी र सदस्य मात्र')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
              {t('About This Batch / Society', 'ब्याच समूहको विवरण')}
            </label>
            <textarea
              rows={2}
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder={t(
                'Purpose of your batch group, reunion plans, or community support...',
                'ब्याच समूहको उद्देश्य वा परिचय लेख्नुहोस्...'
              )}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#1877F2] rounded-xl px-3.5 py-2 text-sm text-[#0B224B]"
            />
          </div>

          {/* Quick Add Friends & Batchmates */}
          <div className="bg-[#F7FAFF] border border-[#D4E4F8] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-[#0B2D6B] flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#159447]" />
                <span>
                  {t(
                    `Add Friends to This Batch (${selectedInitialUids.length} selected)`,
                    `यस ब्याचमा साथीहरू थप्नुहोस् (${selectedInitialUids.length} छानिएको)`
                  )}
                </span>
              </div>
              <input
                type="search"
                value={peopleSearch}
                onChange={(e) => setPeopleSearch(e.target.value)}
                placeholder={t('Filter friends by name, office, address...', 'नाम, कार्यालय वा ठेगानाले खोज्नुहोस्...')}
                className="w-full sm:w-64 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold"
              />
            </div>

            {filteredInitialPeople.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t('No matching members found yet. You can add members after creating the batch.', 'कुनै मिल्दो सदस्य फेला परेन।')}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                {filteredInitialPeople.map((person) => {
                  const selected = selectedInitialUids.includes(person.uid);
                  return (
                    <button
                      key={person.uid}
                      type="button"
                      onClick={() => toggleInitialUid(person.uid)}
                      className={`p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                        selected
                          ? 'bg-[#E7F3FF] border-[#1877F2] shadow-xs'
                          : 'bg-white border-slate-200 hover:border-[#1877F2]/60'
                      }`}
                    >
                      {getSafeUrl(person.avatarUrl) ? (
                        <SafeImage
                          src={getSafeUrl(person.avatarUrl)}
                          alt={person.fullName}
                          className="w-9 h-9 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#0B2D6B] text-[#FACC15] text-xs font-black flex items-center justify-center shrink-0">
                          {person.fullName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-[#0B2D6B] truncate flex items-center gap-1">
                          <span className="truncate">{person.fullName}</span>
                          {person.isFriend && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                              {t('Friend', 'साथी')}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {person.officeName || person.address || person.headline}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          selected ? 'bg-[#1877F2] text-white' : 'border border-slate-300'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B2D6B]"
            >
              {t('Cancel', 'रद्द गर्नुहोस्')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-sm shadow-sm disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{submitting ? t('Creating...', 'बन्दैछ...') : t('Create Batch Group', 'ब्याच समूह बनाउनुहोस्')}</span>
            </button>
          </div>
        </form>
      )}

      {/* Batch Groups Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : displayedGroups.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-sm">
          <Users className="w-10 h-10 text-[#1877F2] mx-auto opacity-80" />
          <p className="font-display font-black text-lg text-[#0B2D6B]">
            {searchQuery
              ? t('No batch groups matched your search.', 'तपाईंको खोज अनुसार कुनै ब्याच समूह फेला परेन।')
              : t('No batch groups created yet. Be the first to start your batch!', 'अहिलेसम्म कुनै ब्याच समूह बनेको छैन। पहिलो ब्याच सुरु गर्नुहोस्!')}
          </p>
          {user && !showCreateForm && (
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2D6B] text-white font-black text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{t('Create First Batch Group', 'पहिलो ब्याच समूह बनाउनुहोस्')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-2'} gap-4`}>
          {displayedGroups.map((grp) => (
            <article
              key={grp.id}
              className={`bg-white border-2 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-md transition-all ${
                grp.isFeatured ? 'border-[#F5B82E]' : 'border-slate-200 hover:border-[#1877F2]'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EBF4FF] text-[#0B2D6B] text-[11px] font-black">
                        {grp.privacy === 'friends' ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Globe className="w-3 h-3 text-[#159447]" />
                        )}
                        <span>{grp.category || t('Batch & Society', 'ब्याच र समाज')}</span>
                      </span>
                      {grp.batchYear && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] text-[11px] font-black">
                          <Calendar className="w-3 h-3" />
                          <span>{grp.batchYear}</span>
                        </span>
                      )}
                      {grp.isFeatured && (
                        <span className="px-2 py-0.5 rounded-md bg-[#0B2D6B] text-[#FACC15] text-[10px] font-black uppercase">
                          {t('Featured', 'विशेष')}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display font-black text-lg text-[#0B2D6B] leading-snug">
                      {grp.name}
                    </h3>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#F0F6FF] border border-[#D4E4F8] text-[#0B2D6B] font-mono-tabular text-[11px] font-black">
                      {grp.memberCount} {t('members', 'सदस्य')}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#E8F5EE] border border-[#159447]/20 text-[#159447] font-mono-tabular text-[11px] font-black">
                      {grp.postsCount || 0} {t('posts', 'पोस्ट')}
                    </span>
                  </div>
                </div>

                {(grp.organizationOrSchool || grp.address) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-slate-600">
                    {grp.organizationOrSchool && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <Building2 className="w-3.5 h-3.5 text-[#159447] shrink-0" />
                        <span className="truncate">{grp.organizationOrSchool}</span>
                      </span>
                    )}
                    {grp.address && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                        <span className="truncate">{grp.address}</span>
                      </span>
                    )}
                  </div>
                )}

                {grp.description && (
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{grp.description}</p>
                )}

                {/* Member Avatars Preview */}
                {grp.members.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex -space-x-2 overflow-hidden">
                      {grp.members.slice(0, 5).map((m) =>
                        getSafeUrl(m.avatarUrl) ? (
                          <img
                            key={m.uid}
                            src={getSafeUrl(m.avatarUrl)}
                            alt={m.fullName}
                            className="w-7 h-7 rounded-full object-cover ring-2 ring-white"
                          />
                        ) : (
                          <div
                            key={m.uid}
                            className="w-7 h-7 rounded-full bg-[#0B2D6B] text-[#FACC15] text-[10px] font-black flex items-center justify-center ring-2 ring-white"
                          >
                            {m.fullName.slice(0, 2).toUpperCase()}
                          </div>
                        )
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 truncate">
                      {grp.members
                        .slice(0, 3)
                        .map((m) => m.fullName.split(' ')[0])
                        .join(', ')}
                      {grp.members.length > 3 ? ` +${grp.members.length - 3}` : ''}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setActiveGroup(grp);
                    setModalTab('posts');
                    setEditingGroup(false);
                    setMemberAddSearch('');
                  }}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-black text-xs sm:text-sm transition-colors"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('Batch Posts & Chat', 'पोस्ट र सदस्य')}</span>
                </button>

                {user ? (
                  grp.isMember ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveGroup(grp);
                        setModalTab('members');
                        setEditingGroup(false);
                        setMemberAddSearch('');
                      }}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F5EE] text-[#159447] border border-[#159447]/30 font-black text-xs sm:text-sm"
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {grp.isOwner ? t('Manage Batch', 'व्यवस्थापन') : t('Add Friends', 'साथी थप्नुहोस्')}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyActionUid === `join:${grp.id}`}
                      onClick={() => handleJoinBatchGroup(grp)}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-black text-xs sm:text-sm transition-colors"
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span className="truncate">{t('Join Batch', 'ब्याचमा जोडिनुहोस्')}</span>
                    </button>
                  )
                ) : (
                  <Link
                    to="/login"
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EBF4FF] hover:bg-[#DCEBFF] text-[#0B2D6B] font-black text-xs sm:text-sm"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t('Sign In to Join', 'जोडिन लगइन')}</span>
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Batch Group Detail & Add Friends Modal */}
      {activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-[#05183C]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border-2 border-[#1877F2]/40 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EBF4FF] text-[#0B2D6B] text-xs font-black">
                    {activeGroup.category}
                  </span>
                  {activeGroup.batchYear && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-black">
                      {activeGroup.batchYear}
                    </span>
                  )}
                  <span className="text-xs font-bold text-slate-500">
                    {t(`Created by ${activeGroup.creatorName}`, `${activeGroup.creatorName} द्वारा निर्मित`)}
                  </span>
                </div>
                <h3 className="font-display font-black text-2xl text-[#0B2D6B]">
                  {activeGroup.name}
                </h3>
                {(activeGroup.organizationOrSchool || activeGroup.address) && (
                  <p className="text-xs sm:text-sm font-bold text-slate-600">
                    {[activeGroup.organizationOrSchool, activeGroup.address].filter(Boolean).join(' · ')}
                  </p>
                )}
                {activeGroup.description && (
                  <p className="text-xs sm:text-sm text-slate-600 pt-1">{activeGroup.description}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveGroup(null);
                  setEditingGroup(false);
                  setConfirmDeleteId(null);
                }}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalTab('posts')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black inline-flex items-center gap-1.5 transition-colors ${
                      modalTab === 'posts'
                        ? 'bg-[#0B2D6B] text-[#FACC15] shadow-sm'
                        : 'bg-[#F4F8FF] text-[#0B2D6B] border border-[#D4E4F8] hover:bg-[#EBF4FF]'
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>{t(`Batch Posts (${groupPosts.length})`, `ब्याच पोस्ट (${groupPosts.length})`)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalTab('members')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black inline-flex items-center gap-1.5 transition-colors ${
                      modalTab === 'members'
                        ? 'bg-[#0B2D6B] text-[#FACC15] shadow-sm'
                        : 'bg-[#F4F8FF] text-[#0B2D6B] border border-[#D4E4F8] hover:bg-[#EBF4FF]'
                    }`}
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <span>{t(`Members & Add Friends (${activeGroup.members.length})`, `सदस्य र साथीहरू (${activeGroup.members.length})`)}</span>
                  </button>
                </div>

            {modalTab === 'posts' && (
              <div className="space-y-4">
                {user ? (
                  activeGroup.isMember || activeGroup.isOwner || isAdminUser || activeGroup.privacy === 'public' ? (
                    <form
                      onSubmit={handlePublishBatchPost}
                      className="bg-[#F4F8FF] border border-[#C9DDF8] rounded-2xl p-4 space-y-3"
                    >
                      <div className="text-xs font-black uppercase tracking-wider text-[#0B2D6B]">
                        {t(`Write Post inside "${activeGroup.name}"`, `"${activeGroup.name}" ब्याचमा पोस्ट लेख्नुहोस्`)}
                      </div>
                      <input
                        type="text"
                        value={batchPostTitle}
                        onChange={(e) => setBatchPostTitle(e.target.value)}
                        placeholder={t('Title (optional)...', 'शीर्षक (ऐच्छिक)...')}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold text-[#0B2D6B]"
                      />
                      <textarea
                        rows={2}
                        value={batchPostContent}
                        onChange={(e) => setBatchPostContent(e.target.value)}
                        placeholder={t(
                          'Share updates, announcements, or notes with your batchmates...',
                          'आफ्ना ब्याचका साथीहरूसँग जानकारी, सूचना वा अनुभव साझा गर्नुहोस्...'
                        )}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-[#0B2D6B]"
                      />
                      {(batchPostImageUrl || batchPostVideoUrl) && (
                        <div className="space-y-2">
                          <RichMediaViewer imageUrl={batchPostImageUrl} videoUrl={batchPostVideoUrl} compact />
                          <div className="flex flex-wrap items-center gap-3">
                            {batchPostImageUrl && (
                              <button
                                type="button"
                                onClick={() => setBatchPostImageUrl('')}
                                className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('Remove Photo', 'फोटो हटाउनुहोस्')}</span>
                              </button>
                            )}
                            {batchPostVideoUrl && (
                              <button
                                type="button"
                                onClick={() => setBatchPostVideoUrl('')}
                                className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('Remove Video', 'भिडियो हटाउनुहोस्')}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#159447] text-xs font-bold text-[#0B2D6B] cursor-pointer">
                            <ImageIcon className="w-4 h-4 text-[#159447]" />
                            <span>
                              {uploadingBatchMedia === 'image'
                                ? t('Uploading...', 'अपलोड हुँदै...')
                                : batchPostImageUrl
                                  ? t('Change Photo', 'फोटो बदल्नुहोस्')
                                  : t('Photo', 'फोटो')}
                            </span>
                            <input
                              type="file"
                              accept="image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff,.svg"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.currentTarget.value = '';
                                handleUploadBatchMedia('image', file);
                              }}
                            />
                          </label>
                          <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#EA580C] text-xs font-bold text-[#0B2D6B] cursor-pointer">
                            <Video className="w-4 h-4 text-[#EA580C]" />
                            <span>
                              {uploadingBatchMedia === 'video'
                                ? t('Uploading...', 'अपलोड हुँदै...')
                                : batchPostVideoUrl
                                  ? t('Change Video', 'भिडियो बदल्नुहोस्')
                                  : t('Video', 'भिडियो')}
                            </span>
                            <input
                              type="file"
                              accept="video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.3gp,.3g2,.ogv,.ogg,.mpeg,.mpg,.flv,.wmv,.ts"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.currentTarget.value = '';
                                handleUploadBatchMedia('video', file);
                              }}
                            />
                          </label>
                        </div>
                        <button
                          type="submit"
                          disabled={publishingBatchPost}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-black disabled:opacity-60"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{publishingBatchPost ? t('Posting...', 'पोस्ट हुँदै...') : t('Post to Batch', 'ब्याचमा पोस्ट गर्नुहोस्')}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="bg-[#F4F8FF] border border-[#C9DDF8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm font-bold text-[#0B2D6B]">
                        {t('Join this batch group to publish posts and interact with batchmates.', 'पोस्ट लेख्न र साथीहरूसँग जोडिन यस ब्याच समूहमा जोडिनुहोस्।')}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleJoinBatchGroup(activeGroup)}
                        className="px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-black"
                      >
                        {t('Join Batch to Post', 'पोस्ट गर्न जोडिनुहोस्')}
                      </button>
                    </div>
                  )
                ) : (
                  <div className="bg-[#F4F8FF] border border-[#C9DDF8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm font-bold text-[#0B2D6B]">
                      {t('Sign in to post inside this batch or message batchmates directly.', 'ब्याचमा पोस्ट गर्न र साथीहरूलाई सिधै सन्देश पठाउन लगइन गर्नुहोस्।')}
                    </p>
                    <Link to="/login" className="px-4 py-2 rounded-xl bg-[#0B2D6B] text-white text-xs font-black">
                      {t('Sign In', 'लगइन')}
                    </Link>
                  </div>
                )}

                {loadingGroupPosts ? (
                  <div className="py-8 text-center text-xs font-bold text-slate-500">
                    {t('Loading batch posts...', 'ब्याच पोस्ट लोड हुँदैछ...')}
                  </div>
                ) : groupPosts.length === 0 ? (
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 text-center text-xs sm:text-sm text-slate-500 font-semibold">
                    {t('No posts in this batch group yet. Be the first to post an update!', 'यस ब्याच समूहमा अहिलेसम्म कुनै पोस्ट छैन। पहिलो पोस्ट लेख्नुहोस्!')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {groupPosts.map((gp) => {
                      const isSelfAuthor = Boolean(user?.uid && user.uid === gp.authorUid);
                      const canDel = Boolean(user && (isSelfAuthor || activeGroup.isOwner || isAdminUser));
                      const openComments = openCommentsPostId === gp.id;
                      return (
                        <article key={gp.id} className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                          <div className="flex items-start gap-2.5">
                            {getSafeUrl(gp.authorAvatarUrl) ? (
                              <img
                                src={getSafeUrl(gp.authorAvatarUrl)}
                                alt={gp.authorName}
                                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-[#0B2D6B] text-[#FACC15] text-xs font-black flex items-center justify-center shrink-0">
                                {(gp.authorName || 'NS').slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-display font-black text-sm text-[#0B2D6B] leading-snug">
                                  {gp.authorName}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {!isSelfAuthor && user && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMessageTarget({
                                          uid: gp.authorUid,
                                          fullName: gp.authorName,
                                          headline: gp.authorOfficeName || gp.authorHeadline,
                                          avatarUrl: gp.authorAvatarUrl,
                                          isPartnerFeatured: gp.authorIsPartnerFeatured,
                                          contextType: 'batch_post',
                                          contextId: String(gp.id),
                                        })
                                      }
                                      className="h-7 px-2.5 rounded-lg bg-[#EBF4FF] hover:bg-[#DCEBFF] text-[#1877F2] text-xs font-bold inline-flex items-center gap-1"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" />
                                      <span>{t('Message', 'सन्देश')}</span>
                                    </button>
                                  )}
                                  {canDel && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteGroupPost(gp.id)}
                                      className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                                      aria-label="Delete post"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-500 font-semibold">
                                {new Date(gp.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {gp.topic}
                              </div>
                            </div>
                          </div>

                          {gp.title && <h4 className="font-display font-black text-sm text-[#0B2D6B]">{gp.title}</h4>}
                          {gp.content?.trim() && (
                            <p className="text-sm text-[#102A43] whitespace-pre-line leading-relaxed">{gp.content}</p>
                          )}
                          {(gp.imageUrl || gp.videoUrl) && (
                            <RichMediaViewer imageUrl={gp.imageUrl} videoUrl={gp.videoUrl} alt={gp.title || gp.authorName} compact />
                          )}

                          <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleGroupPostLike(gp.id)}
                              className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                                gp.isLikedByMe ? 'bg-[#E7F3FF] text-[#1877F2]' : 'bg-white border border-slate-200 text-slate-600'
                              }`}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                              <span>{gp.likesCount}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenCommentsPostId((cur) => (cur === gp.id ? null : gp.id))}
                              className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-bold inline-flex items-center gap-1"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>{gp.comments.length} {t('Comments', 'प्रतिक्रिया')}</span>
                            </button>
                          </div>

                          {openComments && (
                            <div className="pt-2 space-y-2">
                              {gp.comments.map((cm) => (
                                <div key={cm.id} className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs">
                                  <span className="font-bold text-[#0B2D6B]">{cm.authorName}: </span>
                                  <span className="text-slate-700">{cm.content}</span>
                                </div>
                              ))}
                              {user && (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={commentDrafts[gp.id] || ''}
                                    onChange={(e) => setCommentDrafts((p) => ({ ...p, [gp.id]: e.target.value }))}
                                    placeholder={t('Write a comment...', 'प्रतिक्रिया लेख्नुहोस्...')}
                                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs"
                                  />
                                  <button
                                    type="button"
                                    disabled={submittingCommentId === gp.id}
                                    onClick={() => handleSubmitGroupComment(gp.id)}
                                    className="px-3 py-1.5 rounded-xl bg-[#1877F2] text-white text-xs font-bold"
                                  >
                                    {t('Send', 'पठाउनुहोस्')}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {modalTab === 'members' && (
              <div className="space-y-4">
                {/* Owner / Admin Edit & Delete Controls */}
                {user && (activeGroup.isOwner || isAdminUser) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditForm({
                            name: activeGroup.name,
                            batchYear: activeGroup.batchYear,
                            organizationOrSchool: activeGroup.organizationOrSchool,
                            category: activeGroup.category,
                            address: activeGroup.address,
                            description: activeGroup.description,
                            privacy: activeGroup.privacy === 'friends' ? 'friends' : 'public',
                          });
                          setEditingGroup((v) => !v);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-[#1877F2] text-xs font-black text-[#0B2D6B]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{editingGroup ? t('Close Edit', 'सम्पादन बन्द') : t('Edit Batch Details', 'ब्याच सम्पादन')}</span>
                      </button>

                      {confirmDeleteId === activeGroup.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteGroup(activeGroup.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black"
                          >
                            {t('Confirm Delete', 'पक्का हटाउनुहोस्')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold"
                          >
                            {t('Cancel', 'रद्द')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(activeGroup.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-black"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t('Delete Batch', 'ब्याच हटाउनुहोस्')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {editingGroup && (
                  <form onSubmit={handleSaveEditGroup} className="bg-[#F4F8FF] border border-[#D4E4F8] rounded-2xl p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder={t('Batch Name *', 'ब्याच नाम *')}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
                      />
                      <input
                        value={editForm.organizationOrSchool}
                        onChange={(e) => setEditForm({ ...editForm, organizationOrSchool: e.target.value })}
                        placeholder={t('Organization / School', 'संस्था / विद्यालय')}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
                      />
                      <input
                        value={editForm.batchYear}
                        onChange={(e) => setEditForm({ ...editForm, batchYear: e.target.value })}
                        placeholder={t('Batch Year', 'ब्याच वर्ष')}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
                      />
                      <input
                        value={editForm.address}
                        onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                        placeholder={t('Address', 'ठेगाना')}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
                      />
                      <select
                        value={editForm.category}
                        onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-[#0B2D6B]"
                      >
                        <option value="Batch & Society">{t('Batch & Society', 'ब्याच र समाज')}</option>
                        <option value="Occupation: Employee">{t('Occupation: Employee & Civil Service', 'पेशा: कर्मचारी तथा निजामती')}</option>
                        <option value="Occupation: Businessman">{t('Occupation: Business & Entrepreneurs', 'पेशा: व्यापारी तथा व्यवसायी')}</option>
                        <option value="Occupation: Student">{t('Occupation: Students & Scholars', 'पेशा: विद्यार्थी तथा क्याम्पस')}</option>
                        <option value="Occupation: Technical & IT">{t('Occupation: Engineers & IT Professionals', 'पेशा: इन्जिनियर तथा प्राविधिक')}</option>
                        <option value="Occupation: Healthcare">{t('Occupation: Healthcare & Medical', 'पेशा: स्वास्थ्य तथा चिकित्सा')}</option>
                        <option value="Occupation: Legal & Finance">{t('Occupation: Legal, Banking & Tax', 'पेशा: कानुन, बैंकिङ तथा कर')}</option>
                        <option value="School / College Batch">{t('School / College Batch', 'विद्यालय / कलेज ब्याच')}</option>
                        <option value="Ward / Community Society">{t('Ward / Community Society', 'वडा / टोल समाज')}</option>
                        <option value="Office / Profession">{t('Office / Profession', 'कार्यालय / पेशागत समूह')}</option>
                        <option value="Study / Exam Group">{t('Study / Exam Group', 'अध्ययन / लोकसेवा समूह')}</option>
                      </select>
                      <select
                        value={editForm.privacy}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            privacy: e.target.value === 'friends' ? 'friends' : 'public',
                          })
                        }
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-[#0B2D6B]"
                      >
                        <option value="public">{t('Public Society', 'सार्वजनिक')}</option>
                        <option value="friends">{t('Friends & Members Only', 'साथी र सदस्य मात्र')}</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      placeholder={t('Description', 'विवरण')}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 rounded-xl bg-[#159447] text-white font-black text-xs"
                      >
                        {submitting ? t('Saving...', 'बचत हुँदै...') : t('Save Changes', 'परिवर्तन बचत गर्नुहोस्')}
                      </button>
                    </div>
                  </form>
                )}

            {/* Add Friends to This Batch */}
            {user && (activeGroup.isMember || activeGroup.isOwner || isAdminUser) && (
              <div className="bg-[#F4F8FF] border border-[#C9DDF8] rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display font-black text-sm text-[#0B2D6B] flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-[#159447]" />
                    <span>{t('Add Friends or Batchmates to This Group', 'यस ब्याचमा साथी वा सदस्य थप्नुहोस्')}</span>
                  </h4>
                  <input
                    type="search"
                    value={memberAddSearch}
                    onChange={(e) => setMemberAddSearch(e.target.value)}
                    placeholder={t('Search name, office, address...', 'नाम, कार्यालय वा ठेगाना खोज्नुहोस्...')}
                    className="w-full sm:w-64 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  />
                </div>

                {filteredModalAddPeople.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {t('All matching people are already in this batch group.', 'मिल्ने सबै व्यक्ति यस ब्याचमा पहिले नै छन्।')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {filteredModalAddPeople.map((p) => (
                      <div
                        key={p.uid}
                        className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {getSafeUrl(p.avatarUrl) ? (
                            <img
                              src={getSafeUrl(p.avatarUrl)}
                              alt={p.fullName}
                              className="w-9 h-9 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#0B2D6B] text-[#FACC15] text-xs font-black flex items-center justify-center shrink-0">
                              {p.fullName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-black text-[#0B2D6B] truncate flex items-center gap-1">
                              <span className="truncate">{p.fullName}</span>
                              {p.isFriend && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                                  {t('Friend', 'साथी')}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {p.officeName || p.address || p.headline}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busyActionUid === p.uid}
                          onClick={() => handleAddMemberToGroup(activeGroup.id, p.uid)}
                          className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-black shrink-0"
                        >
                          {busyActionUid === p.uid ? '...' : t('+ Add', '+ थप्नुहोस्')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Members List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-black text-base text-[#0B2D6B]">
                  {t(`Batch Members (${activeGroup.members.length})`, `ब्याच सदस्यहरू (${activeGroup.members.length})`)}
                </h4>
                {user && !activeGroup.isMember && (
                  <button
                    type="button"
                    onClick={() => handleJoinBatchGroup(activeGroup)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#1877F2] text-white text-xs font-black"
                  >
                    {t('Join This Batch', 'ब्याचमा जोडिनुहोस्')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeGroup.members.map((m) => {
                  const isSelf = user?.uid === m.uid;
                  const canRemove = user && (isSelf || activeGroup.isOwner || isAdminUser);
                  return (
                    <div
                      key={m.uid}
                      className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {getSafeUrl(m.avatarUrl) ? (
                          <img
                            src={getSafeUrl(m.avatarUrl)}
                            alt={m.fullName}
                            className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-[#0B2D6B] text-[#FACC15] text-sm font-black flex items-center justify-center shrink-0">
                            {m.fullName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          {onSelectProfileUid ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveGroup(null);
                                onSelectProfileUid(m.uid);
                              }}
                              className="text-sm font-black text-[#0B2D6B] hover:text-[#1877F2] truncate block text-left"
                            >
                              {m.fullName}
                            </button>
                          ) : (
                            <Link
                              to={`/partners/${encodeURIComponent(m.uid)}`}
                              onClick={() => setActiveGroup(null)}
                              className="text-sm font-black text-[#0B2D6B] hover:text-[#1877F2] truncate block"
                            >
                              {m.fullName}
                            </Link>
                          )}
                          <div className="text-[11px] text-slate-600 font-semibold truncate">
                            {m.officeName || m.occupationSummary || m.headline}
                          </div>
                          {m.address && (
                            <div className="text-[11px] text-slate-500 truncate">{m.address}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isSelf && user && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setMessageTarget({
                                  uid: m.uid,
                                  fullName: m.fullName,
                                  headline: m.officeName || m.headline,
                                  avatarUrl: m.avatarUrl,
                                  isPartnerFeatured: m.isPartnerFeatured,
                                  contextType: 'partner',
                                })
                              }
                              title={t('Message', 'सन्देश')}
                              className="p-2 rounded-xl bg-white border border-slate-200 hover:border-[#1877F2] text-[#1877F2]"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(friendRequestSentUids[m.uid])}
                              onClick={() => handleSendFriendRequest(m.uid)}
                              title={t('Add Friend', 'साथी थप्नुहोस्')}
                              className={`p-2 rounded-xl border ${
                                friendRequestSentUids[m.uid]
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-white border-slate-200 hover:border-[#159447] text-[#159447]'
                              }`}
                            >
                              {friendRequestSentUids[m.uid] ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                <UserPlus className="w-4 h-4" />
                              )}
                            </button>
                          </>
                        )}
                        {canRemove && m.role !== 'owner' && (
                          <button
                            type="button"
                            disabled={busyActionUid === m.uid}
                            onClick={() => handleRemoveMember(activeGroup.id, m.uid)}
                            title={isSelf ? t('Leave Batch', 'बाहिरिनुहोस्') : t('Remove', 'हटाउनुहोस्')}
                            className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
              </div>
            )}
          </div>
        </div>
      )}

      <MessageComposerModal
        open={Boolean(messageTarget)}
        onClose={() => setMessageTarget(null)}
        recipient={messageTarget}
      />
    </div>
  );
}
