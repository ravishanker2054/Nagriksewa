import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Expand,
  Flag,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  PenSquare,
  Pin,
  Search,
  Send,
  Share2,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useLanguage } from '../../context/LanguageContext';
import { parseJsonResponse } from '../../lib/api';
import { getSafeUrl, extractYouTubeEmbedUrl, isDirectVideoUrl } from '../../lib/media';
import { getStaticCommunityPosts } from '../../lib/staticBootstrap';
import type { CommunityPostItem } from '../CommunityFeedSection';
import { MessageComposerModal, type MessageRecipient } from '../MessageComposerModal';
import { RichMediaViewer } from '../RichMediaViewer';
import { SafeImage } from '../SafeImage';
import { HomeOnePageModal } from './HomeOnePageModal';

export interface HomeFeedPost extends CommunityPostItem {
  accountType?: 'official' | 'partner' | 'shop' | 'person' | string;
  location?: string;
  audience?: 'public' | 'followers' | 'friends' | string;
  sharedNoticeId?: number | null;
  batchGroupId?: number | null;
  batchGroupName?: string;
  sharedNotice?: {
    id: number;
    slug: string;
    titleEn: string;
    titleNe: string;
    category: string;
    sourceName: string;
    publishedDate: string;
  } | null;
  savesCount?: number;
  isSavedByMe?: boolean;
  isFriendAuthor?: boolean;
}

type FeedTab = 'for_you' | 'following' | 'friends' | 'batches' | 'partners' | 'official' | 'latest' | 'saved';

interface HomeSocialCommunitySectionProps {
  onOpenNoticeById?: (noticeId: number) => void;
  onOpenAuthorProfile?: (authorUid: string) => void;
  guidedMode?: boolean;
}

const FEED_TABS: { key: FeedTab; labelNe: string; labelEn: string }[] = [
  { key: 'for_you', labelNe: 'तपाईंको लागि', labelEn: 'For You' },
  { key: 'following', labelNe: 'फलो गरिएको', labelEn: 'Following' },
  { key: 'friends', labelNe: 'साथीहरू', labelEn: 'Friends' },
  { key: 'batches', labelNe: 'ब्याच पोस्ट', labelEn: 'Batch Posts' },
  { key: 'partners', labelNe: 'साझेदार', labelEn: 'Partners' },
  { key: 'official', labelNe: 'NagrikSewa Official', labelEn: 'NagrikSewa Official' },
  { key: 'latest', labelNe: 'भर्खरै', labelEn: 'Latest' },
  { key: 'saved', labelNe: 'सेभ गरिएको', labelEn: 'Saved' },
];

const COMPOSER_MODES: {
  key: 'guide' | 'photo' | 'video' | 'reel' | 'question';
  labelNe: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}[] = [
  { key: 'guide', labelNe: 'पोस्ट लेख्नुहोस्', labelEn: 'Write Post', icon: PenSquare, iconColor: 'text-[#1877F2]' },
  { key: 'photo', labelNe: 'फोटो', labelEn: 'Photo', icon: ImageIcon, iconColor: 'text-[#45BD62]' },
  { key: 'video', labelNe: 'भिडियो', labelEn: 'Video', icon: Video, iconColor: 'text-[#F3425F]' },
  { key: 'reel', labelNe: 'रिल (९:१६)', labelEn: 'Create Reel', icon: Video, iconColor: 'text-[#F02849]' },
  { key: 'question', labelNe: 'प्रश्न सोध्नुहोस्', labelEn: 'Ask Question', icon: HelpCircle, iconColor: 'text-[#1877F2]' },
];

const DEFAULT_TOPICS = [
  'General',
  'Lok Sewa / PSC',
  'Passport & NID',
  'Business & Tax',
  'Education & NOC',
  'Land & Property',
  'Transport',
  'Foreign Employment',
];

function formatRelativeOrDate(iso: string, lang: 'en' | 'ne'): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const diffMin = Math.floor((Date.now() - dt.getTime()) / 60000);
  if (diffMin < 1) return lang === 'ne' ? 'अहिले भर्खर' : 'Just now';
  if (diffMin < 60) return lang === 'ne' ? `${diffMin} मिनेट अघि` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'ne' ? `${diffHr} घण्टा अघि` : `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays <= 7) return lang === 'ne' ? `${diffDays} दिन अघि` : `${diffDays}d ago`;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getAccountTypeLabel(
  accountType: string | undefined,
  isOfficial: boolean,
  isPartner: boolean,
  t: (en: string, ne: string) => string
): string {
  if (accountType === 'official' || isOfficial) return t('Official', 'आधिकारिक');
  if (accountType === 'partner' || isPartner) return t('Partner', 'साझेदार');
  if (accountType === 'shop') return t('Local Shop', 'स्थानीय पसल');
  return t('Citizen', 'नागरिक');
}

export function HomeSocialCommunitySection({
  onOpenNoticeById,
  onOpenAuthorProfile,
  guidedMode = false,
}: HomeSocialCommunitySectionProps) {
  const { user, profile, authFetch } = useAuth();
  const { communityTopics } = useData();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const [posts, setPosts] = useState<HomeFeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeTab, setActiveTab] = useState<FeedTab>('for_you');
  const [topicFilter, setTopicFilter] = useState('All');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  // Batch Groups + Direct Message State
  const [batchGroups, setBatchGroups] = useState<
    {
      id: number;
      name: string;
      category?: string;
      privacy?: string;
      isMember?: boolean;
      isOwner?: boolean;
      memberCount?: number;
      postsCount?: number;
    }[]
  >([]);
  const [selectedBatchFilterId, setSelectedBatchFilterId] = useState<number | null>(null);
  const [joiningBatchId, setJoiningBatchId] = useState<number | null>(null);
  const [composerBatchId, setComposerBatchId] = useState('');
  const [messageTarget, setMessageTarget] = useState<MessageRecipient | null>(null);

  // Composer State
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState<'guide' | 'photo' | 'video' | 'reel' | 'question'>('guide');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [topic, setTopic] = useState('General');
  const [location, setLocation] = useState('');
  const [audience, setAudience] = useState<'public' | 'followers' | 'friends'>('public');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState<'image' | 'video' | null>(null);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [composerError, setComposerError] = useState('');
  const [composerSuccess, setComposerSuccess] = useState('');

  // Post Interactions State
  const [expandedPostIds, setExpandedPostIds] = useState<Record<number, boolean>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<number | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [submittingCommentId, setSubmittingCommentId] = useState<number | null>(null);
  const [openMenuPostId, setOpenMenuPostId] = useState<number | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<number | null>(null);

  // Media Lightbox & Report Modal State
  const [lightboxMedia, setLightboxMedia] = useState<{
    type: 'image' | 'video';
    url: string;
    title: string;
  } | null>(null);
  const [reportingPost, setReportingPost] = useState<HomeFeedPost | null>(null);
  const [reportReason, setReportReason] = useState('misleading');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportDoneMsg, setReportDoneMsg] = useState('');

  const topicChoices = useMemo(() => {
    if (communityTopics.length > 0) return communityTopics.map((tp) => tp.nameEn);
    return DEFAULT_TOPICS;
  }, [communityTopics]);

  const postableBatches = useMemo(
    () =>
      [...batchGroups]
        .filter((bg) => bg.isMember || bg.isOwner || bg.privacy !== 'friends')
        .sort((a, b) => Number(Boolean(b.isMember || b.isOwner)) - Number(Boolean(a.isMember || a.isOwner))),
    [batchGroups]
  );

  const occupationalBatches = useMemo(() => {
    const occ = batchGroups.filter(
      (bg) =>
        (bg.category || '').startsWith('Occupation:') ||
        /occupation|employee|business|student|technical|health|legal|profession/i.test(bg.category || '')
    );
    return occ.length > 0 ? occ : batchGroups.slice(0, 6);
  }, [batchGroups]);

  const loadBatchGroups = useCallback(async () => {
    try {
      const r = await authFetch('/api/batch-groups');
      if (!r.ok) return;
      const d = await parseJsonResponse<{ groups?: typeof batchGroups }>(r);
      if (Array.isArray(d?.groups)) {
        setBatchGroups(d.groups);
      }
    } catch {
      // ignore background batch load error
    }
  }, [authFetch]);

  useEffect(() => {
    loadBatchGroups();
  }, [loadBatchGroups, user?.uid]);

  const handleQuickJoinBatch = async (batchId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setJoiningBatchId(batchId);
    try {
      const res = await authFetch(`/api/batch-groups/${batchId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberUid: user.uid }),
      });
      if (res.ok) {
        await loadBatchGroups();
      }
    } finally {
      setJoiningBatchId(null);
    }
  };

  const loadFeed = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const params = new URLSearchParams();
        params.set('tab', activeTab);
        params.set('page', String(targetPage));
        params.set('limit', '8');
        if (topicFilter !== 'All') params.set('topic', topicFilter);
        if (selectedBatchFilterId) params.set('batchGroupId', String(selectedBatchFilterId));
        if (searchText.trim()) params.set('q', searchText.trim());

        const res = await authFetch(`/api/community/feed?${params.toString()}`);
        const data = res.ok
          ? await parseJsonResponse<{
              posts?: HomeFeedPost[];
              total?: number;
              page?: number;
              totalPages?: number;
              hasMore?: boolean;
            }>(res)
          : null;

        if (data && Array.isArray(data.posts)) {
          setPosts((prev) => (append ? [...prev, ...data.posts!] : data.posts!));
          setPage(data.page || targetPage);
          setTotalPages(data.totalPages || 1);
          setTotalPosts(data.total ?? data.posts.length);
          setHasMore(Boolean(data.hasMore));
        } else {
          const fallback = getStaticCommunityPosts({
            topic: topicFilter !== 'All' ? topicFilter : undefined,
            q: searchText.trim() || undefined,
          });
          setPosts(fallback);
          setPage(1);
          setTotalPages(1);
          setTotalPosts(fallback.length);
          setHasMore(false);
        }
      } catch {
        const fallback = getStaticCommunityPosts();
        setPosts(fallback);
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [authFetch, activeTab, topicFilter, selectedBatchFilterId, searchText]
  );

  useEffect(() => {
    loadFeed(1, false);
  }, [loadFeed]);

  useEffect(() => {
    if (openMenuPostId === null) return;
    const handleOutsidePointer = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest(`[data-post-menu="${openMenuPostId}"]`)) {
        setOpenMenuPostId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuPostId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsidePointer);
    document.addEventListener('touchstart', handleOutsidePointer, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsidePointer);
      document.removeEventListener('touchstart', handleOutsidePointer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuPostId]);

  const handleUploadMedia = async (kind: 'image' | 'video', file?: File) => {
    if (!file) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setUploadingMedia(kind);
    setComposerError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed.');
      if (kind === 'image') {
        setImageUrl(data.url);
        if (postType === 'guide') setPostType('photo');
      } else {
        setVideoUrl(data.url);
        if (postType !== 'reel') setPostType('video');
      }
    } catch (err: unknown) {
      setComposerError(err instanceof Error ? err.message : t('Unable to upload file.', 'फाइल अपलोड हुन सकेन।'));
    } finally {
      setUploadingMedia(null);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setComposerError('');
    setComposerSuccess('');
    setSubmittingPost(true);
    try {
      const res = await authFetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postType,
          title: title.trim(),
          content: content.trim(),
          topic,
          location: location.trim(),
          audience,
          batchGroupId: composerBatchId ? Number(composerBatchId) : null,
          imageUrl: imageUrl.trim(),
          videoUrl: videoUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to publish post.');

      setTitle('');
      setContent('');
      setLocation('');
      setImageUrl('');
      setVideoUrl('');
      setComposerBatchId('');
      setComposerOpen(false);
      setComposerSuccess(t('Your post is live in the community feed!', 'तपाईंको पोस्ट समुदाय फिडमा प्रकाशित भयो!'));
      window.setTimeout(() => setComposerSuccess(''), 3500);
      await Promise.all([loadFeed(1, false), loadBatchGroups()]);
    } catch (err: unknown) {
      setComposerError(err instanceof Error ? err.message : t('Post failed.', 'पोस्ट गर्न सकिएन।'));
    } finally {
      setSubmittingPost(false);
    }
  };

  const toggleLike = async (postId: number) => {
    if (!user) {
      navigate('/login');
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

  const toggleSave = async (postId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch(`/api/community/posts/${postId}/save`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, isSavedByMe: data.saved, savesCount: data.savesCount } : p
        )
      );
    }
  };

  const toggleFollowAuthor = async (authorUid: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch(`/api/partners/${encodeURIComponent(authorUid)}/follow`, {
      method: 'POST',
    });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.authorUid === authorUid ? { ...p, isFollowingAuthor: data.following } : p
        )
      );
    }
  };

  const submitComment = async (postId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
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
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, comments: [...p.comments, data.comment] } : p
          )
        );
      }
    } finally {
      setSubmittingCommentId(null);
    }
  };

  const deletePost = async (postId: number) => {
    const res = await authFetch(`/api/community/posts/${postId}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setOpenMenuPostId(null);
    }
  };

  const sharePost = async (post: HomeFeedPost) => {
    const shareUrl = `${window.location.origin}/#post-${post.id}`;
    const shareTitle = post.title || post.authorName;
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: (post.content || '').slice(0, 140), url: shareUrl });
        return;
      } catch {
        // ignore cancel
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedPostId(post.id);
      window.setTimeout(() => setCopiedPostId((c) => (c === post.id ? null : c)), 2000);
    } catch {
      // ignore
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingPost) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await authFetch(`/api/community/posts/${reportingPost.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reportReason, details: reportDetails.trim() }),
      });
      if (res.ok) {
        setReportDoneMsg(
          t(
            'Thank you. Our moderation team will review this post promptly.',
            'धन्यवाद। हाम्रो मोडरेसन टोलीले यस पोस्टको छिट्टै समीक्षा गर्नेछ।'
          )
        );
        window.setTimeout(() => {
          setReportingPost(null);
          setReportDoneMsg('');
          setReportDetails('');
        }, 1600);
      }
    } finally {
      setSubmittingReport(false);
    }
  };

  const isStaff = Boolean(
    profile && ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(profile.role)
  );

  return (
    <div id="community-feed" className="space-y-5">
      {/* Guided Mode Helper */}
      {guidedMode && (
        <div className="p-5 rounded-2xl bg-[#E7F3FF] border border-[#1877F2]/30 text-[15px] sm:text-base text-[#050505]">
          <span className="font-extrabold text-[#1877F2]">{t('Guided Tip:', 'सहयोग सुझाव:')}</span>{' '}
          {t(
            'Use the box below to ask any service question or browse verified advice from NagrikSewa Partners and citizens.',
            'कुनै पनि सरकारी वा अनलाइन कामबारे प्रश्न सोध्न तलको "पोस्ट लेख्नुहोस्" वा "प्रश्न सोध्नुहोस्" बटन थिच्नुहोस्।'
          )}
        </div>
      )}

      {/* FORMAL HIGHLIGHT HEADING BEFORE POST COMPOSER */}
      <div className="bg-white border border-[#CED0D4] rounded-2xl p-6 sm:p-7 shadow-sm border-l-4 border-l-[#1877F2] space-y-2.5">
        <div className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span>{t('Citizen Community Forum · Post or Ask', 'नागरिक समुदाय मञ्च · पोस्ट र जिज्ञासा')}</span>
        </div>
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-[2.1rem] text-[#050505] leading-tight">
          {t(
            'Post Now or Ask Citizen Questions',
            'अहिले पोस्ट गर्नुहोस् वा नागरिक प्रश्न सोध्नुहोस्'
          )}
        </h2>
      </div>

      {/* SECTION C: FACEBOOK-STYLE POST COMPOSER */}
      <div className="bg-white border border-[#CED0D4] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3.5">
          {getSafeUrl(profile?.avatarUrl) ? (
            <img
              src={getSafeUrl(profile?.avatarUrl)}
              alt={profile?.fullName || 'User'}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-[#CED0D4] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#1877F2] text-white font-extrabold text-base flex items-center justify-center shrink-0">
              {(profile?.fullName || 'NS').slice(0, 2).toUpperCase()}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (!user) {
                navigate('/login');
                return;
              }
              setComposerOpen((o) => !o);
            }}
            className="flex-1 min-h-[52px] text-left px-5 py-3 rounded-full bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[15px] sm:text-[17px] text-[#65676B] font-medium transition-colors"
          >
            {user
              ? t(
                  `What's on your mind, ${profile?.fullName?.split(' ')[0] || 'Citizen'}? Ask a question, share a guide, or post a Reel...`,
                  `${profile?.fullName?.split(' ')[0] || 'नागरिक'} जी, सेवा अनुभव, प्रश्न वा गाइड साझा गर्नुहोस्...`
                )
              : t(
                  'Sign in to write a post, upload photo/reel, or ask a question...',
                  'पोस्ट लेख्न, फोटो/रिल राख्न वा प्रश्न सोध्न लगइन गर्नुहोस्...'
                )}
          </button>
        </div>

        {/* Quick Composer Mode Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-[#E4E6EB]">
          {COMPOSER_MODES.map((m) => {
            const Icon = m.icon;
            const active = composerOpen && postType === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  if (!user) {
                    navigate('/login');
                    return;
                  }
                  setPostType(m.key);
                  setComposerOpen(true);
                }}
                className={`min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm sm:text-[15px] font-bold transition-colors last:col-span-2 sm:last:col-span-1 ${
                  active
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-[#F0F2F5] text-[#050505] hover:bg-[#E4E6EB]'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${active ? 'text-white' : m.iconColor}`}
                  aria-hidden="true"
                />
                <span className="truncate">{lang === 'ne' ? m.labelNe : m.labelEn}</span>
              </button>
            );
          })}
        </div>

        {composerSuccess && (
          <div className="p-3.5 rounded-xl bg-[#42B72A]/15 border border-[#42B72A]/40 text-sm sm:text-base font-bold text-[#1D7A0B]">
            {composerSuccess}
          </div>
        )}

        {/* Expanded Full Composer Form */}
        {composerOpen && (
          <form onSubmit={handlePublishPost} className="pt-4 border-t border-[#E4E6EB] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
                {t('Create Community Post', 'नयाँ समुदाय पोस्ट तयार गर्नुहोस्')}
              </span>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#E4E6EB] hover:bg-[#D8DADF] text-sm font-bold text-[#050505]"
              >
                {t('Close', 'बन्द गर्नुहोस्')}
              </button>
            </div>

            {composerError && (
              <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-700">
                {composerError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                aria-label={t('Topic', 'विषय')}
                className="min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-semibold text-[#050505]"
              >
                {topicChoices.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>

              <div className="relative">
                <MapPin className="w-4 h-4 text-[#65676B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={t('Add Location (e.g. Kathmandu, Sarlahi)', 'स्थान थप्नुहोस् (जस्तै: काठमाडौं)')}
                  className="w-full min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl pl-10 pr-3.5 py-2.5 text-sm sm:text-[15px] text-[#050505]"
                />
              </div>

              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as 'public' | 'followers' | 'friends')}
                aria-label={t('Select Audience', 'दर्शक छान्नुहोस्')}
                className="min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-semibold text-[#050505]"
              >
                <option value="public">{t('Audience: Public', 'दर्शक: सबैका लागि (Public)')}</option>
                <option value="followers">{t('Audience: Followers', 'दर्शक: फलोअरहरू मात्र')}</option>
                <option value="friends">{t('Audience: Friends Only', 'दर्शक: साथीहरू मात्र')}</option>
              </select>

              <select
                value={composerBatchId}
                onChange={(e) => setComposerBatchId(e.target.value)}
                aria-label={t('Post to Batch Group', 'ब्याच समूहमा पोस्ट गर्नुहोस्')}
                className="min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-semibold text-[#050505]"
              >
                <option value="">{t('Post to: General Community', 'पोस्ट स्थान: सामान्य समुदाय')}</option>
                {postableBatches.map((bg) => (
                  <option key={bg.id} value={String(bg.id)}>
                    {t('Batch:', 'ब्याच:')} {bg.name}
                    {bg.isMember || bg.isOwner ? ` (${t('Joined', 'सदस्य')})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                postType === 'question'
                  ? t('Question headline (optional)', 'प्रश्नको शीर्षक (ऐच्छिक)')
                  : t('Headline (optional)', 'शीर्षक (ऐच्छिक)')
              }
              className="w-full min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-4 py-2.5 text-base font-bold text-[#050505]"
            />

            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                postType === 'question'
                  ? t('Explain your question clearly so partners and citizens can help...', 'आफ्नो प्रश्न स्पष्ट रूपमा लेख्नुहोस् ताकि साझेदार र नागरिकले सहयोग गर्न सकून्...')
                  : t('Write your update, document tip, or community experience in Nepali or English...', 'नेपाली वा अंग्रेजीमा आफ्नो जानकारी, अनुभव वा गाइड लेख्नुहोस्...')
              }
              className="w-full bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-4 py-3 text-base text-[#050505] focus:outline-none focus:border-[#1877F2] focus:bg-white"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="min-h-[50px] inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-sm sm:text-base font-bold cursor-pointer transition-colors shadow-xs">
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {uploadingMedia === 'image'
                    ? t('Uploading Photo...', 'फोटो अपलोड हुँदैछ...')
                    : imageUrl
                      ? t('Change Photo', 'फोटो बदल्नुहोस्')
                      : t('Upload Photo (All Formats)', 'फोटो अपलोड गर्नुहोस्')}
                </span>
                <input
                  type="file"
                  accept="image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff,.svg"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = '';
                    handleUploadMedia('image', file);
                  }}
                />
              </label>

              <label className="min-h-[50px] inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm sm:text-base font-bold cursor-pointer transition-colors shadow-xs">
                <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {uploadingMedia === 'video'
                    ? t('Uploading Video...', 'भिडियो अपलोड हुँदैछ...')
                    : videoUrl
                      ? t('Change Video', 'भिडियो बदल्नुहोस्')
                      : t('Upload Video / Reel (All Formats)', 'भिडियो / रिल अपलोड गर्नुहोस्')}
                </span>
                <input
                  type="file"
                  accept="video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.3gp,.3g2,.ogv,.ogg,.mpeg,.mpg,.flv,.wmv,.ts"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = '';
                    handleUploadMedia('video', file);
                  }}
                />
              </label>
            </div>

            {(imageUrl || videoUrl) && (
              <div className="p-3 rounded-2xl bg-[#F0F2F5] border border-[#CED0D4] space-y-2.5">
                <RichMediaViewer
                  imageUrl={imageUrl}
                  videoUrl={videoUrl}
                  alt={title || t('Uploaded media preview', 'अपलोड गरिएको मिडिया')}
                  compact
                />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Remove Photo', 'फोटो हटाउनुहोस्')}</span>
                    </button>
                  )}
                  {videoUrl && (
                    <button
                      type="button"
                      onClick={() => setVideoUrl('')}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Remove Video', 'भिडियो हटाउनुहोस्')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="submit"
                disabled={submittingPost}
                className="min-h-[50px] inline-flex items-center gap-2.5 px-7 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-base font-extrabold disabled:opacity-60 transition-colors shadow-sm"
              >
                <Send className="w-5 h-5" aria-hidden="true" />
                <span>{submittingPost ? t('Publishing...', 'प्रकाशन हुँदैछ...') : t('Publish Post', 'पोस्ट प्रकाशित गर्नुहोस्')}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* SECTION B: SOCIAL FEED FILTER TABS & SEARCH */}
      <div className="bg-white border border-[#CED0D4] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist">
          {FEED_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.key);
                  if (tab.key !== 'batches') {
                    setSelectedBatchFilterId(null);
                  }
                }}
                className={`min-h-[42px] px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-[15px] font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-[#E4E6EB] text-[#050505] hover:bg-[#D8DADF]'
                }`}
              >
                {lang === 'ne' ? tab.labelNe : tab.labelEn}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-5 h-5 text-[#65676B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t('Search posts, batches, or people...', 'पोस्ट, ब्याच वा व्यक्ति खोज्नुहोस्...')}
              className="w-full min-h-[46px] bg-[#F0F2F5] border border-[#CED0D4] rounded-full pl-11 pr-4 py-2 text-sm sm:text-[15px] text-[#050505] placeholder:text-[#65676B]"
            />
          </div>
          {(activeTab === 'batches' || selectedBatchFilterId !== null) && batchGroups.length > 0 && (
            <select
              value={selectedBatchFilterId ? String(selectedBatchFilterId) : ''}
              onChange={(e) => setSelectedBatchFilterId(e.target.value ? Number(e.target.value) : null)}
              aria-label={t('Filter by Batch Group', 'ब्याच समूह छान्नुहोस्')}
              className="min-h-[46px] sm:w-56 bg-[#EBF4FF] border border-[#1877F2]/40 rounded-xl px-3.5 py-2 text-sm font-bold text-[#0B2D6B]"
            >
              <option value="">{t('All Batch Groups', 'सबै ब्याच समूह')}</option>
              {batchGroups.map((bg) => (
                <option key={bg.id} value={String(bg.id)}>
                  {bg.name} {typeof bg.postsCount === 'number' ? `(${bg.postsCount})` : ''}
                </option>
              ))}
            </select>
          )}
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label={t('Filter by topic', 'विषय छान्नुहोस्')}
            className="min-h-[46px] sm:w-48 bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-3.5 py-2 text-sm sm:text-[15px] font-bold text-[#050505]"
          >
            <option value="All">{t('All Topics', 'सबै विषय')}</option>
            {topicChoices.map((tp) => (
              <option key={tp} value={tp}>
                {tp}
              </option>
            ))}
          </select>
        </div>

        {/* Occupational Batch Quick Join, Filter & Post Strip */}
        {occupationalBatches.length > 0 && (
          <div className="pt-2.5 border-t border-[#E4E6EB] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#0B2D6B]">
                <Users className="w-3.5 h-3.5 text-[#1877F2]" aria-hidden="true" />
                <span>{t('Occupational Batches (Join, View Posts & Post)', 'पेशागत ब्याचहरू (जोडिनुहोस्, पोस्ट हेर्नुहोस् र लेख्नुहोस्)')}</span>
              </div>
              {selectedBatchFilterId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBatchFilterId(null);
                    setActiveTab('for_you');
                  }}
                  className="text-xs font-bold text-[#1877F2] hover:underline"
                >
                  {t('Clear Batch Filter', 'ब्याच फिल्टर हटाउनुहोस्')}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {occupationalBatches.map((bg) => {
                const isSelected = activeTab === 'batches' && selectedBatchFilterId === bg.id;
                const joined = Boolean(bg.isMember || bg.isOwner);
                return (
                  <div
                    key={bg.id}
                    className={`inline-flex items-center gap-1 rounded-xl border p-1 shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#0B2D6B] border-[#0B2D6B] text-white'
                        : 'bg-[#F4F8FF] border-[#D4E4F8] text-[#0B2D6B]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('batches');
                        setSelectedBatchFilterId((cur) => (cur === bg.id ? null : bg.id));
                      }}
                      className="px-2.5 py-1 text-xs font-extrabold whitespace-nowrap hover:underline"
                      title={t('View posts in this batch', 'यस ब्याचका पोस्ट हेर्नुहोस्')}
                    >
                      {bg.name}
                      {typeof bg.postsCount === 'number' ? ` (${bg.postsCount})` : ''}
                    </button>

                    {joined ? (
                      <button
                        type="button"
                        onClick={() => {
                          setComposerBatchId(String(bg.id));
                          setComposerOpen(true);
                        }}
                        className="px-2 py-1 rounded-lg bg-[#42B72A] hover:bg-[#36A420] text-white text-[11px] font-black whitespace-nowrap"
                        title={t('Post directly in this batch', 'यस ब्याचमा पोस्ट लेख्नुहोस्')}
                      >
                        + {t('Post', 'पोस्ट')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={joiningBatchId === bg.id}
                        onClick={() => handleQuickJoinBatch(bg.id)}
                        className="px-2 py-1 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-[11px] font-black whitespace-nowrap disabled:opacity-60"
                      >
                        {joiningBatchId === bg.id ? '...' : t('Join', 'जोडिनुहोस्')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* FEED POSTS LIST */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#CED0D4] rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-[#E4E6EB]" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-44 bg-[#E4E6EB] rounded" />
                  <div className="h-3.5 w-32 bg-[#F0F2F5] rounded" />
                </div>
              </div>
              <div className="h-20 bg-[#F0F2F5] rounded-xl" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-[#CED0D4] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display font-extrabold text-lg text-[#050505]">
            {activeTab === 'following' || activeTab === 'friends' || activeTab === 'saved'
              ? !user
                ? t('Sign in to view your personalized feed.', 'आफ्नो व्यक्तिगत फिड हेर्न कृपया लगइन गर्नुहोस्।')
                : t('No posts in this feed tab yet.', 'यस खण्डमा अहिलेसम्म कुनै पोस्ट छैन।')
              : t('No matching community posts found.', 'खोजिएको विवरण अनुसार कुनै पोस्ट फेला परेन।')}
          </p>
          <p className="text-sm sm:text-base text-[#65676B]">
            {!user && (activeTab === 'following' || activeTab === 'friends' || activeTab === 'saved')
              ? t('Sign in to follow partners, connect with friends, and bookmark helpful guides.', 'साझेदारलाई फलो गर्न, साथी जोड्न र गाइड सेभ गर्न लगइन गर्नुहोस्।')
              : t('Start the conversation by writing a post or switch back to For You.', 'तपाईं स्वयं पोस्ट लेखेर सुरु गर्न सक्नुहुन्छ वा "तपाईंको लागि" ट्याबमा जानुहोस्।')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!user && (
              <Link
                to="/login"
                className="min-h-[48px] inline-flex items-center px-6 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm sm:text-base font-bold"
              >
                {t('Sign In', 'लगइन गर्नुहोस्')}
              </Link>
            )}
            {activeTab !== 'for_you' && (
              <button
                type="button"
                onClick={() => setActiveTab('for_you')}
                className="min-h-[48px] inline-flex items-center px-6 py-2.5 rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-sm sm:text-base font-bold text-[#050505]"
              >
                {t('Browse For You Feed', 'मुख्य फिड हेर्नुहोस्')}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {posts.map((post) => {
            const safeImg = getSafeUrl(post.imageUrl);
            const safeVid = getSafeUrl(post.videoUrl);
            const ytEmbed = safeVid ? extractYouTubeEmbedUrl(safeVid) : null;
            const directVid = safeVid ? isDirectVideoUrl(safeVid) : false;
            const isVerified = Boolean(
              post.authorIsPartnerFeatured ||
                post.accountType === 'official' ||
                post.authorUid === 'partner:nagriksewa-official' ||
                post.authorRole === 'admin' ||
                post.authorRole === 'super_admin'
            );
            const accountLabel = getAccountTypeLabel(
              post.accountType,
              post.authorUid === 'partner:nagriksewa-official',
              Boolean(post.authorIsPartnerFeatured),
              t
            );
            const isLongText = (post.content || '').length > 280;
            const expanded = Boolean(expandedPostIds[post.id]);
            const canDelete = Boolean(user && (profile?.uid === post.authorUid || isStaff));
            const isOwn = Boolean(profile?.uid && profile.uid === post.authorUid);

            return (
              <article
                id={`post-${post.id}`}
                key={post.id}
                className="bg-white border border-[#CED0D4] rounded-2xl shadow-sm"
              >
                {/* Post Header — Compact 2-Line Minimal Layout */}
                <div className="px-3.5 pt-3 pb-2 sm:px-5 sm:pt-4 sm:pb-2.5 flex items-start gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAuthorProfile
                        ? onOpenAuthorProfile(post.authorUid)
                        : navigate(`/partners/${encodeURIComponent(post.authorUid)}`)
                    }
                    className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-[#1877F2]"
                  >
                    {getSafeUrl(post.authorAvatarUrl) ? (
                      <img
                        src={getSafeUrl(post.authorAvatarUrl)}
                        alt={post.authorName}
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border border-[#CED0D4]"
                      />
                    ) : (
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#1877F2] text-white font-extrabold text-sm flex items-center justify-center">
                        {(post.authorName || 'NS').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    {/* Line 1: Full Author Name + Inline Verified Badge | Compact Follow, Message & Menu */}
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAuthorProfile
                            ? onOpenAuthorProfile(post.authorUid)
                            : navigate(`/partners/${encodeURIComponent(post.authorUid)}`)
                        }
                        className="min-w-0 text-left font-display font-extrabold text-[15px] sm:text-base text-[#050505] hover:text-[#1877F2] leading-snug"
                      >
                        <span className="align-middle">{post.authorName}</span>
                        {isVerified && (
                          <BadgeCheck
                            className="w-4 h-4 text-[#1877F2] inline-block ml-1 -mt-0.5 align-middle shrink-0"
                            aria-label={t('Verified Account', 'प्रमाणित खाता')}
                          />
                        )}
                      </button>

                      <div className="relative flex items-center gap-1 shrink-0" data-post-menu={post.id}>
                        {!isOwn && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleFollowAuthor(post.authorUid)}
                              className={`h-8 inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                                post.isFollowingAuthor
                                  ? 'bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505]'
                                  : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
                              }`}
                            >
                              {post.isFollowingAuthor ? (
                                <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              ) : (
                                <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span>
                                {post.isFollowingAuthor
                                  ? t('Following', 'फलो गरिएको')
                                  : t('Follow', 'फलो')}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (!user) {
                                  navigate('/login');
                                  return;
                                }
                                setMessageTarget({
                                  uid: post.authorUid,
                                  fullName: post.authorName,
                                  headline: post.authorOfficeName || post.authorHeadline || accountLabel,
                                  avatarUrl: post.authorAvatarUrl,
                                  isPartnerFeatured: post.authorIsPartnerFeatured,
                                  contextType: 'community_post',
                                  contextId: String(post.id),
                                });
                              }}
                              title={t('Message User', 'प्रयोगकर्तालाई सन्देश पठाउनुहोस्')}
                              aria-label={t('Message', 'सन्देश')}
                              className="h-8 inline-flex items-center gap-1 px-2 rounded-lg bg-[#EBF4FF] hover:bg-[#DCEBFF] text-[#1877F2] text-xs font-bold whitespace-nowrap transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="hidden sm:inline">{t('Message', 'सन्देश')}</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => setOpenMenuPostId((cur) => (cur === post.id ? null : post.id))}
                          aria-label={t('More post options', 'थप विकल्पहरू')}
                          aria-expanded={openMenuPostId === post.id}
                          aria-haspopup="menu"
                          className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#65676B] hover:bg-[#F0F2F5]"
                        >
                          <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                        </button>

                        {openMenuPostId === post.id && (
                          <div
                            role="menu"
                            className="absolute right-0 top-10 z-30 w-52 bg-white border border-[#CED0D4] rounded-xl shadow-xl py-1.5 text-sm font-bold"
                          >
                            {!isOwn && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuPostId(null);
                                  if (!user) {
                                    navigate('/login');
                                    return;
                                  }
                                  setMessageTarget({
                                    uid: post.authorUid,
                                    fullName: post.authorName,
                                    headline: post.authorOfficeName || post.authorHeadline || accountLabel,
                                    avatarUrl: post.authorAvatarUrl,
                                    isPartnerFeatured: post.authorIsPartnerFeatured,
                                    contextType: 'community_post',
                                    contextId: String(post.id),
                                  });
                                }}
                                className="w-full px-4 py-2 text-left flex items-center gap-2 text-[#1877F2] hover:bg-[#F0F2F5]"
                              >
                                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                                <span>{t('Message Separately', 'सिधै सन्देश पठाउनुहोस्')}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuPostId(null);
                                setReportingPost(post);
                              }}
                              className="w-full px-4 py-2 text-left flex items-center gap-2 text-[#050505] hover:bg-[#F0F2F5]"
                            >
                              <Flag className="w-4 h-4 text-[#F02849]" aria-hidden="true" />
                              <span>{t('Report Post', 'पोस्ट रिपोर्ट गर्नुहोस्')}</span>
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deletePost(post.id)}
                                className="w-full px-4 py-2 text-left flex items-center gap-2 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                                <span>{t('Delete Post', 'पोस्ट हटाउनुहोस्')}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Line 2: Compact Inline Metadata */}
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] sm:text-[13px] text-[#65676B] mt-0.5 leading-tight">
                      <span className="font-semibold text-[#1877F2]">{accountLabel}</span>
                      {post.isPinned && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#159447]">
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            <span>{t('Pinned', 'पिन')}</span>
                          </span>
                        </>
                      )}
                      <span>·</span>
                      <span className="tabular-nums">{formatRelativeOrDate(post.createdAt, lang)}</span>
                      {post.topic && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-[#050505]">{post.topic}</span>
                        </>
                      )}
                      {post.batchGroupId && post.batchGroupName && (
                        <>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('batches');
                              setSelectedBatchFilterId(post.batchGroupId || null);
                            }}
                            className="inline-flex items-center gap-1 font-bold text-[#0B2D6B] hover:text-[#1877F2] hover:underline"
                          >
                            <Users className="w-3 h-3" aria-hidden="true" />
                            <span>{post.batchGroupName}</span>
                          </button>
                        </>
                      )}
                      {post.location && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            <span>{post.location}</span>
                          </span>
                        </>
                      )}
                      <span>·</span>
                      <span className="inline-flex items-center" title={post.audience || 'public'}>
                        {post.audience === 'friends' ? (
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : post.audience === 'followers' ? (
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Body Copy */}
                {(post.title || post.content?.trim() || post.sharedNotice) && (
                  <div className="px-3.5 sm:px-5 pb-3.5 space-y-2">
                    {post.title && (
                      <h4 className="font-display font-extrabold text-base sm:text-lg text-[#050505] leading-snug">
                        {post.title}
                      </h4>
                    )}
                    {post.content?.trim() && (
                      <p className="text-[15.5px] sm:text-[17px] text-[#050505] leading-relaxed whitespace-pre-line">
                        {isLongText && !expanded ? `${post.content.slice(0, 280)}...` : post.content}
                      </p>
                    )}
                    {isLongText && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPostIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        className="text-sm font-extrabold text-[#1877F2] hover:underline"
                      >
                        {expanded ? t('Show less', 'कम देखाउनुहोस्') : t('See more', 'थप हेर्नुहोस्')}
                      </button>
                    )}

                    {post.sharedNotice && (
                      <button
                        type="button"
                        onClick={() => onOpenNoticeById && onOpenNoticeById(post.sharedNotice!.id)}
                        className="w-full text-left mt-2 p-4 rounded-xl bg-[#F0F2F5] border border-[#CED0D4] hover:border-[#1877F2] transition-colors space-y-1"
                      >
                        <div className="text-xs font-extrabold uppercase tracking-wider text-[#1877F2]">
                          {post.sharedNotice.category}
                        </div>
                        <div className="font-display font-bold text-base text-[#050505]">
                          {lang === 'ne'
                            ? post.sharedNotice.titleNe || post.sharedNotice.titleEn
                            : post.sharedNotice.titleEn}
                        </div>
                        <div className="text-xs text-[#65676B]">
                          {post.sharedNotice.sourceName} · {post.sharedNotice.publishedDate}
                        </div>
                      </button>
                    )}
                  </div>
                )}

                {/* Large Clear Media */}
                {safeImg && (
                  <div className="relative bg-[#F0F2F5] border-y border-[#E4E6EB]">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxMedia({
                          type: 'image',
                          url: safeImg,
                          title: post.title || post.authorName,
                        })
                      }
                      className="w-full block focus-visible:outline-2 focus-visible:outline-[#1877F2]"
                    >
                      <SafeImage
                        src={safeImg}
                        alt={post.title || post.authorName}
                        fallbackTitle={post.authorName}
                        className="w-full max-h-[580px] object-contain mx-auto bg-[#F0F2F5]"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxMedia({
                          type: 'image',
                          url: safeImg,
                          title: post.title || post.authorName,
                        })
                      }
                      aria-label={t('Expand image full screen', 'तस्बिर ठूलो बनाएर हेर्नुहोस्')}
                      className="absolute bottom-3.5 right-3.5 w-11 h-11 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black"
                    >
                      <Expand className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {safeVid && (
                  <div className="bg-black border-y border-[#E4E6EB]">
                    {ytEmbed ? (
                      <div className="aspect-video w-full">
                        <iframe
                          src={ytEmbed}
                          title={post.title || post.authorName}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          loading="lazy"
                        />
                      </div>
                    ) : directVid ? (
                      <div
                        className={`relative mx-auto ${
                          post.postType === 'reel' ? 'max-w-[380px] aspect-[9/16]' : 'w-full'
                        }`}
                      >
                        <video
                          src={safeVid}
                          controls
                          preload="metadata"
                          playsInline
                          className={`w-full h-full ${
                            post.postType === 'reel' ? 'object-cover' : 'max-h-[560px]'
                          }`}
                        />
                      </div>
                    ) : (
                      <div className="p-4 bg-[#F0F2F5] flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#050505] truncate">
                          {safeVid}
                        </span>
                        <a
                          href={safeVid}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-bold text-[#1877F2] shrink-0 hover:underline"
                        >
                          {t('Watch Video', 'भिडियो हेर्नुहोस्')} →
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Counts Row */}
                <div className="px-3.5 sm:px-5 py-2.5 flex items-center justify-between text-xs sm:text-sm text-[#65676B] border-b border-[#E4E6EB] tabular-nums">
                  <span className="font-semibold">
                    {post.likesCount} {t('Likes', 'मन पराइएको')}
                  </span>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <span>
                      {post.comments.length} {t('Comments', 'प्रतिक्रिया')}
                    </span>
                    {typeof post.savesCount === 'number' && post.savesCount > 0 && (
                      <span>
                        {post.savesCount} {t('Saved', 'सेभ')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Facebook Action Bar */}
                <div className="px-2 sm:px-4 py-1.5 grid grid-cols-4 gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleLike(post.id)}
                    className={`min-h-[42px] sm:min-h-[46px] inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 rounded-xl text-xs sm:text-[15px] font-bold transition-colors ${
                      post.isLikedByMe
                        ? 'text-[#1877F2] bg-[#E7F3FF]'
                        : 'text-[#65676B] hover:bg-[#F0F2F5]'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t('Like', 'मन पर्‍यो')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenCommentsPostId((cur) => (cur === post.id ? null : post.id))
                    }
                    className="min-h-[42px] sm:min-h-[46px] inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 rounded-xl text-xs sm:text-[15px] font-bold text-[#65676B] hover:bg-[#F0F2F5] transition-colors"
                  >
                    <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t('Comment', 'प्रतिक्रिया')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => sharePost(post)}
                    className="min-h-[42px] sm:min-h-[46px] inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 rounded-xl text-xs sm:text-[15px] font-bold text-[#65676B] hover:bg-[#F0F2F5] transition-colors"
                  >
                    <Share2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {copiedPostId === post.id ? t('Copied', 'कपी भयो') : t('Share', 'सेयर')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleSave(post.id)}
                    className={`min-h-[42px] sm:min-h-[46px] inline-flex items-center justify-center gap-1 sm:gap-2 px-1.5 rounded-xl text-xs sm:text-[15px] font-bold transition-colors ${
                      post.isSavedByMe
                        ? 'text-[#42B72A] bg-[#42B72A]/10'
                        : 'text-[#65676B] hover:bg-[#F0F2F5]'
                    }`}
                  >
                    {post.isSavedByMe ? (
                      <BookmarkCheck className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Bookmark className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{post.isSavedByMe ? t('Saved', 'सेभ') : t('Save', 'सेभ')}</span>
                  </button>
                </div>

                {/* Expandable Comments Drawer */}
                {openCommentsPostId === post.id && (
                  <div className="px-5 sm:px-6 py-4 bg-[#F0F2F5] border-t border-[#E4E6EB] space-y-3.5">
                    {post.comments.length === 0 ? (
                      <p className="text-sm text-[#65676B]">
                        {t('No comments yet. Share a helpful reply!', 'अहिलेसम्म प्रतिक्रिया छैन। पहिलो प्रतिक्रिया लेख्नुहोस्!')}
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                        {post.comments.map((cm) => (
                          <div key={cm.id} className="flex items-start gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                              {(cm.authorName || 'M').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1 bg-white border border-[#CED0D4] rounded-2xl px-4 py-2.5 text-sm">
                              <div className="font-bold text-[#050505] flex items-center gap-2">
                                <span>{cm.authorName}</span>
                                <span className="text-xs font-normal text-[#65676B]">
                                  · {formatRelativeOrDate(cm.createdAt, lang)}
                                </span>
                              </div>
                              <p className="text-[#050505] mt-1 leading-relaxed">{cm.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2.5">
                      <input
                        type="text"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            submitComment(post.id);
                          }
                        }}
                        placeholder={
                          user
                            ? t('Write a comment...', 'प्रतिक्रिया लेख्नुहोस्...')
                            : t('Sign in to reply...', 'उत्तर दिन लगइन गर्नुहोस्...')
                        }
                        className="flex-1 min-h-[48px] bg-white border border-[#CED0D4] rounded-full px-4 py-2.5 text-sm sm:text-[15px] text-[#050505]"
                      />
                      <button
                        type="button"
                        disabled={submittingCommentId === post.id}
                        onClick={() => submitComment(post.id)}
                        className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold disabled:opacity-50"
                      >
                        {t('Send', 'पठाउनुहोस्')}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {/* Load More + Accessible Page Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-sm font-semibold text-[#65676B] tabular-nums">
              {t(
                `Showing ${posts.length} of ${totalPosts} posts (Page ${page} of ${totalPages})`,
                `कुल ${totalPosts} मध्ये ${posts.length} पोस्ट देखाइएको छ (पृष्ठ ${page} / ${totalPages})`
              )}
            </span>

            {hasMore && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadFeed(page + 1, true)}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[15px] font-bold disabled:opacity-60 shadow-sm"
              >
                {loadingMore
                  ? t('Loading...', 'लोड हुँदैछ...')
                  : t('Load More Posts', 'थप पोस्ट लोड गर्नुहोस्')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Media Lightbox */}
      <HomeOnePageModal
        open={Boolean(lightboxMedia)}
        onClose={() => setLightboxMedia(null)}
        title={lightboxMedia?.title || ''}
        size="media"
        dark
      >
        {lightboxMedia && (
          <div className="flex items-center justify-center min-h-[50vh]">
            {lightboxMedia.type === 'image' ? (
              <img
                src={lightboxMedia.url}
                alt={lightboxMedia.title}
                className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain"
              />
            ) : (
              <video
                src={lightboxMedia.url}
                controls
                autoPlay
                className="max-h-[78vh] w-full rounded-xl"
              />
            )}
          </div>
        )}
      </HomeOnePageModal>

      {/* Report Post Modal */}
      <HomeOnePageModal
        open={Boolean(reportingPost)}
        onClose={() => {
          setReportingPost(null);
          setReportDoneMsg('');
        }}
        title={t('Report Community Post', 'समुदाय पोस्ट रिपोर्ट गर्नुहोस्')}
        size="md"
      >
        {reportingPost && (
          <form onSubmit={handleReportSubmit} className="space-y-4">
            {reportDoneMsg ? (
              <div className="p-4 rounded-xl bg-[#0F766E]/10 border border-[#0F766E]/30 text-sm font-semibold text-[#0F766E]">
                {reportDoneMsg}
              </div>
            ) : (
              <>
                <p className="text-sm text-[#526273]">
                  {t(
                    'Tell us what is wrong with this post so our team can review it.',
                    'यो पोस्टमा के समस्या छ? कारण छान्नुहोस् ताकि हाम्रो टोलीले जाँच गर्न सकोस्।'
                  )}
                </p>
                <div className="space-y-2">
                  {[
                    { value: 'misleading', en: 'Misleading / Wrong official information', ne: 'भ्रामक वा गलत सरकारी जानकारी' },
                    { value: 'scam', en: 'Suspected fraud or scam link', ne: 'शंकास्पद ठगी वा नक्कली लिङ्क' },
                    { value: 'spam', en: 'Spam or repetitive promotion', ne: 'स्पाम वा अनावश्यक विज्ञापन' },
                    { value: 'harassment', en: 'Abusive or inappropriate content', ne: 'अभद्र वा अनुपयुक्त सामग्री' },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E7E3DA] bg-[#F5F7FA] cursor-pointer text-sm font-semibold text-[#172B3A]"
                    >
                      <input
                        type="radio"
                        name="reportReason"
                        value={opt.value}
                        checked={reportReason === opt.value}
                        onChange={(e) => setReportReason(e.target.value)}
                      />
                      <span>{lang === 'ne' ? opt.ne : opt.en}</span>
                    </label>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder={t('Additional details (optional)', 'थप विवरण (ऐच्छिक)')}
                  className="w-full bg-[#F5F7FA] border border-[#E7E3DA] rounded-xl px-3.5 py-2.5 text-sm text-[#172B3A]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportingPost(null)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E7E3DA] text-sm font-bold text-[#172B3A]"
                  >
                    {t('Cancel', 'रद्द गर्नुहोस्')}
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-[#E66A42] hover:bg-[#D55831] text-white text-sm font-bold disabled:opacity-60"
                  >
                    {submittingReport ? t('Submitting...', 'पठाउँदैछ...') : t('Submit Report', 'रिपोर्ट पठाउनुहोस्')}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </HomeOnePageModal>

      <MessageComposerModal
        open={Boolean(messageTarget)}
        onClose={() => setMessageTarget(null)}
        recipient={messageTarget}
      />
    </div>
  );
}
