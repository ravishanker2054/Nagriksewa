import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  ExternalLink,
  Image as ImageIcon,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Pencil,
  Pin,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useData, type NewsItem } from '../context/DataContext';
import { getSafeUrl } from '../lib/media';
import { parseJsonResponse } from '../lib/api';
import { getStaticCommunityPosts } from '../lib/staticBootstrap';
import { MessageComposerModal, type MessageRecipient } from './MessageComposerModal';
import { RichMediaViewer } from './RichMediaViewer';
import { SafeImage } from './SafeImage';

export interface CommunityComment {
  id: number;
  postId: number;
  authorUid: string;
  authorName: string;
  authorHeadline: string;
  authorIsMentor: boolean;
  authorAvatarUrl: string;
  content: string;
  isMentorReply: boolean;
  createdAt: string;
}

export interface CommunityPostItem {
  id: number;
  authorUid: string;
  authorName: string;
  authorHeadline: string;
  authorExpertise: string;
  authorPosition?: string;
  authorOfficeName?: string;
  authorOfficeAddress?: string;
  authorAddress?: string;
  authorIsPartnerFeatured?: boolean;
  authorIsMentor: boolean;
  authorAvatarUrl: string;
  authorRole: string;
  postType: string;
  title: string;
  content: string;
  topic: string;
  imageUrl: string;
  videoUrl: string;
  batchGroupId?: number | null;
  batchGroupName?: string;
  isPinned: boolean;
  createdAt: string;
  likesCount: number;
  isLikedByMe: boolean;
  isFollowingAuthor: boolean;
  comments: CommunityComment[];
}

interface CommunityFeedSectionProps {
  authorUid?: string;
  batchGroupId?: number;
  newsItems?: NewsItem[];
  showComposer?: boolean;
  initialScope?: 'all' | 'following' | 'questions' | 'notices';
  compact?: boolean;
  onFollowChange?: (targetUid: string, following: boolean) => void;
}

const DEFAULT_TOPICS = [
  'General',
  'Lok Sewa / PSC',
  'Passport & NID',
  'Business & Tax',
  'Education & NOC',
  'Land & Property',
  'Transport',
  'Foreign Employment',
  'Flights & Travel',
  'Digital Marketing',
  'eSewa & Gov Billing',
];

const POST_TYPES = [
  { value: 'guide', en: 'Share Guide', ne: 'गाइड साझा' },
  { value: 'reel', en: 'Reel (Short Video)', ne: 'रिल (छोटो भिडियो)' },
  { value: 'video', en: 'Video', ne: 'भिडियो' },
  { value: 'photo', en: 'Photo Post', ne: 'फोटो पोस्ट' },
  { value: 'question', en: 'Ask Question', ne: 'प्रश्न सोध्नुहोस्' },
  { value: 'mentor_tip', en: 'Partner Tip', ne: 'साझेदार सुझाव' },
  { value: 'experience', en: 'Experience', ne: 'अनुभव' },
  { value: 'update', en: 'Update', ne: 'अद्यावधिक' },
];

function getPostTypeLabel(postType: string, t: (en: string, ne: string) => string): string {
  switch (postType) {
    case 'reel':
      return t('Reel', 'रिल');
    case 'video':
      return t('Video', 'भिडियो');
    case 'photo':
      return t('Photo', 'फोटो');
    case 'question':
      return t('Question for Partners', 'साझेदारलाई प्रश्न');
    case 'mentor_tip':
      return t('Partner Tip', 'साझेदार सुझाव');
    case 'experience':
      return t('Citizen Experience', 'नागरिक अनुभव');
    case 'update':
      return t('Community Update', 'सामुदायिक अपडेट');
    default:
      return t('Shared Guide', 'साझा गाइड');
  }
}

function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr.slice(0, 10);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr.slice(0, 10);
  }
}

function AvatarCircle({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const safeAvatar = getSafeUrl(avatarUrl);
  const initials = (name || 'NS')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (safeAvatar) {
    return (
      <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 border-[#C9A45C]/70 shrink-0 bg-[#F8F6F0] shadow-xs">
        <SafeImage src={safeAvatar} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#10243A] text-[#C9A45C] border-2 border-[#C9A45C]/60 font-display font-bold text-base flex items-center justify-center shrink-0">
      {initials || 'NS'}
    </div>
  );
}

export function CommunityFeedSection({
  authorUid,
  batchGroupId: initialBatchGroupId,
  newsItems = [],
  showComposer = true,
  initialScope = 'all',
  compact = false,
  onFollowChange,
}: CommunityFeedSectionProps) {
  const { t } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const { communityTopics } = useData();

  const availableTopics = useMemo(() => {
    const activeNames = communityTopics
      .filter((tp) => tp.isActive)
      .map((tp) => tp.nameEn.trim())
      .filter(Boolean);
    const list = activeNames.length > 0 ? activeNames : DEFAULT_TOPICS;
    return Array.from(new Set(list));
  }, [communityTopics]);

  const [scope, setScope] = useState<'all' | 'following' | 'questions' | 'notices'>(initialScope);
  const [topic, setTopic] = useState('All');
  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    initialBatchGroupId ? String(initialBatchGroupId) : ''
  );
  const [batchOptions, setBatchOptions] = useState<
    { id: number; name: string; category?: string; privacy?: string; isMember?: boolean; isOwner?: boolean }[]
  >([]);
  const [composerBatchId, setComposerBatchId] = useState('');
  const [messageTarget, setMessageTarget] = useState<MessageRecipient | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [posts, setPosts] = useState<CommunityPostItem[]>([]);
  const [followingUids, setFollowingUids] = useState<string[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Post Composer state
  const [composerType, setComposerType] = useState('guide');
  const [composerTopic, setComposerTopic] = useState('General');
  const [composerTitle, setComposerTitle] = useState('');
  const [composerContent, setComposerContent] = useState('');
  const [composerImageUrl, setComposerImageUrl] = useState('');
  const [composerVideoUrl, setComposerVideoUrl] = useState('');
  const [uploadingKind, setUploadingKind] = useState<'image' | 'video' | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Edit post inline state
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [editPostTitle, setEditPostTitle] = useState('');
  const [editPostContent, setEditPostContent] = useState('');
  const [editPostImageUrl, setEditPostImageUrl] = useState('');
  const [editPostVideoUrl, setEditPostVideoUrl] = useState('');
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<number | null>(null);

  // Comments & Replies state
  const [openCommentsIds, setOpenCommentsIds] = useState<Record<number, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [replyAsMentor, setReplyAsMentor] = useState<Record<number, boolean>>({});
  const [submittingReplyId, setSubmittingReplyId] = useState<number | null>(null);

  const isModerator = Boolean(
    profile && ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(profile.role)
  );

  useEffect(() => {
    if (authorUid) return;
    let active = true;
    authFetch('/api/batch-groups')
      .then((r) => (r.ok ? parseJsonResponse<{ groups?: typeof batchOptions }>(r) : null))
      .then((d) => {
        if (active && Array.isArray(d?.groups)) {
          setBatchOptions(d.groups);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authFetch, authorUid, user?.uid]);

  const loadFeed = useCallback(async () => {
    setLoadingFeed(true);
    const applyStatic = () => {
      setPosts(
        getStaticCommunityPosts({
          scope,
          topic,
          authorUid,
          q: searchTerm.trim(),
        })
      );
      setFollowingUids([]);
    };

    try {
      const params = new URLSearchParams();
      const apiScope = scope === 'notices' ? 'all' : scope;
      params.set('scope', apiScope);
      if (topic && topic !== 'All') params.set('topic', topic);
      if (authorUid) params.set('authorUid', authorUid);
      if (selectedBatchId) params.set('batchGroupId', selectedBatchId);
      if (searchTerm.trim()) params.set('q', searchTerm.trim());

      const res = await authFetch(`/api/community/feed?${params.toString()}`);
      const data = res.ok
        ? await parseJsonResponse<{ posts?: CommunityPostItem[]; followingUids?: string[] }>(res)
        : null;
      if (data && Array.isArray(data.posts)) {
        setPosts(data.posts);
        setFollowingUids(data.followingUids || []);
      } else {
        applyStatic();
      }
    } catch {
      applyStatic();
    } finally {
      setLoadingFeed(false);
    }
  }, [authFetch, scope, topic, authorUid, selectedBatchId, searchTerm]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleUploadMedia = async (
    kind: 'image' | 'video',
    file: File | undefined,
    target: 'composer' | 'edit' = 'composer'
  ) => {
    if (!file) return;
    setUploadingKind(kind);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/community/media', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (target === 'composer') {
        if (kind === 'video' || data.mediaType === 'video') {
          setComposerVideoUrl(data.url);
        } else {
          setComposerImageUrl(data.url);
        }
      } else {
        if (kind === 'video' || data.mediaType === 'video') {
          setEditPostVideoUrl(data.url);
        } else {
          setEditPostImageUrl(data.url);
        }
      }
      setStatusMsg(t(`Uploaded ${file.name} successfully.`, `${file.name} सफलतापूर्वक अपलोड भयो।`));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postType: composerType,
          topic: composerTopic,
          title: composerTitle,
          content: composerContent,
          batchGroupId: composerBatchId ? Number(composerBatchId) : null,
          imageUrl: composerImageUrl,
          videoUrl: composerVideoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to publish post.');

      setComposerTitle('');
      setComposerContent('');
      setComposerImageUrl('');
      setComposerVideoUrl('');
      setComposerBatchId('');
      setStatusMsg(
        t('Your post is live in the community feed!', 'तपाईंको पोस्ट समुदाय फिडमा प्रकाशित भयो!')
      );
      await loadFeed();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleLike = async (postId: number) => {
    if (!user) {
      setErrorMsg(t('Please sign in to mark posts helpful.', 'सहायक चिन्ह लगाउन कृपया लगइन गर्नुहोस्।'));
      return;
    }
    const res = await authFetch(`/api/community/posts/${postId}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, isLikedByMe: data.liked, likesCount: data.likesCount } : p
        )
      );
    }
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!user) {
      setErrorMsg(
        t('Please sign in to follow partners and members.', 'साझेदार फलो गर्न कृपया लगइन गर्नुहोस्।')
      );
      return;
    }
    const res = await authFetch(`/api/partners/${encodeURIComponent(targetUid)}/follow`, {
      method: 'POST',
    });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.authorUid === targetUid ? { ...p, isFollowingAuthor: data.following } : p
        )
      );
      setFollowingUids((prev) =>
        data.following
          ? Array.from(new Set([...prev, targetUid]))
          : prev.filter((id) => id !== targetUid)
      );
      onFollowChange?.(targetUid, data.following);
    }
  };

  const handleSaveEditPost = async (postId: number) => {
    const res = await authFetch(`/api/community/posts/${postId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: editPostTitle,
        content: editPostContent,
        imageUrl: editPostImageUrl,
        videoUrl: editPostVideoUrl,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setEditingPostId(null);
      setStatusMsg(t('Post updated.', 'पोस्ट अद्यावधिक भयो।'));
      await loadFeed();
    } else {
      setErrorMsg(data.error || 'Unable to update post.');
    }
  };

  const handleDeletePost = async (postId: number) => {
    const res = await authFetch(`/api/community/posts/${postId}`, { method: 'DELETE' });
    setConfirmDeletePostId(null);
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setStatusMsg(t('Post deleted.', 'पोस्ट हटाइयो।'));
    } else {
      const data = await res.json();
      setErrorMsg(data.error || 'Unable to delete post.');
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    const content = (replyDrafts[postId] || '').trim();
    if (!content) return;
    setSubmittingReplyId(postId);
    try {
      const asMentor = replyAsMentor[postId] !== false;
      const res = await authFetch(`/api/community/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, isMentorReply: asMentor }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit reply.');

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...p.comments, data.comment] } : p
        )
      );
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      setOpenCommentsIds((prev) => ({ ...prev, [postId]: true }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send reply.');
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const handleDeleteReply = async (postId: number, commentId: number) => {
    const res = await authFetch(`/api/community/comments/${commentId}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
            : p
        )
      );
    }
  };

  const combinedStream = useMemo(() => {
    const filteredNews = newsItems.filter((n) => {
      if (!searchTerm.trim()) return true;
      const hay = `${n.titleEn} ${n.titleNe} ${n.summaryEn} ${n.category} ${n.sourceName}`.toLowerCase();
      return hay.includes(searchTerm.trim().toLowerCase());
    });

    if (scope === 'notices') {
      return filteredNews.map((n) => ({ kind: 'news' as const, news: n, sortTime: new Date(n.publishedDate).getTime() || 0 }));
    }

    const postEntries = posts.map((p) => ({
      kind: 'post' as const,
      post: p,
      sortTime: new Date(p.createdAt).getTime() || 0,
    }));

    if (scope !== 'all' || authorUid || newsItems.length === 0) {
      return postEntries;
    }

    const result: Array<
      | { kind: 'post'; post: CommunityPostItem }
      | { kind: 'news'; news: NewsItem }
    > = [];
    const newsToInsert = filteredNews.slice(0, 6);
    let nIdx = 0;

    postEntries.forEach((entry, idx) => {
      result.push({ kind: 'post', post: entry.post });
      if ((idx === 0 || idx % 2 === 1) && nIdx < newsToInsert.length) {
        result.push({ kind: 'news', news: newsToInsert[nIdx++] });
      }
    });
    while (nIdx < newsToInsert.length) {
      result.push({ kind: 'news', news: newsToInsert[nIdx++] });
    }
    return result;
  }, [posts, newsItems, scope, authorUid, searchTerm]);

  return (
    <div className="space-y-4">
      {statusMsg && (
        <div className="p-3 bg-[#F8F6F0] border border-[#167B62]/40 rounded-xl text-xs text-[#10243A] flex items-center justify-between gap-2">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss message">
            <X className="w-3.5 h-3.5 text-[#526273]" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss error">
            <X className="w-3.5 h-3.5 text-red-500" />
          </button>
        </div>
      )}

      {/* Post Composer */}
      {showComposer && !authorUid && (
        <div className="ns-card p-4 sm:p-5">
          {user && profile ? (
            <form onSubmit={handlePublishPost} className="space-y-3">
              <div className="flex items-start gap-3">
                <AvatarCircle name={profile.fullName || 'Member'} avatarUrl={profile.avatarUrl} />
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={composerType}
                      onChange={(e) => setComposerType(e.target.value)}
                      aria-label={t('Post type', 'पोस्ट प्रकार')}
                      className="bg-[#F8F6F0] border border-[#E7E3DA] rounded-lg px-3 py-2 text-[13px] font-semibold text-[#10243A]"
                    >
                      {POST_TYPES.map((pt) => (
                        <option key={pt.value} value={pt.value}>
                          {t(pt.en, pt.ne)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={composerTopic}
                      onChange={(e) => setComposerTopic(e.target.value)}
                      aria-label={t('Topic', 'विषय')}
                      className="bg-[#F8F6F0] border border-[#E7E3DA] rounded-lg px-3 py-2 text-[13px] text-[#10243A]"
                    >
                      {availableTopics.map((tp) => (
                        <option key={tp} value={tp}>
                          {tp}
                        </option>
                      ))}
                    </select>

                    {batchOptions.some((bg) => bg.isMember || bg.isOwner || bg.privacy !== 'friends') && (
                      <select
                        value={composerBatchId}
                        onChange={(e) => setComposerBatchId(e.target.value)}
                        aria-label={t('Batch Group', 'ब्याच समूह')}
                        className="bg-[#F8F6F0] border border-[#E7E3DA] rounded-lg px-3 py-2 text-[13px] text-[#10243A]"
                      >
                        <option value="">{t('General Feed', 'सामान्य फिड')}</option>
                        {batchOptions
                          .filter((bg) => bg.isMember || bg.isOwner || bg.privacy !== 'friends')
                          .map((bg) => (
                            <option key={bg.id} value={String(bg.id)}>
                              {t('Batch:', 'ब्याच:')} {bg.name}
                              {bg.isMember || bg.isOwner ? ` (${t('Joined', 'सदस्य')})` : ''}
                            </option>
                          ))}
                      </select>
                    )}

                    <input
                      type="text"
                      value={composerTitle}
                      onChange={(e) => setComposerTitle(e.target.value)}
                      placeholder={t(
                        composerType === 'question'
                          ? 'Question headline (optional)...'
                          : 'Headline or service topic (optional)...',
                        'शीर्षक (ऐच्छिक)...'
                      )}
                      className="flex-1 min-w-[160px] bg-[#F8F6F0] border border-[#E7E3DA] rounded-lg px-3.5 py-2 text-[14px] text-[#10243A]"
                    />
                  </div>

                  <textarea
                    rows={compact ? 2 : 3}
                    value={composerContent}
                    onChange={(e) => setComposerContent(e.target.value)}
                    placeholder={t(
                      composerType === 'question'
                        ? 'Ask a question to Our Partners (e.g. Lok Sewa syllabus, Passport appointment, Tax clearance)...'
                        : 'What helpful guide, video walkthrough, photo, or update do you want to share today?',
                      'साझेदारहरूलाई प्रश्न सोध्नुहोस् वा आफ्नो भिडियो, फोटो, गाइड वा अपडेट समुदायसँग साझा गर्नुहोस्...'
                    )}
                    className="w-full bg-[#F8F6F0] hover:bg-white focus:bg-white border border-[#E7E3DA] focus:border-[#10243A] rounded-2xl px-4 py-3 text-[15px] text-[#10243A] placeholder:text-[#526273] focus:outline-none transition-colors"
                  />

                  {(composerImageUrl || composerVideoUrl) && (
                    <div className="space-y-2">
                      <RichMediaViewer
                        imageUrl={composerImageUrl}
                        videoUrl={composerVideoUrl}
                        alt={composerTitle || 'Draft attachment'}
                        compact
                      />
                      <div className="flex flex-wrap items-center gap-3">
                        {composerImageUrl && (
                          <button
                            type="button"
                            onClick={() => setComposerImageUrl('')}
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-red-700 hover:underline"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Remove Photo', 'फोटो हटाउनुहोस्')}</span>
                          </button>
                        )}
                        {composerVideoUrl && (
                          <button
                            type="button"
                            onClick={() => setComposerVideoUrl('')}
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-red-700 hover:underline"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Remove Video', 'भिडियो हटाउनुहोस्')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E7E3DA]">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F8F6F0] hover:bg-[#EFECE3] border border-[#E7E3DA] text-[14px] font-semibold text-[#10243A] cursor-pointer transition-colors">
                        <ImageIcon className="w-5 h-5 text-[#167B62]" aria-hidden="true" />
                        <span>
                          {uploadingKind === 'image'
                            ? t('Uploading...', 'अपलोड हुँदै...')
                            : composerImageUrl
                              ? t('Change Photo', 'फोटो बदल्नुहोस्')
                              : t('Upload Photo', 'फोटो अपलोड')}
                        </span>
                        <input
                          type="file"
                          accept="image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff,.svg"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.currentTarget.value = '';
                            handleUploadMedia('image', file, 'composer');
                          }}
                        />
                      </label>

                      <label className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F8F6F0] hover:bg-[#EFECE3] border border-[#E7E3DA] text-[14px] font-semibold text-[#10243A] cursor-pointer transition-colors">
                        <Video className="w-5 h-5 text-[#E66A42]" aria-hidden="true" />
                        <span>
                          {uploadingKind === 'video'
                            ? t('Uploading...', 'अपलोड हुँदै...')
                            : composerVideoUrl
                              ? t('Change Video', 'भिडियो बदल्नुहोस्')
                              : t('Upload Video', 'भिडियो अपलोड')}
                        </span>
                        <input
                          type="file"
                          accept="video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.3gp,.3g2,.ogv,.ogg,.mpeg,.mpg,.flv,.wmv,.ts"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.currentTarget.value = '';
                            handleUploadMedia('video', file, 'composer');
                          }}
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={publishing}
                      className="ns-btn ns-btn-navy !min-h-[40px] !py-2 !px-5 !text-[14px]"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {publishing
                          ? t('Publishing...', 'प्रकाशित हुँदै...')
                          : t('Share Post', 'पोस्ट साझा गर्नुहोस्')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-display font-bold text-base text-[#10243A]">
                  {t(
                    'Join as a Partner & Member — Share Videos, Photos, Guides & Q&A',
                    'साझेदार तथा सदस्यका रूपमा जोडिनुहोस् — भिडियो, फोटो, गाइड र प्रश्नोत्तर साझा गर्नुहोस्'
                  )}
                </div>
                <p className="text-[14px] text-[#526273] mt-0.5">
                  {t(
                    'Sign in with Google or email to post updates, follow partners, and ask or answer questions.',
                    'पोस्ट साझा गर्न, साझेदार फलो गर्न र प्रश्नोत्तर गर्न Google वा इमेलबाट लगइन गर्नुहोस्।'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/login"
                  className="ns-btn ns-btn-navy !min-h-[40px] !py-2 !px-4 !text-[13.5px]"
                >
                  {t('Sign In', 'लगइन')}
                </Link>
                <Link
                  to="/register"
                  className="ns-btn ns-btn-emerald !min-h-[40px] !py-2 !px-4 !text-[13.5px]"
                >
                  {t('Register', 'दर्ता')}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feed Tabs & Filters */}
      <div className="ns-card p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', en: 'All Feed', ne: 'सबै फिड', show: true },
                { key: 'following', en: 'Following', ne: 'फलो गरिएका', show: !authorUid },
                { key: 'questions', en: 'Partner Q&A', ne: 'साझेदार प्रश्नोत्तर', show: true },
                {
                  key: 'notices',
                  en: `Notices & News (${newsItems.length})`,
                  ne: `सूचना तथा समाचार (${newsItems.length})`,
                  show: newsItems.length > 0 && !authorUid,
                },
              ] as const
            )
              .filter((tab) => tab.show)
              .map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setScope(tab.key)}
                  className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
                    scope === tab.key
                      ? 'bg-[#10243A] text-[#C9A45C] border border-[#10243A]'
                      : 'bg-[#F8F6F0] text-[#526273] border border-[#E7E3DA] hover:text-[#10243A] hover:border-[#C9A45C]'
                  }`}
                >
                  {t(tab.en, tab.ne)}
                </button>
              ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {scope !== 'notices' && !authorUid && batchOptions.length > 0 && (
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                aria-label={t('Filter by Batch', 'ब्याच छान्नुहोस्')}
                className="bg-[#EBF4FF] border border-[#1877F2]/30 rounded-lg px-3 py-2 text-[13px] font-semibold text-[#0B2D6B] max-w-full"
              >
                <option value="">{t('All Batches', 'सबै ब्याच')}</option>
                {batchOptions.map((bg) => (
                  <option key={bg.id} value={String(bg.id)}>
                    {bg.name}
                  </option>
                ))}
              </select>
            )}
            {scope !== 'notices' && (
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                aria-label={t('Filter topic', 'विषय छान्नुहोस्')}
                className="bg-[#F8F6F0] border border-[#E7E3DA] rounded-lg px-3 py-2 text-[13px] text-[#10243A]"
              >
                <option value="All">{t('All Topics', 'सबै विषय')}</option>
                {availableTopics.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            )}
            <div className="relative flex-1 min-w-[150px] sm:w-48">
              <Search
                className="w-4 h-4 text-[#526273] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('Filter feed...', 'खोज्नुहोस्...')}
                className="w-full bg-[#F8F6F0] border border-[#E7E3DA] rounded-lg pl-9 pr-3 py-2 text-[13px] text-[#10243A]"
              />
            </div>
          </div>
        </div>

        {scope !== 'notices' && !authorUid && batchOptions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 mt-2.5 border-t border-[#E7E3DA]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#526273] shrink-0 mr-1">
              {t('Batches:', 'ब्याच:')}
            </span>
            <button
              type="button"
              onClick={() => setSelectedBatchId('')}
              className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                !selectedBatchId
                  ? 'bg-[#0B2D6B] text-white'
                  : 'bg-[#F8F6F0] text-[#526273] border border-[#E7E3DA] hover:text-[#0B2D6B]'
              }`}
            >
              {t('All', 'सबै')}
            </button>
            {batchOptions.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() =>
                  setSelectedBatchId((cur) => (cur === String(bg.id) ? '' : String(bg.id)))
                }
                className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  selectedBatchId === String(bg.id)
                    ? 'bg-[#1877F2] text-white'
                    : 'bg-[#EBF4FF] text-[#0B2D6B] border border-[#1877F2]/20 hover:border-[#1877F2]'
                }`}
              >
                {bg.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Feed Stream */}
      {loadingFeed ? (
        <div className="space-y-4">
          <div className="h-44 bg-white border border-[#E7E3DA] rounded-xl" />
          <div className="h-44 bg-white border border-[#E7E3DA] rounded-xl" />
        </div>
      ) : scope === 'following' && !user ? (
        <div className="ns-card p-6 text-center space-y-3">
          <div className="font-display font-semibold text-base text-[#10243A]">
            {t('Sign in to see posts from Partners & Members you follow', 'फलो गरिएका साझेदारहरूको पोस्ट हेर्न लगइन गर्नुहोस्')}
          </div>
          <p className="text-xs text-[#526273]">
            {t(
              'Once you follow partners across Nepal, their video guides, answers, and updates will appear here.',
              'तपाईंले साझेदारहरूलाई फलो गरेपछि उहाँहरूका भिडियो, गाइड र उत्तरहरू यहाँ देखिनेछन्।'
            )}
          </p>
          <div className="flex justify-center gap-2">
            <Link to="/login" className="ns-btn ns-btn-navy !min-h-[38px] !py-2 !px-4 !text-xs">
              {t('Sign In', 'लगइन')}
            </Link>
            <Link to="/partners" className="ns-btn ns-btn-ivory !min-h-[38px] !py-2 !px-4 !text-xs">
              {t('Browse Partners', 'साझेदार हेर्नुहोस्')}
            </Link>
          </div>
        </div>
      ) : scope === 'following' && user && followingUids.length === 0 && posts.length === 0 ? (
        <div className="ns-card p-6 text-center space-y-3">
          <div className="font-display font-semibold text-base text-[#10243A]">
            {t('Your Following feed is ready', 'तपाईंको फलोइङ फिड तयार छ')}
          </div>
          <p className="text-xs text-[#526273]">
            {t(
              'Follow verified partners in Our Partner Directory or click Follow on any post to build your personalized Home feed.',
              'आफ्नो फिडमा पोस्टहरू हेर्न हाम्रो साझेदार निर्देशिकाबाट वा कुनै पनि पोस्टबाट साझेदारहरूलाई फलो गर्नुहोस्।'
            )}
          </p>
          <Link
            to="/partners"
            className="ns-btn ns-btn-emerald !min-h-[38px] !py-2 !px-4 !text-xs"
          >
            {t('Discover Partners to Follow', 'साझेदारहरू खोज्नुहोस्')}
          </Link>
        </div>
      ) : combinedStream.length === 0 ? (
        <div className="ns-card p-8 text-center text-sm text-[#526273]">
          {t('No posts or updates match this filter yet.', 'यस खण्डमा अहिलेसम्म कुनै पोस्ट छैन।')}
        </div>
      ) : (
        <div className="space-y-4">
          {combinedStream.map((entry) => {
            if (entry.kind === 'news') {
              const n = entry.news;
              return (
                <article
                  key={`news-${n.id}`}
                  className="ns-card p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#167B62]/12 text-[#167B62] border border-[#167B62]/25 flex items-center justify-center shrink-0">
                        <Megaphone className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#167B62] flex flex-wrap items-center gap-1.5">
                          <span>{n.category || t('Verified Notice', 'प्रमाणित सूचना')}</span>
                          <span aria-hidden="true" className="text-[#E7E3DA]">·</span>
                          <span className="text-[#526273] font-normal truncate">{n.sourceName}</span>
                        </div>
                        <div className="text-[12px] text-[#526273] mt-0.5 tabular-nums">
                          {n.publishedDate}
                          {n.nepaliDate ? ` · ${n.nepaliDate}` : ''}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/news/${n.slug}`}
                      className="text-[13px] font-semibold text-[#173B5E] hover:text-[#10243A] hover:underline whitespace-nowrap shrink-0"
                    >
                      {t('Notice Page →', 'सूचना पृष्ठ →')}
                    </Link>
                  </div>

                  <div>
                    <Link to={`/news/${n.slug}`} className="group">
                      <h3 className="font-display font-bold text-lg sm:text-xl text-[#10243A] group-hover:text-[#167B62] leading-snug">
                        {t(n.titleEn, n.titleNe)}
                      </h3>
                    </Link>
                    <p className="text-[15px] text-[#10243A]/85 mt-1.5 leading-relaxed whitespace-pre-line">
                      {t(n.bodyEn || n.summaryEn, n.bodyNe || n.summaryNe)}
                    </p>
                  </div>

                  <RichMediaViewer
                    imageUrl={n.imageUrl}
                    videoUrl={n.videoUrl}
                    alt={t(n.titleEn, n.titleNe)}
                  />

                  <div className="pt-3 border-t border-[#E7E3DA] flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <Link
                      to={`/news/${n.slug}`}
                      className="font-semibold text-[#167B62] hover:underline"
                    >
                      {t('Read Full Official Advisory →', 'पूर्ण आधिकारिक सूचना पढ्नुहोस् →')}
                    </Link>
                    {getSafeUrl(n.sourceUrl) && (
                      <a
                        href={getSafeUrl(n.sourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#173B5E] font-semibold hover:underline"
                      >
                        <span>{t('Official Source', 'आधिकारिक स्रोत')}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            }

            const post = entry.post;
            const isOwner = Boolean(profile && profile.uid === post.authorUid);
            const canEditOrDelete = isOwner || isModerator;
            const commentsExpanded = Boolean(openCommentsIds[post.id]) || post.comments.length > 0;

            return (
              <article
                key={`post-${post.id}`}
                className="ns-card p-4 sm:p-5 space-y-3.5"
              >
                {/* Header — Compact 2-Line Minimal Layout */}
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <Link
                    to={`/partners/${encodeURIComponent(post.authorUid)}`}
                    className="shrink-0"
                  >
                    <AvatarCircle name={post.authorName} avatarUrl={post.authorAvatarUrl} />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/partners/${encodeURIComponent(post.authorUid)}`}
                        className="font-display font-bold text-[15px] sm:text-base text-[#10243A] hover:text-[#167B62] hover:underline leading-snug min-w-0"
                      >
                        <span>{post.authorName}</span>
                        {post.authorIsMentor && (
                          <Award
                            className="w-3.5 h-3.5 text-[#167B62] inline-block ml-1 -mt-0.5 align-middle"
                            aria-label={t('Our Partner', 'साझेदार')}
                          />
                        )}
                      </Link>

                      <div className="flex items-center gap-1 shrink-0">
                        {(!profile || profile.uid !== post.authorUid) && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleFollow(post.authorUid)}
                              className={`h-8 inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                                post.isFollowingAuthor
                                  ? 'bg-[#F8F6F0] border border-[#E7E3DA] text-[#10243A]'
                                  : 'bg-[#10243A] text-white hover:bg-[#173B5E]'
                              }`}
                            >
                              {post.isFollowingAuthor ? (
                                <UserCheck className="w-3.5 h-3.5 text-[#167B62]" aria-hidden="true" />
                              ) : (
                                <UserPlus className="w-3.5 h-3.5 text-[#C9A45C]" aria-hidden="true" />
                              )}
                              <span>
                                {post.isFollowingAuthor ? t('Following', 'फलो') : t('Follow', 'फलो')}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setMessageTarget({
                                  uid: post.authorUid,
                                  fullName: post.authorName,
                                  headline: post.authorOfficeName || post.authorHeadline,
                                  avatarUrl: post.authorAvatarUrl,
                                  isPartnerFeatured: post.authorIsPartnerFeatured,
                                  contextType: 'community_post',
                                  contextId: String(post.id),
                                })
                              }
                              title={t('Message User', 'सन्देश पठाउनुहोस्')}
                              className="h-8 inline-flex items-center gap-1 px-2 rounded-lg bg-[#EBF4FF] hover:bg-[#DCEBFF] text-[#1877F2] text-xs font-bold whitespace-nowrap transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">{t('Message', 'सन्देश')}</span>
                            </button>
                          </>
                        )}

                        {canEditOrDelete && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPostId(post.id);
                                setEditPostTitle(post.title);
                                setEditPostContent(post.content);
                                setEditPostImageUrl(post.imageUrl);
                                setEditPostVideoUrl(post.videoUrl);
                              }}
                              className="p-1.5 rounded-lg text-[#526273] hover:bg-[#F8F6F0] hover:text-[#10243A]"
                              aria-label="Edit post"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeletePostId === post.id ? (
                              <span className="inline-flex items-center gap-1 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => handleDeletePost(post.id)}
                                  className="px-2 py-1 rounded bg-red-600 text-white font-semibold"
                                >
                                  {t('Delete', 'हटाउनुहोस्')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePostId(null)}
                                  className="px-1.5 py-1 rounded border border-[#E7E3DA] text-[#526273]"
                                >
                                  {t('No', 'होइन')}
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePostId(post.id)}
                                className="p-1.5 rounded-lg text-[#526273] hover:bg-red-50 hover:text-red-700"
                                aria-label="Delete post"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-[12px] text-[#526273] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-tight">
                      <span className="font-semibold text-[#167B62]">{getPostTypeLabel(post.postType, t)}</span>
                      {post.isPinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#A6823B]">
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            <span>{t('Pinned', 'पिन')}</span>
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{post.topic}</span>
                      {post.batchGroupId && post.batchGroupName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setSelectedBatchId(String(post.batchGroupId))}
                            className="inline-flex items-center gap-1 font-bold text-[#0B2D6B] hover:text-[#1877F2] hover:underline"
                          >
                            <Users className="w-3 h-3" aria-hidden="true" />
                            <span>{post.batchGroupName}</span>
                          </button>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortDate(post.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Body or Inline Edit Mode */}
                {editingPostId === post.id ? (
                  <div className="p-3.5 bg-[#F8F6F0] border border-[#E7E3DA] rounded-xl space-y-2.5">
                    <input
                      type="text"
                      value={editPostTitle}
                      onChange={(e) => setEditPostTitle(e.target.value)}
                      placeholder={t('Title (optional)', 'शीर्षक')}
                      className="w-full bg-white border border-[#E7E3DA] rounded-lg px-3 py-1.5 text-sm font-semibold"
                    />
                    <textarea
                      rows={3}
                      value={editPostContent}
                      onChange={(e) => setEditPostContent(e.target.value)}
                      className="w-full bg-white border border-[#E7E3DA] rounded-lg px-3 py-2 text-sm"
                    />
                    {(editPostImageUrl || editPostVideoUrl) && (
                      <RichMediaViewer imageUrl={editPostImageUrl} videoUrl={editPostVideoUrl} compact />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E7E3DA] text-xs font-semibold text-[#173B5E] cursor-pointer hover:border-[#167B62]">
                          <ImageIcon className="w-3.5 h-3.5 text-[#167B62]" aria-hidden="true" />
                          <span>{t('Upload Photo', 'फोटो अपलोड')}</span>
                          <input
                            type="file"
                            accept="image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff,.svg"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.currentTarget.value = '';
                              handleUploadMedia('image', file, 'edit');
                            }}
                          />
                        </label>
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E7E3DA] text-xs font-semibold text-[#173B5E] cursor-pointer hover:border-[#E66A42]">
                          <Video className="w-3.5 h-3.5 text-[#E66A42]" aria-hidden="true" />
                          <span>{t('Upload Video', 'भिडियो अपलोड')}</span>
                          <input
                            type="file"
                            accept="video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.3gp,.3g2,.ogv,.ogg,.mpeg,.mpg,.flv,.wmv,.ts"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.currentTarget.value = '';
                              handleUploadMedia('video', file, 'edit');
                            }}
                          />
                        </label>
                        {editPostImageUrl && (
                          <button
                            type="button"
                            onClick={() => setEditPostImageUrl('')}
                            className="text-xs font-semibold text-red-700 hover:underline"
                          >
                            {t('Remove Photo', 'फोटो हटाउनुहोस्')}
                          </button>
                        )}
                        {editPostVideoUrl && (
                          <button
                            type="button"
                            onClick={() => setEditPostVideoUrl('')}
                            className="text-xs font-semibold text-red-700 hover:underline"
                          >
                            {t('Remove Video', 'भिडियो हटाउनुहोस्')}
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPostId(null)}
                          className="px-3 py-1.5 border border-[#E7E3DA] rounded-lg text-xs font-semibold text-[#526273]"
                        >
                          {t('Cancel', 'रद्द')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEditPost(post.id)}
                          className="px-3.5 py-1.5 bg-[#167B62] text-white rounded-lg text-xs font-semibold"
                        >
                          {t('Save Changes', 'परिवर्तन सुरक्षित गर्नुहोस्')}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {post.title && (
                      <h3 className="font-display font-bold text-xl sm:text-2xl text-[#10243A] leading-snug">
                        {post.title}
                      </h3>
                    )}
                    {post.content?.trim() && (
                      <p className="text-base sm:text-[17px] text-[#10243A]/90 leading-relaxed whitespace-pre-line">
                        {post.content}
                      </p>
                    )}
                    <RichMediaViewer
                      imageUrl={post.imageUrl}
                      videoUrl={post.videoUrl}
                      alt={post.title || `${post.authorName} post`}
                    />
                  </div>
                )}

                {/* Engagement Bar */}
                <div className="pt-2.5 border-t border-[#E7E3DA] grid grid-cols-3 gap-2 text-sm sm:text-base">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl transition-colors font-bold ${
                      post.isLikedByMe
                        ? 'bg-[#10243A] text-[#C9A45C]'
                        : 'text-[#526273] hover:bg-[#F8F6F0] hover:text-[#10243A]'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {t('Helpful', 'उपयोगी')} ({post.likesCount})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenCommentsIds((prev) => ({
                        ...prev,
                        [post.id]: !commentsExpanded,
                      }))
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[#526273] hover:bg-[#F8F6F0] hover:text-[#10243A] font-bold transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {t('Comments', 'टिप्पणी')} ({post.comments.length})
                    </span>
                  </button>

                  <Link
                    to={`/partners/${encodeURIComponent(post.authorUid)}`}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[#173B5E] hover:bg-[#F8F6F0] font-bold transition-colors"
                  >
                    <span className="truncate">{t('Profile →', 'प्रोफाइल →')}</span>
                  </Link>
                </div>

                {/* Replies & Answer Section */}
                {(commentsExpanded || openCommentsIds[post.id]) && (
                  <div className="pt-3 border-t border-[#E7E3DA] space-y-3">
                    {post.comments.length > 0 && (
                      <div className="space-y-2.5">
                        {post.comments.map((c) => (
                          <div
                            key={c.id}
                            className="p-3 rounded-xl bg-[#F8F6F0] border border-[#E7E3DA] flex items-start gap-2.5"
                          >
                            <Link
                              to={`/partners/${encodeURIComponent(c.authorUid)}`}
                              className="shrink-0"
                            >
                              <AvatarCircle name={c.authorName} avatarUrl={c.authorAvatarUrl} />
                            </Link>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                  <Link
                                    to={`/partners/${encodeURIComponent(c.authorUid)}`}
                                    className="font-semibold text-[#10243A] hover:underline"
                                  >
                                    {c.authorName}
                                  </Link>
                                  {c.isMentorReply && (
                                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#167B62]">
                                      <Award className="w-3 h-3" aria-hidden="true" />
                                      <span>{t('Partner Reply', 'साझेदार उत्तर')}</span>
                                    </span>
                                  )}
                                  <span className="text-[11px] text-[#526273]">
                                    · {c.authorHeadline}
                                  </span>
                                </div>
                                {(isModerator ||
                                  (profile &&
                                    (profile.uid === c.authorUid ||
                                      profile.uid === post.authorUid))) && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteReply(post.id, c.id)}
                                    className="text-[11px] text-[#526273] hover:text-red-700"
                                    aria-label="Remove reply"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm text-[#10243A]/90 mt-1 whitespace-pre-line leading-relaxed">
                                {c.content}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {user ? (
                      <form
                        onSubmit={(e) => handleSubmitReply(e, post.id)}
                        className="space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={replyDrafts[post.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            placeholder={t(
                              post.postType === 'question'
                                ? 'Write your answer as a partner...'
                                : 'Ask a question or leave a helpful comment...',
                              'साझेदारको रूपमा उत्तर वा टिप्पणी लेख्नुहोस्...'
                            )}
                            className="flex-1 bg-[#F8F6F0] border border-[#E7E3DA] rounded-lg px-3 py-2 text-xs text-[#10243A] focus:outline-none focus:border-[#10243A]"
                          />
                          <button
                            type="submit"
                            disabled={submittingReplyId === post.id}
                            className="px-3.5 py-2 bg-[#10243A] hover:bg-[#173B5E] text-white text-xs font-semibold rounded-lg whitespace-nowrap disabled:opacity-60"
                          >
                            {submittingReplyId === post.id
                              ? t('Sending...', 'पठाइँदै...')
                              : t('Reply', 'उत्तर पठाउनुहोस्')}
                          </button>
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-[#526273] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={replyAsMentor[post.id] !== false}
                            onChange={(e) =>
                              setReplyAsMentor((prev) => ({
                                ...prev,
                                [post.id]: e.target.checked,
                              }))
                            }
                            className="accent-[#167B62]"
                          />
                          <span>
                            {t('Answer / Reply as Our Partner', 'हाम्रो साझेदारका रूपमा उत्तर दिनुहोस्')}
                          </span>
                        </label>
                      </form>
                    ) : (
                      <div className="text-xs text-[#526273]">
                        <Link to="/login" className="text-[#173B5E] font-semibold hover:underline">
                          {t('Sign in', 'लगइन गर्नुहोस्')}
                        </Link>{' '}
                        {t('to ask questions or comment.', 'प्रश्न सोध्न वा टिप्पणी गर्न।')}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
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
