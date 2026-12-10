import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  ExternalLink,
  Image as ImageIcon,
  Megaphone,
  MessageSquare,
  Pencil,
  Pin,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useData, type NewsItem } from '../context/DataContext';
import { getSafeUrl } from '../lib/media';
import { parseJsonResponse } from '../lib/api';
import { getStaticCommunityPosts } from '../lib/staticBootstrap';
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
  isPinned: boolean;
  createdAt: string;
  likesCount: number;
  isLikedByMe: boolean;
  isFollowingAuthor: boolean;
  comments: CommunityComment[];
}

interface CommunityFeedSectionProps {
  authorUid?: string;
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
  { value: 'question', en: 'Ask Question', ne: 'प्रश्न सोध्नुहोस्' },
  { value: 'mentor_tip', en: 'Partner Tip', ne: 'साझेदार सुझाव' },
  { value: 'experience', en: 'Experience', ne: 'अनुभव' },
  { value: 'update', en: 'Update', ne: 'अद्यावधिक' },
];

function getPostTypeLabel(postType: string, t: (en: string, ne: string) => string): string {
  switch (postType) {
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
      <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
        <SafeImage src={safeAvatar} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div className="w-10 h-10 rounded-full bg-[#102A43] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
      {initials || 'NS'}
    </div>
  );
}

export function CommunityFeedSection({
  authorUid,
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
  const [showMediaInputs, setShowMediaInputs] = useState(false);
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
  }, [authFetch, scope, topic, authorUid, searchTerm]);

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
        setShowMediaInputs(true);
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
    if (!composerContent.trim() && !composerImageUrl.trim() && !composerVideoUrl.trim()) {
      setErrorMsg(
        t(
          'Please write a message or attach an image/video before sharing.',
          'पोस्ट साझा गर्नुअघि कृपया केही लेख्नुहोस् वा फोटो/भिडियो राख्नुहोस्।'
        )
      );
      return;
    }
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
      setShowMediaInputs(false);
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

  // Interleave Official Notices & News on Home / when newsItems are passed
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

    // Interleave rich media news notices smoothly into All Feed (every 2 posts or alongside posts)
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
        <div className="p-3 bg-[#F5F8FC] border border-[#159447]/40 rounded-xl text-xs text-[#102A43] flex items-center justify-between gap-2">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss message">
            <X className="w-3.5 h-3.5 text-slate-500" />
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

      {/* LinkedIn/Facebook Style Post Composer */}
      {showComposer && !authorUid && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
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
                      className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#102A43]"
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
                      className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-[#102A43]"
                    >
                      {availableTopics.map((tp) => (
                        <option key={tp} value={tp}>
                          {tp}
                        </option>
                      ))}
                    </select>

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
                      className="flex-1 min-w-[180px] bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-[#102A43]"
                    />
                  </div>

                  <textarea
                    rows={compact ? 2 : 3}
                    value={composerContent}
                    onChange={(e) => setComposerContent(e.target.value)}
                    placeholder={t(
                      composerType === 'question'
                        ? 'Ask a question to Our Partners (e.g. Lok Sewa syllabus, Passport appointment, Tax clearance)...'
                        : 'Share a helpful partner update, video walkthrough, photo, or text guide with the community...',
                      'साझेदारहरूलाई प्रश्न सोध्नुहोस् वा आफ्नो भिडियो, फोटो, गाइड वा अपडेट समुदायसँग साझा गर्नुहोस्...'
                    )}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                  />

                  {showMediaInputs && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg bg-[#F5F8FC] border border-slate-200">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          {t('Image URL or Uploaded Image', 'फोटो लिङ्क वा अपलोड गरिएको फोटो')}
                        </label>
                        <input
                          type="text"
                          value={composerImageUrl}
                          onChange={(e) => setComposerImageUrl(e.target.value)}
                          placeholder="https://... or upload Photo"
                          className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          {t('Video / YouTube URL or Uploaded MP4', 'भिडियो / युट्युब लिङ्क वा अपलोड')}
                        </label>
                        <input
                          type="text"
                          value={composerVideoUrl}
                          onChange={(e) => setComposerVideoUrl(e.target.value)}
                          placeholder="https://youtube.com/... or upload MP4"
                          className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {(composerImageUrl || composerVideoUrl) && (
                    <div className="relative">
                      <RichMediaViewer
                        imageUrl={composerImageUrl}
                        videoUrl={composerVideoUrl}
                        alt={composerTitle || 'Draft attachment'}
                        compact
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setComposerImageUrl('');
                          setComposerVideoUrl('');
                        }}
                        className="mt-1.5 text-[11px] font-semibold text-red-700 hover:underline"
                      >
                        {t('Remove attached media', 'संलग्न मिडिया हटाउनुहोस्')}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#102A43] cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                        <span>
                          {uploadingKind === 'image'
                            ? t('Uploading...', 'अपलोड हुँदै...')
                            : t('Photo', 'फोटो')}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={(e) => handleUploadMedia('image', e.target.files?.[0], 'composer')}
                        />
                      </label>

                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#102A43] cursor-pointer">
                        <Video className="w-3.5 h-3.5 text-[#2385D1]" aria-hidden="true" />
                        <span>
                          {uploadingKind === 'video'
                            ? t('Uploading...', 'अपलोड हुँदै...')
                            : t('Video', 'भिडियो')}
                        </span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="sr-only"
                          onChange={(e) => handleUploadMedia('video', e.target.files?.[0], 'composer')}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setShowMediaInputs((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:text-[#102A43]"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('Paste Link / YouTube', 'लिङ्क / युट्युब')}</span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={publishing}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold disabled:opacity-60"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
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
                <div className="font-display font-semibold text-sm text-[#102A43]">
                  {t(
                    'Join as a Partner & Member — Share Videos, Photos, Guides & Q&A',
                    'साझेदार तथा सदस्यका रूपमा जोडिनुहोस् — भिडियो, फोटो, गाइड र प्रश्नोत्तर साझा गर्नुहोस्'
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t(
                    'Sign in with Google or email to post updates, follow partners, and ask or answer questions.',
                    'पोस्ट साझा गर्न, साझेदार फलो गर्न र प्रश्नोत्तर गर्न Google वा इमेलबाट लगइन गर्नुहोस्।'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/login"
                  className="px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                >
                  {t('Sign In', 'लगइन')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
                >
                  {t('Register', 'दर्ता')}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feed Tabs & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    scope === tab.key
                      ? 'bg-[#102A43] text-white'
                      : 'bg-[#F5F8FC] text-slate-600 hover:text-[#102A43]'
                  }`}
                >
                  {t(tab.en, tab.ne)}
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {scope !== 'notices' && (
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                aria-label={t('Filter topic', 'विषय छान्नुहोस्')}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-[#102A43]"
              >
                <option value="All">{t('All Topics', 'सबै विषय')}</option>
                {availableTopics.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            )}
            <div className="relative flex-1 sm:w-44">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('Filter feed...', 'खोज्नुहोस्...')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[#102A43]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Feed Stream */}
      {loadingFeed ? (
        <div className="space-y-4">
          <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : scope === 'following' && !user ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <div className="font-display font-semibold text-base text-[#102A43]">
            {t('Sign in to see posts from Partners & Members you follow', 'फलो गरिएका साझेदारहरूको पोस्ट हेर्न लगइन गर्नुहोस्')}
          </div>
          <p className="text-xs text-slate-600">
            {t(
              'Once you follow partners across Nepal, their video guides, answers, and updates will appear here.',
              'तपाईंले साझेदारहरूलाई फलो गरेपछि उहाँहरूका भिडियो, गाइड र उत्तरहरू यहाँ देखिनेछन्।'
            )}
          </p>
          <div className="flex justify-center gap-2">
            <Link to="/login" className="px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg">
              {t('Sign In', 'लगइन')}
            </Link>
            <Link to="/partners" className="px-4 py-2 border border-slate-300 text-[#102A43] text-xs font-semibold rounded-lg">
              {t('Browse Partners', 'साझेदार हेर्नुहोस्')}
            </Link>
          </div>
        </div>
      ) : scope === 'following' && user && followingUids.length === 0 && posts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <div className="font-display font-semibold text-base text-[#102A43]">
            {t('Your Following feed is ready', 'तपाईंको फलोइङ फिड तयार छ')}
          </div>
          <p className="text-xs text-slate-600">
            {t(
              'Follow verified partners in Our Partner Directory or click Follow on any post to build your personalized Home feed.',
              'आफ्नो फिडमा पोस्टहरू हेर्न हाम्रो साझेदार निर्देशिकाबाट वा कुनै पनि पोस्टबाट साझेदारहरूलाई फलो गर्नुहोस्।'
            )}
          </p>
          <Link
            to="/partners"
            className="inline-block px-4 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
          >
            {t('Discover Partners to Follow', 'साझेदारहरू खोज्नुहोस्')}
          </Link>
        </div>
      ) : combinedStream.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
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
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#159447]/15 text-[#159447] flex items-center justify-center shrink-0">
                        <Megaphone className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#159447] flex flex-wrap items-center gap-1.5">
                          <span>{n.category || t('Verified Notice', 'प्रमाणित सूचना')}</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-slate-600 font-normal truncate">{n.sourceName}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {n.publishedDate}
                          {n.nepaliDate ? ` · ${n.nepaliDate}` : ''}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/news/${n.slug}`}
                      className="text-xs font-semibold text-[#2385D1] hover:underline whitespace-nowrap shrink-0"
                    >
                      {t('Notice Page →', 'सूचना पृष्ठ →')}
                    </Link>
                  </div>

                  <div>
                    <Link to={`/news/${n.slug}`} className="group">
                      <h3 className="font-display font-bold text-lg text-[#102A43] group-hover:text-[#159447] leading-snug">
                        {t(n.titleEn, n.titleNe)}
                      </h3>
                    </Link>
                    <p className="text-sm text-slate-700 mt-1.5 leading-relaxed whitespace-pre-line">
                      {t(n.bodyEn || n.summaryEn, n.bodyNe || n.summaryNe)}
                    </p>
                  </div>

                  <RichMediaViewer
                    imageUrl={n.imageUrl}
                    videoUrl={n.videoUrl}
                    alt={t(n.titleEn, n.titleNe)}
                  />

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <Link
                      to={`/news/${n.slug}`}
                      className="font-semibold text-[#159447] hover:underline"
                    >
                      {t('Read Full Official Advisory →', 'पूर्ण आधिकारिक सूचना पढ्नुहोस् →')}
                    </Link>
                    {getSafeUrl(n.sourceUrl) && (
                      <a
                        href={getSafeUrl(n.sourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#2385D1] hover:underline"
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
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Link
                      to={`/partners/${encodeURIComponent(post.authorUid)}`}
                      className="shrink-0"
                    >
                      <AvatarCircle name={post.authorName} avatarUrl={post.authorAvatarUrl} />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <Link
                          to={`/partners/${encodeURIComponent(post.authorUid)}`}
                          className="font-display font-bold text-sm text-[#102A43] hover:text-[#159447] hover:underline truncate"
                        >
                          {post.authorName}
                        </Link>
                        {post.authorIsMentor && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#159447]">
                            <Award className="w-3 h-3" aria-hidden="true" />
                            <span>{t('Our Partner', 'साझेदार')}</span>
                          </span>
                        )}
                        {post.isPinned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2385D1]">
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            <span>{t('Pinned', 'पिन गरिएको')}</span>
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 truncate">
                        {[post.authorPosition, post.authorOfficeName].filter(Boolean).join(' · ') ||
                          post.authorHeadline}
                      </div>

                      <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>{getPostTypeLabel(post.postType, t)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatShortDate(post.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(!profile || profile.uid !== post.authorUid) && (
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(post.authorUid)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          post.isFollowingAuthor
                            ? 'bg-[#F5F8FC] border border-slate-300 text-[#102A43]'
                            : 'bg-[#102A43] text-white hover:bg-[#1B3B5A]'
                        }`}
                      >
                        {post.isFollowingAuthor ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                            <span>{t('Following', 'फलो गरिएको')}</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Follow', 'फलो')}</span>
                          </>
                        )}
                      </button>
                    )}

                    {canEditOrDelete && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPostId(post.id);
                            setEditPostTitle(post.title);
                            setEditPostContent(post.content);
                            setEditPostImageUrl(post.imageUrl);
                            setEditPostVideoUrl(post.videoUrl);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#102A43]"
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
                              className="px-1.5 py-1 rounded border border-slate-200 text-slate-600"
                            >
                              {t('No', 'होइन')}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePostId(post.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
                            aria-label="Delete post"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Body or Inline Edit Mode */}
                {editingPostId === post.id ? (
                  <div className="p-3.5 bg-[#F5F8FC] border border-slate-200 rounded-xl space-y-2.5">
                    <input
                      type="text"
                      value={editPostTitle}
                      onChange={(e) => setEditPostTitle(e.target.value)}
                      placeholder={t('Title (optional)', 'शीर्षक')}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-semibold"
                    />
                    <textarea
                      rows={3}
                      value={editPostContent}
                      onChange={(e) => setEditPostContent(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editPostImageUrl}
                        onChange={(e) => setEditPostImageUrl(e.target.value)}
                        placeholder="Image URL"
                        className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={editPostVideoUrl}
                        onChange={(e) => setEditPostVideoUrl(e.target.value)}
                        placeholder="Video / YouTube URL"
                        className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-medium text-[#2385D1] cursor-pointer hover:underline">
                          + Photo
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => handleUploadMedia('image', e.target.files?.[0], 'edit')}
                          />
                        </label>
                        <label className="text-xs font-medium text-[#2385D1] cursor-pointer hover:underline">
                          + Video
                          <input
                            type="file"
                            accept="video/mp4,video/webm"
                            className="sr-only"
                            onChange={(e) => handleUploadMedia('video', e.target.files?.[0], 'edit')}
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPostId(null)}
                          className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-600"
                        >
                          {t('Cancel', 'रद्द')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEditPost(post.id)}
                          className="px-3.5 py-1.5 bg-[#159447] text-white rounded-lg text-xs font-semibold"
                        >
                          {t('Save Changes', 'परिवर्तन सुरक्षित गर्नुहोस्')}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {post.title && (
                      <h3 className="font-display font-bold text-base sm:text-lg text-[#102A43] leading-snug">
                        {post.title}
                      </h3>
                    )}
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {post.content}
                    </p>
                    <RichMediaViewer
                      imageUrl={post.imageUrl}
                      videoUrl={post.videoUrl}
                      alt={post.title || `${post.authorName} post`}
                    />
                  </div>
                )}

                {/* Engagement Bar */}
                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(post.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors ${
                        post.isLikedByMe
                          ? 'bg-[#159447]/10 border-[#159447]/30 text-[#159447] font-semibold'
                          : 'bg-white border-slate-200 text-slate-600 hover:text-[#102A43]'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#102A43]"
                    >
                      <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {t('Comments & Replies', 'टिप्पणी र उत्तर')} ({post.comments.length})
                      </span>
                    </button>
                  </div>

                  <Link
                    to={`/partners/${encodeURIComponent(post.authorUid)}`}
                    className="text-xs font-medium text-[#2385D1] hover:underline"
                  >
                    {t('View Partner Profile →', 'साझेदार प्रोफाइल →')}
                  </Link>
                </div>

                {/* Replies & Answer Section */}
                {(commentsExpanded || openCommentsIds[post.id]) && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    {post.comments.length > 0 && (
                      <div className="space-y-2.5">
                        {post.comments.map((c) => (
                          <div
                            key={c.id}
                            className="p-3 rounded-xl bg-[#F5F8FC] border border-slate-200/80 flex items-start gap-2.5"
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
                                    className="font-semibold text-[#102A43] hover:underline"
                                  >
                                    {c.authorName}
                                  </Link>
                                  {c.isMentorReply && (
                                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#159447]">
                                      <Award className="w-3 h-3" aria-hidden="true" />
                                      <span>{t('Partner Reply', 'साझेदार उत्तर')}</span>
                                    </span>
                                  )}
                                  <span className="text-[11px] text-slate-400">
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
                                    className="text-[11px] text-slate-400 hover:text-red-700"
                                    aria-label="Remove reply"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm text-slate-700 mt-1 whitespace-pre-line leading-relaxed">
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
                            className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                          />
                          <button
                            type="submit"
                            disabled={submittingReplyId === post.id}
                            className="px-3.5 py-2 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold rounded-lg whitespace-nowrap disabled:opacity-60"
                          >
                            {submittingReplyId === post.id
                              ? t('Sending...', 'पठाइँदै...')
                              : t('Reply', 'उत्तर पठाउनुहोस्')}
                          </button>
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={replyAsMentor[post.id] !== false}
                            onChange={(e) =>
                              setReplyAsMentor((prev) => ({
                                ...prev,
                                [post.id]: e.target.checked,
                              }))
                            }
                            className="accent-[#159447]"
                          />
                          <span>
                            {t('Answer / Reply as Our Partner', 'हाम्रो साझेदारका रूपमा उत्तर दिनुहोस्')}
                          </span>
                        </label>
                      </form>
                    ) : (
                      <div className="text-xs text-slate-500">
                        <Link to="/login" className="text-[#2385D1] font-semibold hover:underline">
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
    </div>
  );
}
