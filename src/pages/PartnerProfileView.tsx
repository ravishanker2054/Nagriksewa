import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  MessageSquare,
  Pencil,
  PlayCircle,
  Search,
  Send,
  Share2,
  Star,
  ThumbsUp,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { parseJsonResponse } from '../lib/api';
import { extractYouTubeEmbedUrl, getSafeUrl, isDirectVideoUrl, withBasePath } from '../lib/media';
import { getStaticCommunityPosts } from '../lib/staticBootstrap';
import type { CommunityPostItem } from '../components/CommunityFeedSection';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SafeImage } from '../components/SafeImage';
import type { MentorCard } from './MentorsCommunityPage';
import { MessageComposerModal } from '../components/MessageComposerModal';

const NAGRIKSEWA_COVER_POSTER = withBasePath(
  '/assets/aistudio/file_0000000064888211ac42f22e49620fb6_1262bf4f.png'
);
const NAGRIKSEWA_LOGO = withBasePath(
  '/assets/aistudio/file_000000005c588211b0239491058506d1_d0d688ee.jpg'
);

type ProfileTab = 'all' | 'reels' | 'videos' | 'photos' | 'about';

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

function getPostBadge(postType: string, t: (en: string, ne: string) => string): string {
  switch (postType) {
    case 'reel':
      return t('Reel', 'रिल');
    case 'video':
      return t('Video', 'भिडियो');
    case 'photo':
      return t('Photo', 'फोटो');
    case 'question':
      return t('Question', 'प्रश्न');
    case 'mentor_tip':
      return t('Partner Tip', 'साझेदार सुझाव');
    case 'experience':
      return t('Experience', 'अनुभव');
    case 'update':
      return t('Update', 'अद्यावधिक');
    default:
      return t('Post', 'पोस्ट');
  }
}

export function PartnerProfileView({
  partner,
  otherPartners,
  onToggleFollow,
  onProfileRefresh,
}: {
  partner: MentorCard;
  otherPartners: MentorCard[];
  onToggleFollow: (uid: string) => Promise<void> | void;
  onProfileRefresh: () => void;
}) {
  const { t } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const { communityTopics } = useData();

  const [activeTab, setActiveTab] = useState<ProfileTab>('all');
  const [posts, setPosts] = useState<CommunityPostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [messageOpen, setMessageOpen] = useState(false);

  // Quick Share Content Composer (shown when viewing own profile)
  const isOwnProfile = Boolean(profile && profile.uid === partner.uid);
  const [showComposer, setShowComposer] = useState(false);
  const [composerType, setComposerType] = useState<'guide' | 'reel' | 'video' | 'photo' | 'update' | 'question'>('guide');
  const [composerTopic, setComposerTopic] = useState('General');
  const [composerTitle, setComposerTitle] = useState('');
  const [composerContent, setComposerContent] = useState('');
  const [composerImageUrl, setComposerImageUrl] = useState('');
  const [composerVideoUrl, setComposerVideoUrl] = useState('');
  const [uploadingKind, setUploadingKind] = useState<'image' | 'video' | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Comment drafts
  const [openComments, setOpenComments] = useState<Record<number, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [submittingReplyId, setSubmittingReplyId] = useState<number | null>(null);

  const availableTopics = useMemo(() => {
    const active = communityTopics.filter((tp) => tp.isActive).map((tp) => tp.nameEn.trim()).filter(Boolean);
    return active.length > 0
      ? Array.from(new Set(active))
      : ['General', 'Lok Sewa / PSC', 'Passport & NID', 'Business & Tax', 'Education & NOC', 'Land & Property'];
  }, [communityTopics]);

  const loadPartnerPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const res = await authFetch(`/api/community/feed?scope=all&authorUid=${encodeURIComponent(partner.uid)}`);
      const data = res.ok ? await parseJsonResponse<{ posts?: CommunityPostItem[] }>(res) : null;
      if (data && Array.isArray(data.posts)) {
        setPosts(data.posts);
      } else {
        setPosts(getStaticCommunityPosts({ scope: 'all', authorUid: partner.uid }));
      }
    } catch {
      setPosts(getStaticCommunityPosts({ scope: 'all', authorUid: partner.uid }));
    } finally {
      setLoadingPosts(false);
    }
  }, [authFetch, partner.uid]);

  useEffect(() => {
    setActiveTab('all');
    loadPartnerPosts();
  }, [loadPartnerPosts]);

  const reelsPosts = useMemo(
    () => posts.filter((p) => p.postType === 'reel' || Boolean(getSafeUrl(p.videoUrl))),
    [posts]
  );
  const videoPosts = useMemo(
    () => posts.filter((p) => Boolean(getSafeUrl(p.videoUrl)) || p.postType === 'video' || p.postType === 'reel'),
    [posts]
  );
  const photoPosts = useMemo(
    () => posts.filter((p) => Boolean(getSafeUrl(p.imageUrl))),
    [posts]
  );

  const cleanOfficeHeadline = partner.officeName || partner.headline || '';

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatusMsg(t('Partner profile link copied!', 'साझेदार प्रोफाइल लिङ्क कपी भयो!'));
    } catch {
      setStatusMsg(t('Share link ready in browser address bar.', 'प्रोफाइल लिङ्क साझा गर्न तयार छ।'));
    }
  };

  const handleUploadMedia = async (kind: 'image' | 'video', file: File | undefined) => {
    if (!file) return;
    setUploadingKind(kind);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (kind === 'video' || data.mediaType === 'video') {
        setComposerVideoUrl(data.url);
      } else {
        setComposerImageUrl(data.url);
      }
      setStatusMsg(t(`Uploaded ${file.name}`, `${file.name} अपलोड भयो।`));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handlePublishOwnPost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setErrorMsg(null);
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
      if (!res.ok) throw new Error(data.error || 'Unable to publish.');
      setComposerTitle('');
      setComposerContent('');
      setComposerImageUrl('');
      setComposerVideoUrl('');
      setShowComposer(false);
      setStatusMsg(t('Your content is live on your profile!', 'तपाईंको सामग्री प्रोफाइलमा प्रकाशित भयो!'));
      await loadPartnerPosts();
      onProfileRefresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleLike = async (postId: number) => {
    if (!user) {
      setErrorMsg(t('Please sign in to like posts.', 'लाइक गर्न कृपया लगइन गर्नुहोस्।'));
      return;
    }
    const res = await authFetch(`/api/community/posts/${postId}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isLikedByMe: data.liked, likesCount: data.likesCount } : p))
      );
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    const content = (replyDrafts[postId] || '').trim();
    if (!content) return;
    setSubmittingReplyId(postId);
    try {
      const res = await authFetch(`/api/community/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, isMentorReply: Boolean(profile?.isMentor) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to reply.');
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, data.comment] } : p))
      );
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      setOpenComments((prev) => ({ ...prev, [postId]: true }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send comment.');
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const handleDeletePost = async (postId: number) => {
    const res = await authFetch(`/api/community/posts/${postId}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setStatusMsg(t('Post deleted.', 'पोस्ट हटाइयो।'));
      onProfileRefresh();
    }
  };

  const safeAvatar = getSafeUrl(partner.avatarUrl);
  const initials = (partner.fullName || 'NP')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const isModerator = Boolean(
    profile && ['super_admin', 'admin', 'content_editor', 'service_operator'].includes(profile.role)
  );

  const visibleFeedPosts = useMemo(() => {
    if (activeTab === 'reels') return reelsPosts;
    if (activeTab === 'videos') return videoPosts;
    return posts;
  }, [activeTab, posts, reelsPosts, videoPosts]);

  return (
    <div className="bg-[#F0F2F5] min-h-screen pb-12 text-[#050505]">
      {/* Full-Width Facebook-Style Profile Header Sheet */}
      <div className="bg-white border-b border-[#CED0D4] shadow-sm">
        <div className="max-w-5xl mx-auto">
          {/* Top Navigation Strip (Back, Search, Share) */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <Link
              to="/partners"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F5F8FC] hover:bg-[#E2EBF6] text-[#0B2D6B] font-extrabold text-xs sm:text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t('All Partners', 'सबै साझेदार')}</span>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                to="/partners"
                className="w-10 h-10 rounded-full bg-[#F5F8FC] hover:bg-[#E2EBF6] text-[#0B2D6B] flex items-center justify-center transition-colors"
                aria-label={t('Search partners', 'साझेदार खोज्नुहोस्')}
                title={t('Search partners', 'साझेदार खोज्नुहोस्')}
              >
                <Search className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleShareProfile}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F8FC] hover:bg-[#E2EBF6] text-[#0B2D6B] font-bold text-xs transition-colors"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t('Share Profile', 'प्रोफाइल सेयर')}</span>
              </button>
            </div>
          </div>

          {/* NagrikSewa "Welcome to Our Society" Cover Banner (Standard on every profile) */}
          <div className="relative h-48 sm:h-64 md:h-72 overflow-hidden bg-[#0B2D6B] border-b-4 border-[#FACC15]">
            <SafeImage
              src={NAGRIKSEWA_COVER_POSTER}
              alt="NagrikSewa Welcome to Our Society"
              className="w-full h-full object-cover object-center opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#0B2D6B]/90 via-[#102A43]/80 to-[#159447]/85" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pb-10 sm:pb-12">
              <div className="inline-flex items-center gap-2.5 bg-white/10 backdrop-blur-sm border border-[#FACC15]/50 rounded-2xl px-4 py-2 mb-2.5 shadow-md">
                <SafeImage
                  src={NAGRIKSEWA_LOGO}
                  alt="NagrikSewa Logo"
                  className="w-8 h-8 rounded-full object-cover border border-[#FACC15]"
                />
                <span className="font-display font-black text-xs sm:text-sm tracking-wide text-[#FACC15]">
                  NAGRIKSEWA · नागरिक सेवा
                </span>
              </div>
              <h2 className="font-display font-black text-xl sm:text-3xl text-white drop-shadow text-balance">
                {t('Welcome to Our Society!', 'हाम्रो समाजमा हार्दिक स्वागत छ!')}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-white/90 mt-1 max-w-xl">
                {t(
                  'One Nepal. Every Service. Verified Citizens & Trusted Partners Together.',
                  'एक नेपाल, हरेक सेवा — विश्वासिलो नागरिक सेवा समाजमा जोडिनुभएकोमा धन्यवाद।'
                )}
              </p>
            </div>
          </div>

          {/* Centered Circular Profile Avatar overlapping the Cover Banner */}
          <div className="px-4 sm:px-8 pb-6">
            <div className="flex flex-col items-center text-center -mt-16 sm:-mt-20 relative z-10">
              <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full overflow-hidden border-4 border-white ring-4 ring-[#FACC15] shadow-xl bg-[#0B2D6B] flex items-center justify-center">
                {safeAvatar ? (
                  <SafeImage
                    src={safeAvatar}
                    alt={partner.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-display font-black text-4xl text-[#FACC15]">
                    {initials || 'NP'}
                  </span>
                )}
              </div>

              {/* Centered Name, Office/Position, Followers Stats & Bio */}
              <div className="mt-3 space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <h1 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B] tracking-tight">
                    {partner.fullName}
                  </h1>
                  {partner.isPartnerFeatured && (
                    <span
                      title={t('Featured Verified Partner', 'विशेष प्रमाणित साझेदार')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF9C3] border border-[#FACC15] text-[#92400E] text-xs font-black"
                    >
                      <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#D97706]" />
                      <span>{t('Verified Partner', 'प्रमाणित साझेदार')}</span>
                    </span>
                  )}
                </div>

                {(partner.partnerPosition || partner.officeName) && (
                  <p className="text-sm font-bold text-[#EA580C]">
                    {[partner.partnerPosition, partner.officeName].filter(Boolean).join(' · ')}
                  </p>
                )}

                {partner.headline && (
                  <p className="text-sm font-medium text-slate-600">{partner.headline}</p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm font-bold text-[#102A43] pt-1 font-mono-tabular">
                  <span>
                    {partner.followersCount.toLocaleString()} {t('followers', 'फलोअर्स')}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>
                    {partner.followingCount.toLocaleString()} {t('following', 'फलोइङ')}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>
                    {posts.length || partner.postsCount} {t('posts', 'पोस्ट')}
                  </span>
                </div>

                {partner.bio && (
                  <p className="text-sm text-[#102A43]/90 leading-relaxed pt-1.5 max-w-xl mx-auto">
                    {partner.bio}
                  </p>
                )}
              </div>

              {/* Primary Facebook-Style Dual Action Buttons (Modern Classic Colors) */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                {!isOwnProfile ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(partner.uid)}
                      className={`min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-black text-base shadow-md transition-all ${
                        partner.isFollowing
                          ? 'bg-[#E8F5EE] hover:bg-[#D5EEDF] border-2 border-[#159447]/40 text-[#159447]'
                          : 'bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] hover:from-[#08214F] hover:to-[#1E40AF] text-white'
                      }`}
                    >
                      {partner.isFollowing ? (
                        <>
                          <UserCheck className="w-5 h-5" aria-hidden="true" />
                          <span>{t('Following', 'फलो गरिएको')}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-5 h-5" aria-hidden="true" />
                          <span>{t('Follow', 'फलो गर्नुहोस्')}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setMessageOpen(true)}
                      className="min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-base shadow-md transition-all"
                    >
                      <MessageCircle className="w-5 h-5" aria-hidden="true" />
                      <span>{t('Message', 'सन्देश पठाउनुहोस्')}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/partners/register"
                      className="min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#FACC15] to-[#EAB308] hover:from-[#FDE047] hover:to-[#FACC15] text-[#111827] font-black text-base shadow-md transition-all"
                    >
                      <Pencil className="w-5 h-5" aria-hidden="true" />
                      <span>{t('Upload / Edit Profile', 'प्रोफाइल अपलोड / सम्पादन')}</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setShowComposer((v) => !v)}
                      className="min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#D97706] hover:from-[#C2410C] hover:to-[#B45309] text-white font-black text-base shadow-md transition-all"
                    >
                      <Upload className="w-5 h-5" aria-hidden="true" />
                      <span>{t('Share Your Content', 'सामग्री साझा गर्नुहोस्')}</span>
                    </button>
                  </>
                )}
              </div>

              {/* Facebook-Style Profile Content Tabs: All | Reels | Videos | Photos | About */}
              <div className="mt-6 w-full border-t border-slate-200 pt-3.5 grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-between gap-2 pb-1">
                {(
                  [
                    { id: 'all', label: t('All Posts', 'सबै पोस्ट'), count: posts.length, icon: Users },
                    { id: 'reels', label: t('Reels', 'रिल्स'), count: reelsPosts.length, icon: Film },
                    { id: 'videos', label: t('Videos', 'भिडियो'), count: videoPosts.length, icon: Video },
                    { id: 'photos', label: t('Photos', 'फोटोहरू'), count: photoPosts.length, icon: ImageIcon },
                    { id: 'about', label: t('About & Details', 'सम्पूर्ण विवरण'), count: null, icon: Award },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[46px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm sm:text-base font-black whitespace-nowrap transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] text-[#FACC15] shadow-md'
                          : 'bg-[#F5F8FC] text-[#102A43] hover:bg-[#E2EBF6]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                      {tab.count !== null && (
                        <span className="font-mono-tabular opacity-85">({tab.count})</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {statusMsg && (
          <div className="p-3.5 bg-emerald-50 border-2 border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center justify-between">
            <span>{statusMsg}</span>
            <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {errorMsg && (
          <div className="p-3.5 bg-red-50 border-2 border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Quick Share Your Content Composer when viewing own profile */}
        {isOwnProfile && showComposer && (
          <form
            onSubmit={handlePublishOwnPost}
            className="bg-white border-2 border-[#2385D1] rounded-2xl p-5 space-y-3 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="font-display font-black text-base text-[#0B2D6B]">
                {t('Share Post, Reel, Video or Photo', 'पोस्ट, रिल, भिडियो वा फोटो साझा गर्नुहोस्')}
              </h3>
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="text-slate-500 hover:text-slate-800"
                aria-label="Close composer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={composerType}
                onChange={(e) => setComposerType(e.target.value as typeof composerType)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-[#0B2D6B]"
              >
                <option value="guide">{t('Post / Guide', 'पोस्ट / गाइड')}</option>
                <option value="reel">{t('Reel (Short Video)', 'रिल (छोटो भिडियो)')}</option>
                <option value="video">{t('Video', 'भिडियो')}</option>
                <option value="photo">{t('Photo Post', 'फोटो पोस्ट')}</option>
                <option value="update">{t('Update', 'अद्यावधिक')}</option>
                <option value="question">{t('Ask Question', 'प्रश्न')}</option>
              </select>
              <select
                value={composerTopic}
                onChange={(e) => setComposerTopic(e.target.value)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-[#0B2D6B]"
              >
                {availableTopics.map((tp) => (
                  <option key={tp} value={tp}>{tp}</option>
                ))}
              </select>
              <input
                type="text"
                value={composerTitle}
                onChange={(e) => setComposerTitle(e.target.value)}
                placeholder={t('Title (optional)...', 'शीर्षक (ऐच्छिक)...')}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#102A43]"
              />
            </div>

            <textarea
              rows={3}
              value={composerContent}
              onChange={(e) => setComposerContent(e.target.value)}
              placeholder={t(
                'Write an update, helpful guide, or description for your photo/reel/video...',
                'आफ्नो अपडेट, गाइड वा फोटो/रिल/भिडियोको विवरण लेख्नुहोस्...'
              )}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
            />

            {(composerImageUrl || composerVideoUrl) && (
              <div className="space-y-2">
                <RichMediaViewer imageUrl={composerImageUrl} videoUrl={composerVideoUrl} compact />
                <div className="flex flex-wrap items-center gap-3">
                  {composerImageUrl && (
                    <button
                      type="button"
                      onClick={() => setComposerImageUrl('')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Remove Photo', 'फोटो हटाउनुहोस्')}</span>
                    </button>
                  )}
                  {composerVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setComposerVideoUrl('')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Remove Video', 'भिडियो हटाउनुहोस्')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F8FC] hover:bg-slate-200 border border-slate-200 text-xs font-bold text-[#0B2D6B] cursor-pointer">
                  <ImageIcon className="w-4 h-4 text-[#159447]" />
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
                      handleUploadMedia('image', file);
                    }}
                  />
                </label>
                <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F8FC] hover:bg-slate-200 border border-slate-200 text-xs font-bold text-[#0B2D6B] cursor-pointer">
                  <Video className="w-4 h-4 text-[#EA580C]" />
                  <span>
                    {uploadingKind === 'video'
                      ? t('Uploading...', 'अपलोड हुँदै...')
                      : composerVideoUrl
                        ? t('Change Video', 'भिडियो बदल्नुहोस्')
                        : t('Upload Reel / Video', 'रिल / भिडियो अपलोड')}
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
              <button
                type="submit"
                disabled={publishing}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-xs shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{publishing ? t('Publishing...', 'प्रकाशित हुँदै...') : t('Publish Now', 'प्रकाशित गर्नुहोस्')}</span>
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: At a Glance Full User Details + Other Partners Network (Screenshot 1) */}
          <aside className={`${activeTab === 'about' ? 'lg:col-span-12' : 'lg:col-span-5'} space-y-5`}>
            {/* At a glance — Complete Details of this User */}
            <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2 className="font-display font-black text-lg text-[#0B2D6B]">
                  {t('At a glance', 'सम्पूर्ण विवरण')}
                </h2>
                {activeTab !== 'about' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('about')}
                    className="text-xs font-extrabold text-[#2385D1] hover:underline"
                  >
                    {t('See all', 'सबै हेर्नुहोस्')}
                  </button>
                )}
              </div>

              <div className="space-y-3 text-sm text-[#102A43]">
                {partner.officeName && (
                  <div className="flex items-start gap-3">
                    <Building2 className="w-5 h-5 text-[#0B2D6B] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold">
                        {t('Works at', 'कार्यालय:')} {partner.officeName}
                      </div>
                      {partner.officeAddress && (
                        <div className="text-xs text-slate-500">{partner.officeAddress}</div>
                      )}
                    </div>
                  </div>
                )}

                {partner.partnerPosition && (
                  <div className="flex items-start gap-3">
                    <Briefcase className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-semibold">{partner.partnerPosition}</span>
                      {partner.occupationType && (
                        <span className="text-xs text-slate-500"> · {partner.occupationType}</span>
                      )}
                    </div>
                  </div>
                )}

                {(partner.address || partner.location) && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#159447] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {t('Lives in', 'ठेगाना:')} <strong>{partner.address || partner.location}</strong>
                    </span>
                  </div>
                )}

                {!isOwnProfile && (
                  <div className="flex items-start gap-3">
                    <MessageCircle className="w-5 h-5 text-[#1877F2] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setMessageOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-xs shadow-xs"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('Send Direct Message', 'प्रत्यक्ष सन्देश पठाउनुहोस्')}</span>
                      </button>
                      <div className="text-xs text-[#65676B]">
                        {t('Private in-app Messenger Inbox chat', 'सुरक्षित इनबक्स सन्देश सेवा')}
                      </div>
                    </div>
                  </div>
                )}

                {partner.expertise && (
                  <div className="flex items-start gap-3">
                    <Award className="w-5 h-5 text-[#2385D1] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-bold text-slate-500">
                        {t('Services & Expertise', 'सेवा तथा दक्षता')}
                      </div>
                      <div className="font-semibold text-[#0B2D6B] mt-0.5">{partner.expertise}</div>
                    </div>
                  </div>
                )}

                {partner.gender && (
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <UserCheck className="w-4 h-4 text-[#0B2D6B] shrink-0" aria-hidden="true" />
                    <span>
                      {t('Gender:', 'लिङ्ग:')} <strong className="text-[#102A43]">{partner.gender}</strong>
                      {partner.dobBs ? ` · ${t('DOB (B.S.):', 'जन्म मिति (वि.सं.):')} ${partner.dobBs}` : ''}
                    </span>
                  </div>
                )}

                {partner.createdAt && (
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <span>
                      {t('Member since', 'सदस्य मिति')} {formatShortDate(partner.createdAt)}
                    </span>
                  </div>
                )}
              </div>

              {((partner.clientsFound ?? 0) > 0 || (partner.workDoneCount ?? 0) > 0) && (
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                  <div className="rounded-xl bg-[#F5F8FC] border border-slate-200 p-3 text-center">
                    <div className="font-mono-tabular font-black text-lg text-[#0B2D6B]">
                      {(partner.clientsFound ?? 0).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500">
                      {t('Clients Assisted', 'सेवा दिइएका ग्राहक')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#E8F5EE] border border-[#159447]/30 p-3 text-center">
                    <div className="font-mono-tabular font-black text-lg text-[#159447]">
                      {(partner.workDoneCount ?? 0).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-bold text-[#159447]">
                      {t('Completed Works', 'सम्पन्न कार्य')}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Friends / NagrikSewa Partners Horizontal Grid (like Screenshot 1) */}
            {otherPartners.length > 0 && (
              <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-black text-base text-[#0B2D6B]">
                      {t('Society Partners', 'समाजका साझेदारहरू')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {otherPartners.length} {t('verified partners', 'प्रमाणित साझेदार')}
                    </p>
                  </div>
                  <Link to="/partners" className="text-xs font-extrabold text-[#2385D1] hover:underline">
                    {t('See all', 'सबै हेर्नुहोस्')}
                  </Link>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-4 gap-3">
                  {otherPartners.slice(0, 8).map((op) => {
                    const opAvatar = getSafeUrl(op.avatarUrl);
                    return (
                      <Link
                        key={op.uid}
                        to={`/partners/${encodeURIComponent(op.uid)}`}
                        className="group flex flex-col items-center text-center gap-1.5"
                      >
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-slate-200 group-hover:border-[#2385D1] bg-[#0B2D6B] flex items-center justify-center transition-colors">
                          {opAvatar ? (
                            <SafeImage src={opAvatar} alt={op.fullName} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-display font-black text-xs text-[#FACC15]">
                              {(op.fullName || 'NP').slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-[#102A43] group-hover:text-[#0B2D6B] line-clamp-2 leading-tight">
                          {op.fullName}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>

          {/* Right Column: Facebook-Style Posts, Reels, Videos & Photos */}
          {activeTab !== 'about' && (
            <section className="lg:col-span-7 space-y-4">
              {loadingPosts ? (
                <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center text-sm font-semibold text-slate-500">
                  {t('Loading posts, reels & photos...', 'पोस्ट, रिल्स र फोटो लोड हुँदैछ...')}
                </div>
              ) : activeTab === 'photos' ? (
                photoPosts.length === 0 ? (
                  <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                    {t('No photos posted yet.', 'अहिलेसम्म कुनै फोटो पोस्ट गरिएको छैन।')}
                  </div>
                ) : (
                  <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
                    <h3 className="font-display font-black text-base text-[#0B2D6B]">
                      {t('Photos', 'फोटोहरू')} ({photoPosts.length})
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {photoPosts.map((pp) => {
                        const img = getSafeUrl(pp.imageUrl);
                        if (!img) return null;
                        return (
                          <button
                            key={pp.id}
                            type="button"
                            onClick={() => setLightboxImage({ url: img, title: pp.title || pp.content.slice(0, 80) })}
                            className="aspect-square rounded-xl overflow-hidden border border-slate-200 hover:border-[#2385D1] bg-slate-100 group relative"
                          >
                            <SafeImage
                              src={img}
                              alt={pp.title || partner.fullName}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )
              ) : activeTab === 'reels' ? (
                reelsPosts.length === 0 ? (
                  <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                    {t('No reels or short videos posted yet.', 'अहिलेसम्म कुनै रिल वा छोटो भिडियो पोस्ट गरिएको छैन।')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {reelsPosts.map((rp) => {
                      const vid = getSafeUrl(rp.videoUrl);
                      const yt = vid ? extractYouTubeEmbedUrl(vid) : null;
                      const direct = vid ? isDirectVideoUrl(vid) : false;
                      return (
                        <div
                          key={rp.id}
                          className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
                        >
                          <div className="bg-slate-950 aspect-[9/12] max-h-[460px] relative flex items-center justify-center">
                            {yt ? (
                              <iframe
                                src={yt}
                                title={rp.title || 'Partner Reel'}
                                className="w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            ) : direct && vid ? (
                              <video src={vid} controls playsInline preload="metadata" className="w-full h-full object-cover" />
                            ) : vid ? (
                              <a
                                href={vid}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex flex-col items-center gap-2 text-white p-6 text-center"
                              >
                                <PlayCircle className="w-14 h-14 text-[#FACC15]" />
                                <span className="text-sm font-black">{t('Watch Reel Video', 'रिल भिडियो हेर्नुहोस्')}</span>
                              </a>
                            ) : (
                              <RichMediaViewer imageUrl={rp.imageUrl} alt={rp.title || 'Reel'} />
                            )}
                          </div>
                          <div className="p-4 space-y-2">
                            <div className="text-xs font-black text-[#EA580C]">
                              {getPostBadge(rp.postType, t)} · {rp.topic}
                            </div>
                            {rp.title && <div className="font-display font-black text-base sm:text-lg text-[#0B2D6B]">{rp.title}</div>}
                            <p className="text-sm text-slate-700 line-clamp-2">{rp.content}</p>
                            <div className="pt-1 flex items-center justify-between text-xs sm:text-sm text-slate-500">
                              <button
                                type="button"
                                onClick={() => handleToggleLike(rp.id)}
                                className={`inline-flex items-center gap-1.5 font-black ${
                                  rp.isLikedByMe ? 'text-[#0B2D6B]' : 'hover:text-[#0B2D6B]'
                                }`}
                              >
                                <ThumbsUp className="w-4 h-4" />
                                <span>{rp.likesCount}</span>
                              </button>
                              <span className="tabular-nums">{formatShortDate(rp.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : visibleFeedPosts.length === 0 ? (
                <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center space-y-2 shadow-sm">
                  <p className="text-sm font-bold text-[#0B2D6B]">
                    {t('No posts published on this profile yet.', 'यस प्रोफाइलमा अहिलेसम्म कुनै पोस्ट छैन।')}
                  </p>
                  {isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => setShowComposer(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2D6B] text-white text-xs font-black"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t('Share Your First Post', 'पहिलो पोस्ट साझा गर्नुहोस्')}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleFeedPosts.map((post) => {
                    const canDelete = isModerator || (profile && profile.uid === post.authorUid);
                    const commentsOpen = Boolean(openComments[post.id]) || post.comments.length > 0;
                    return (
                      <article
                        key={post.id}
                        className="bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm"
                      >
                        <div className="flex items-start gap-2.5 sm:gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden border border-[#2385D1]/30 bg-[#0B2D6B] shrink-0 flex items-center justify-center">
                            {safeAvatar ? (
                              <SafeImage src={safeAvatar} alt={partner.fullName} className="w-full h-full object-cover" />
                            ) : (
                              <span className="font-display font-black text-xs text-[#FACC15]">{initials}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-display font-black text-sm sm:text-base text-[#0B2D6B] leading-snug">
                                {post.authorName}
                              </div>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePost(post.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 shrink-0"
                                  aria-label="Delete post"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5 leading-tight">
                              <span className="font-bold text-[#159447]">{getPostBadge(post.postType, t)}</span>
                              <span aria-hidden="true">·</span>
                              <span>{post.topic}</span>
                              {post.batchGroupName && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-bold text-[#0B2D6B]">{post.batchGroupName}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{formatShortDate(post.createdAt)}</span>
                            </div>
                          </div>
                        </div>

                        {post.title && (
                          <h3 className="font-display font-black text-xl sm:text-2xl text-[#0B2D6B] leading-snug">
                            {post.title}
                          </h3>
                        )}
                        {post.content?.trim() && (
                          <p className="text-base sm:text-lg text-[#102A43]/90 leading-relaxed whitespace-pre-line">
                            {post.content}
                          </p>
                        )}

                        <RichMediaViewer
                          imageUrl={post.imageUrl}
                          videoUrl={post.videoUrl}
                          alt={post.title || post.authorName}
                        />

                        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleLike(post.id)}
                            className={`min-h-[46px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm sm:text-base font-black transition-all ${
                              post.isLikedByMe
                                ? 'bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] text-[#FACC15] shadow-sm'
                                : 'bg-[#F5F8FC] text-[#102A43] hover:bg-[#E2EBF6]'
                            }`}
                          >
                            <ThumbsUp className="w-4 h-4" />
                            <span>
                              {t('Helpful', 'उपयोगी')} ({post.likesCount})
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenComments((prev) => ({ ...prev, [post.id]: !commentsOpen }))
                            }
                            className="min-h-[46px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#F5F8FC] hover:bg-[#E2EBF6] text-[#102A43] text-sm sm:text-base font-black transition-colors"
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span>
                              {t('Comment', 'टिप्पणी')} ({post.comments.length})
                            </span>
                          </button>
                        </div>

                        {commentsOpen && (
                          <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                            {post.comments.map((cm) => (
                              <div
                                key={cm.id}
                                className="p-3 rounded-xl bg-[#F5F8FC] border border-slate-200 text-xs space-y-0.5"
                              >
                                <div className="font-bold text-[#0B2D6B] flex items-center gap-1.5">
                                  <span>{cm.authorName}</span>
                                  {cm.isMentorReply && (
                                    <span className="text-[11px] text-[#159447] font-bold inline-flex items-center gap-0.5">
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>{t('Partner', 'साझेदार')}</span>
                                    </span>
                                  )}
                                </div>
                                <p className="text-[#102A43]/90">{cm.content}</p>
                              </div>
                            ))}

                            {user ? (
                              <form
                                onSubmit={(e) => handleSubmitReply(e, post.id)}
                                className="flex items-center gap-2"
                              >
                                <input
                                  type="text"
                                  value={replyDrafts[post.id] || ''}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                                  }
                                  placeholder={t('Write a comment...', 'टिप्पणी लेख्नुहोस्...')}
                                  className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                                />
                                <button
                                  type="submit"
                                  disabled={submittingReplyId === post.id}
                                  className="px-4 py-2 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-xs font-extrabold"
                                >
                                  {submittingReplyId === post.id ? '...' : t('Send', 'पठाउनुहोस्')}
                                </button>
                              </form>
                            ) : (
                              <div className="text-xs text-slate-500">
                                <Link to="/login" className="text-[#2385D1] font-bold hover:underline">
                                  {t('Sign in', 'लगइन गर्नुहोस्')}
                                </Link>{' '}
                                {t('to comment on this post.', 'टिप्पणी गर्न।')}
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Lightbox Modal for Photos tab */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-display font-bold text-sm text-[#0B2D6B] truncate">
                {lightboxImage.title}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                aria-label="Close photo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[75vh]">
              <SafeImage
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      <MessageComposerModal
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        recipient={{
          uid: partner.uid,
          fullName: partner.fullName,
          headline: cleanOfficeHeadline,
          avatarUrl: partner.avatarUrl,
          isPartnerFeatured: partner.isPartnerFeatured,
          contextType: 'partner',
        }}
      />
    </div>
  );
}
