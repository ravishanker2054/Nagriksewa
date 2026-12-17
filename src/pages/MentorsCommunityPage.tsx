import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Briefcase,
  Building2,
  CloudUpload,
  FilePlus2,
  Film,
  Handshake,
  Image as ImageIcon,
  Mail,
  MapPin,
  MessageCircle,
  Search,
  Send,
  Star,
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
import { useAiAssistant } from '../context/AiAssistantContext';
import { getSafeUrl } from '../lib/media';
import { parseJsonResponse } from '../lib/api';
import { getStaticPartnerByUid, getStaticPartners } from '../lib/staticBootstrap';
import { CommunityFeedSection } from '../components/CommunityFeedSection';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { PartnerProfileView } from './PartnerProfileView';
import { MessageComposerModal, type MessageRecipient } from '../components/MessageComposerModal';
import { BatchGroupsSection } from '../components/BatchGroupsSection';

const PARTNERS_HERO_BG = '/src/assets/images/hero_himalaya_royal_bg_1797348407760.jpg';

export interface MentorCard {
  id: number;
  uid: string;
  fullName: string;
  phone?: string;
  gender?: string;
  dobBs?: string;
  headline: string;
  bio: string;
  expertise: string;
  occupationType: string;
  occupationSummary: string;
  address?: string;
  location: string;
  officeName?: string;
  officeAddress?: string;
  partnerPosition?: string;
  clientsFound?: number;
  workDoneCount?: number;
  isPartnerFeatured?: boolean;
  isMentor: boolean;
  avatarUrl: string;
  role: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  repliesCount: number;
  isFollowing: boolean;
  createdAt: string;
}

function PartnerCircleAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const safeAvatar = getSafeUrl(avatarUrl);
  const initials = (name || 'NP')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (safeAvatar) {
    return (
      <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-[#2385D1]/40 ring-2 ring-[#FACC15]/70 bg-[#EEF2F7] shrink-0 shadow-md">
        <SafeImage src={safeAvatar} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }
  return (
    <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#0B2D6B] to-[#159447] text-[#FACC15] border-2 border-[#FACC15] font-display font-black text-xl sm:text-2xl flex items-center justify-center shrink-0 shadow-md">
      {initials || 'NP'}
    </div>
  );
}

type DirectoryTab = 'all' | 'following' | 'highlighted' | 'posts' | 'batches';

export function MentorsCommunityPage() {
  const { uid } = useParams();
  const decodedUid = uid ? decodeURIComponent(uid) : '';
  const { t } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const { communityTopics } = useData();
  const { openAssistant } = useAiAssistant();

  const [partners, setPartners] = useState<MentorCard[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<MentorCard | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<DirectoryTab>('all');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messageTarget, setMessageTarget] = useState<MessageRecipient | null>(null);

  // Top "Share Your Content" Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState<'guide' | 'reel' | 'video' | 'photo' | 'update' | 'question'>('guide');
  const [postTopic, setPostTopic] = useState('General');
  const [postBatchGroupId, setPostBatchGroupId] = useState('');
  const [myBatches, setMyBatches] = useState<
    { id: number; name: string; category?: string; privacy?: string; isMember?: boolean; isOwner?: boolean }[]
  >([]);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postImageUrl, setPostImageUrl] = useState('');
  const [postVideoUrl, setPostVideoUrl] = useState('');
  const [uploadingKind, setUploadingKind] = useState<'image' | 'video' | null>(null);
  const [publishingPost, setPublishingPost] = useState(false);
  const [feedRefreshKey, setFeedRefreshKey] = useState(0);

  const availableTopics = useMemo(() => {
    const active = communityTopics.filter((tp) => tp.isActive).map((tp) => tp.nameEn.trim()).filter(Boolean);
    return active.length > 0
      ? Array.from(new Set(active))
      : ['General', 'Lok Sewa / PSC', 'Passport & NID', 'Business & Tax', 'Education & NOC', 'Land & Property'];
  }, [communityTopics]);

  const loadDirectory = useCallback(async () => {
    setLoadingList(true);
    try {
      const qParam = !decodedUid && searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : '';
      const res = await authFetch(`/api/partners${qParam}`);
      const data = res.ok
        ? await parseJsonResponse<{ partners?: MentorCard[]; mentors?: MentorCard[] }>(res)
        : null;
      const list = data?.partners || data?.mentors;
      if (Array.isArray(list)) {
        setPartners(list);
      } else {
        setPartners(getStaticPartners(decodedUid ? '' : searchQuery));
      }
    } catch {
      setPartners(getStaticPartners(decodedUid ? '' : searchQuery));
    } finally {
      setLoadingList(false);
    }
  }, [authFetch, decodedUid, searchQuery]);

  const loadSinglePartner = useCallback(async () => {
    if (!decodedUid) {
      setSelectedPartner(null);
      return;
    }
    setLoadingProfile(true);
    try {
      const res = await authFetch(`/api/partners/${encodeURIComponent(decodedUid)}`);
      const data = res.ok
        ? await parseJsonResponse<{ partner?: MentorCard; mentor?: MentorCard }>(res)
        : null;
      const found = data?.partner || data?.mentor || getStaticPartnerByUid(decodedUid);
      setSelectedPartner(found || null);
    } catch {
      setSelectedPartner(getStaticPartnerByUid(decodedUid));
    } finally {
      setLoadingProfile(false);
    }
  }, [authFetch, decodedUid]);

  useEffect(() => {
    loadDirectory();
    if (decodedUid) {
      loadSinglePartner();
    } else {
      setSelectedPartner(null);
    }
  }, [decodedUid, loadDirectory, loadSinglePartner]);

  useEffect(() => {
    authFetch('/api/batch-groups')
      .then((r) => (r.ok ? parseJsonResponse<{ groups?: typeof myBatches }>(r) : null))
      .then((d) => {
        if (Array.isArray(d?.groups)) {
          const postable = d.groups
            .filter((g) => g.isMember || g.isOwner || g.privacy !== 'friends')
            .sort((a, b) => Number(Boolean(b.isMember || b.isOwner)) - Number(Boolean(a.isMember || a.isOwner)));
          setMyBatches(postable);
        }
      })
      .catch(() => {});
  }, [authFetch, user]);

  const displayedPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = partners;
    if (filterMode === 'following') {
      list = list.filter((p) => p.isFollowing);
    } else if (filterMode === 'highlighted') {
      list = list.filter((p) => p.isPartnerFeatured);
    }
    if (q) {
      list = list.filter((p) =>
        `${p.fullName} ${p.officeName || ''} ${p.officeAddress || ''} ${p.occupationType || ''} ${p.occupationSummary || ''} ${p.expertise || ''} ${p.headline || ''} ${p.partnerPosition || ''} ${p.address || ''} ${p.location || ''} ${p.bio || ''}`
          .toLowerCase()
          .includes(q)
      );
    }
    return list;
  }, [partners, filterMode, searchQuery]);

  const handleToggleFollow = async (targetUid: string) => {
    if (!user) {
      setErrorMsg(t('Please sign in to follow partners.', 'साझेदार फलो गर्न कृपया लगइन गर्नुहोस्।'));
      return;
    }
    setErrorMsg(null);
    const res = await authFetch(`/api/partners/${encodeURIComponent(targetUid)}/follow`, {
      method: 'POST',
    });
    if (res.ok) {
      const data = await res.json();
      setPartners((prev) =>
        prev.map((m) =>
          m.uid === targetUid
            ? { ...m, isFollowing: data.following, followersCount: data.followersCount }
            : m
        )
      );
      if (selectedPartner && selectedPartner.uid === targetUid) {
        setSelectedPartner({
          ...selectedPartner,
          isFollowing: data.following,
          followersCount: data.followersCount,
        });
      }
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
        setPostVideoUrl(data.url);
      } else {
        setPostImageUrl(data.url);
      }
      setStatusMsg(t(`Attached ${file.name}`, `${file.name} संलग्न गरियो।`));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handlePublishTopContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg(t('Please sign in first to share content.', 'सामग्री साझा गर्न कृपया पहिले लगइन गर्नुहोस्।'));
      return;
    }
    setPublishingPost(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postType,
          topic: postTopic,
          batchGroupId: postBatchGroupId ? Number(postBatchGroupId) : null,
          title: postTitle,
          content: postContent,
          imageUrl: postImageUrl,
          videoUrl: postVideoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to publish content.');
      setPostTitle('');
      setPostContent('');
      setPostImageUrl('');
      setPostVideoUrl('');
      setPostBatchGroupId('');
      setComposerOpen(false);
      setFeedRefreshKey((k) => k + 1);
      setFilterMode('posts');
      setStatusMsg(t('Your content has been published to your profile and society feed!', 'तपाईंको सामग्री तपाईंको प्रोफाइल र समाज फिडमा प्रकाशित भयो!'));
      loadDirectory();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish.');
    } finally {
      setPublishingPost(false);
    }
  };

  // Full-Page Facebook-Style Partner Profile View (/partners/:uid)
  if (decodedUid) {
    if (loadingProfile && !selectedPartner) {
      return (
        <div className="bg-[#EEF2F7] min-h-screen py-12 px-4">
          <div className="max-w-4xl mx-auto bg-white border-2 border-slate-200 rounded-2xl p-10 text-center text-sm font-bold text-[#0B2D6B] shadow-sm">
            {t('Loading full partner profile...', 'साझेदारको सम्पूर्ण प्रोफाइल लोड हुँदैछ...')}
          </div>
        </div>
      );
    }

    if (!selectedPartner) {
      return (
        <div className="bg-[#EEF2F7] min-h-screen py-12 px-4">
          <div className="max-w-3xl mx-auto bg-white border-2 border-slate-200 rounded-2xl p-10 text-center space-y-4 shadow-sm">
            <h1 className="font-display font-black text-2xl text-[#0B2D6B]">
              {t('Partner Profile Not Found', 'साझेदार प्रोफाइल फेला परेन')}
            </h1>
            <Link
              to="/partners"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-bold text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('Back to Our Partners', 'साझेदार सूचीमा फर्कनुहोस्')}</span>
            </Link>
          </div>
        </div>
      );
    }

    return (
      <>
        <SeoHead
          title={`${selectedPartner.fullName} — Our Partner Profile`}
          description={selectedPartner.bio || selectedPartner.headline || 'Verified partner profile on NagrikSewa.'}
        />
        <PartnerProfileView
          partner={selectedPartner}
          otherPartners={partners.filter((p) => p.uid !== selectedPartner.uid)}
          onToggleFollow={handleToggleFollow}
          onProfileRefresh={() => {
            loadSinglePartner();
            loadDirectory();
          }}
        />
      </>
    );
  }

  // Facebook Friends-Style Our Partners Directory (/partners)
  return (
    <div className="bg-[#EEF5FF] min-h-screen pb-12 text-[#0B224B]">
      <SeoHead
        title={t('Our Partners & Citizen Society', 'हाम्रो साझेदार तथा नागरिक समाज')}
        description="Search NagrikSewa Partners by name, office, or service. Follow, message directly in Inbox, share your posts, reels, and videos, or upload your partner profile."
      />

      {/* Royal Himalayan Society Header with 2x2 Glossy Color Action Buttons (Matched to Mockup) */}
      <section className="relative overflow-hidden bg-[#07225A] text-white border-b-2 border-[#F5B82E]/70">
        <img
          src={PARTNERS_HERO_BG}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07215A]/78 via-[#0B3480]/55 to-[#06225C]/92"
        />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-10 space-y-6 text-center">
          <div className="space-y-1.5">
            <div className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.18em] text-blue-100 drop-shadow-xs">
              {t('WELCOME TO OUR SOCIETY', 'हाम्रो समाजमा स्वागत छ')}
            </div>

            <h1 className="font-editorial font-black text-4xl sm:text-5xl lg:text-[3.4rem] tracking-tight leading-none drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)]">
              <span className="text-white">{t('Our', 'हाम्रा')} </span>
              <span className="text-[#FACC15]">{t('Partners', 'साझेदारहरू')}</span>
            </h1>

            <svg
              viewBox="0 0 280 18"
              className="mx-auto w-56 sm:w-64 h-3.5"
              aria-hidden="true"
            >
              <path
                d="M8,14 Q140,2 272,14"
                fill="none"
                stroke="#FACC15"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>

            <p className="text-sm sm:text-base font-bold text-white/95 drop-shadow-xs">
              {t('Together for a Digital Nepal', 'डिजिटल नेपालका लागि सँगै')}
            </p>
          </div>

          {/* 4 Header Action Buttons Arranged in 2x2 Glossy Pills with Circular Arrow Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl mx-auto">
            <Link
              to="/partners/partner%3Anagriksewa-official"
              className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0066FF] via-[#0B7AFF] to-[#0052CC] hover:brightness-105 text-white font-extrabold text-sm sm:text-base shadow-[0_8px_22px_rgba(0,70,190,0.38)] border border-white/65 transition-all min-w-0 text-left"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Handshake className="w-6 h-6 shrink-0 text-white" aria-hidden="true" />
                <span className="truncate">{t('Post from NagrikSewa', 'नागरिक सेवाको पोस्ट')}</span>
              </span>
              <span className="w-7 h-7 rounded-full border border-white/75 bg-white/15 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={() => setComposerOpen((v) => !v)}
                className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#1AD13A] via-[#13B32B] to-[#0B8F1F] hover:brightness-105 text-white font-extrabold text-sm sm:text-base shadow-[0_8px_22px_rgba(14,159,37,0.38)] border border-white/65 transition-all min-w-0 text-left"
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <FilePlus2 className="w-6 h-6 shrink-0 text-white" aria-hidden="true" />
                  <span className="truncate">
                    {composerOpen ? t('Close Composer', 'बन्द गर्नुहोस्') : t('Share Your Content', 'आफ्नो सामग्री साझा गर्नुहोस्')}
                  </span>
                </span>
                <span className="w-7 h-7 rounded-full border border-white/75 bg-white/15 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            ) : (
              <Link
                to="/login"
                className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#1AD13A] via-[#13B32B] to-[#0B8F1F] hover:brightness-105 text-white font-extrabold text-sm sm:text-base shadow-[0_8px_22px_rgba(14,159,37,0.38)] border border-white/65 transition-all min-w-0 text-left"
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <FilePlus2 className="w-6 h-6 shrink-0 text-white" aria-hidden="true" />
                  <span className="truncate">{t('Share Your Content', 'आफ्नो सामग्री साझा गर्नुहोस्')}</span>
                </span>
                <span className="w-7 h-7 rounded-full border border-white/75 bg-white/15 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </Link>
            )}

            <Link
              to="/partners/register"
              className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#FFC400] via-[#FFA000] to-[#EA580C] hover:brightness-105 text-white font-extrabold text-sm sm:text-base shadow-[0_8px_22px_rgba(234,88,12,0.38)] border border-white/65 transition-all min-w-0 text-left"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <CloudUpload className="w-6 h-6 shrink-0 text-white" aria-hidden="true" />
                <span className="truncate">{t('Upload Your Profile', 'आफ्नो प्रोफाइल अपलोड गर्नुहोस्')}</span>
              </span>
              <span className="w-7 h-7 rounded-full border border-white/75 bg-white/15 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/messages"
              className="min-h-[58px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#8A2BE2] via-[#7B1FA2] to-[#5B21B6] hover:brightness-105 border border-white/65 text-white font-extrabold text-sm sm:text-base shadow-[0_8px_22px_rgba(91,33,182,0.38)] transition-all min-w-0 text-left"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Mail className="w-6 h-6 shrink-0 text-white" aria-hidden="true" />
                <span className="truncate">{t('Messages Inbox', 'सन्देश इनबक्स')}</span>
              </span>
              <span className="w-7 h-7 rounded-full border border-white/75 bg-white/15 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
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

        {/* Inline Share Your Content Composer at the Top when toggled */}
        {composerOpen && user && (
          <form
            onSubmit={handlePublishTopContent}
            className="bg-white border-2 border-[#EA580C]/40 rounded-2xl p-5 space-y-3.5 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h2 className="font-display font-black text-base sm:text-lg text-[#0B2D6B]">
                  {t('Share Your Content with Society', 'समाजमा आफ्नो सामग्री साझा गर्नुहोस्')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('Publish a guide, Reel, video, photo, or update — shown on your full profile and community feed.', 'गाइड, रिल, भिडियो, फोटो वा अपडेट प्रकाशित गर्नुहोस् — तपाईंको प्रोफाइल र समाज फिडमा देखिनेछ।')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as typeof postType)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-[#0B2D6B] min-w-0"
              >
                <option value="guide">{t('Post / Guide', 'पोस्ट / गाइड')}</option>
                <option value="reel">{t('Reel (Short Video)', 'रिल (छोटो भिडियो)')}</option>
                <option value="video">{t('Video', 'भिडियो')}</option>
                <option value="photo">{t('Photo Post', 'फोटो पोस्ट')}</option>
                <option value="update">{t('Update', 'अद्यावधिक')}</option>
                <option value="question">{t('Ask Question', 'प्रश्न')}</option>
              </select>
              <select
                value={postTopic}
                onChange={(e) => setPostTopic(e.target.value)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-[#0B2D6B] min-w-0"
              >
                {availableTopics.map((tp) => (
                  <option key={tp} value={tp}>{tp}</option>
                ))}
              </select>
              <select
                value={postBatchGroupId}
                onChange={(e) => setPostBatchGroupId(e.target.value)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-[#0B2D6B] min-w-0"
              >
                <option value="">{t('Public Feed (All)', 'सार्वजनिक फिड (सबै)')}</option>
                {myBatches.map((bg) => (
                  <option key={bg.id} value={bg.id}>
                    {t(`Batch: ${bg.name}`, `ब्याच: ${bg.name}`)}
                    {bg.isMember || bg.isOwner ? ` (${t('Joined', 'सदस्य')})` : ''}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder={t('Title (optional)...', 'शीर्षक (ऐच्छिक)...')}
                className="bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#102A43] min-w-0"
              />
            </div>

            <textarea
              rows={3}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder={t(
                'Share helpful information, photo story, or reel caption...',
                'उपयोगी जानकारी, फोटो विवरण वा रिलको क्याप्सन लेख्नुहोस्...'
              )}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#102A43] focus:outline-none"
            />

            {(postImageUrl || postVideoUrl) && (
              <div className="space-y-2">
                <RichMediaViewer imageUrl={postImageUrl} videoUrl={postVideoUrl} compact />
                <div className="flex flex-wrap items-center gap-3">
                  {postImageUrl && (
                    <button
                      type="button"
                      onClick={() => setPostImageUrl('')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Remove Photo', 'फोटो हटाउनुहोस्')}</span>
                    </button>
                  )}
                  {postVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setPostVideoUrl('')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Remove Video', 'भिडियो हटाउनुहोस्')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F8FC] hover:bg-slate-200 border border-slate-200 text-xs font-bold text-[#0B2D6B] cursor-pointer">
                  <ImageIcon className="w-4 h-4 text-[#159447]" />
                  <span>
                    {uploadingKind === 'image'
                      ? t('Uploading...', 'अपलोड हुँदै...')
                      : postImageUrl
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
                      : postVideoUrl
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
                disabled={publishingPost}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-xs shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{publishingPost ? t('Publishing...', 'प्रकाशित हुँदै...') : t('Publish Now', 'प्रकाशित गर्नुहोस्')}</span>
              </button>
            </div>
          </form>
        )}

        {/* FIRST SECTION: Gold-Bordered Search & Filter Card (Matched to Mockup) */}
        <div className="relative bg-white border-2 border-[#F5B82E] rounded-3xl p-4 sm:p-6 space-y-4 shadow-[0_12px_32px_rgba(11,45,107,0.12)] -mt-8">
          <span
            aria-hidden="true"
            className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 bg-[#F5B82E] border-2 border-white shadow-sm"
          />
          <div className="relative">
            <Search
              className="w-5 h-5 text-[#0B224B] absolute left-4 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'Search by name, organisation/office, occupation, or address...',
                'नाम, संस्था/कार्यालय, पेशा वा ठेगाना अनुसार साझेदार खोज्नुहोस्...'
              )}
              className="w-full min-h-[50px] bg-[#F1F5F9] border border-[#DCE6F5] focus:border-[#0B224B] focus:bg-white focus:outline-none rounded-full pl-12 pr-4 py-3 text-sm sm:text-base font-bold text-[#0B224B] placeholder:text-[#5B708B] transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {(
              [
                { id: 'all', label: t('All Partners', 'सबै साझेदार'), count: partners.length, icon: Users },
                { id: 'following', label: t('Following', 'फलो गरिएका'), count: partners.filter((p) => p.isFollowing).length, icon: UserPlus },
                { id: 'highlighted', label: t('Highlighted', 'विशेष साझेदार'), count: partners.filter((p) => p.isPartnerFeatured).length, icon: Star },
              ] as const
            ).map((chip) => {
              const Icon = chip.icon;
              const active = filterMode === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilterMode(chip.id)}
                  className={`min-h-[46px] sm:min-h-[52px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-2xl text-[12px] sm:text-sm font-black transition-all min-w-0 border ${
                    active
                      ? 'bg-[#081F4D] text-white border-[#081F4D] shadow-md'
                      : 'bg-[#F4F8FF] hover:bg-[#E6F0FF] border-[#D8E5F8] text-[#0B224B]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#0B224B]'}`} aria-hidden="true" />
                  <span className="truncate">{chip.label}</span>
                  <span className="font-mono-tabular opacity-90 shrink-0">({chip.count})</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={openAssistant}
              className="min-h-[46px] sm:min-h-[52px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-2xl text-[12px] sm:text-sm font-black transition-all min-w-0 border bg-[#F4F8FF] hover:bg-[#081F4D] hover:text-white border-[#D8E5F8] text-[#0B224B]"
            >
              <Bot className="w-4 h-4 shrink-0 text-current" aria-hidden="true" />
              <span className="truncate">{t('AI Assistant', 'AI सहायक')}</span>
            </button>
          </div>

          <div className="pt-1 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setFilterMode('batches')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-black border transition-all ${
                filterMode === 'batches'
                  ? 'bg-[#081F4D] text-[#FACC15] border-[#081F4D] shadow-sm'
                  : 'bg-[#F4F8FF] hover:bg-[#E6F0FF] text-[#0B224B] border-[#D8E5F8]'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {t('Occupational & Batch Groups', 'पेशागत र ब्याच समूह')}
                {myBatches.length > 0 ? ` (${myBatches.length})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('posts')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-xs sm:text-sm font-black border transition-all ${
                filterMode === 'posts'
                  ? 'bg-[#081F4D] text-[#FACC15] border-[#081F4D] shadow-sm'
                  : 'bg-[#F4F8FF] hover:bg-[#E6F0FF] text-[#0B224B] border-[#D8E5F8]'
              }`}
            >
              <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('View Society Posts & Reels Feed', 'समाज पोस्ट र रिल्स फिड हेर्नुहोस्')}</span>
            </button>
          </div>
        </div>

        {/* Either Community Posts & Reels Feed OR Batch Groups OR Partner Rows */}
        {filterMode === 'posts' ? (
          <CommunityFeedSection
            key={feedRefreshKey}
            showComposer={false}
            onFollowChange={() => loadDirectory()}
          />
        ) : filterMode === 'batches' ? (
          <BatchGroupsSection />
        ) : (
          <div className="space-y-8">
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display font-black text-lg sm:text-xl text-[#0B2D6B]">
                {filterMode === 'following'
                  ? t('Partners You Follow', 'तपाईंले फलो गर्नुभएका साझेदार')
                  : filterMode === 'highlighted'
                  ? t('Highlighted Society Partners', 'विशेष समाज साझेदारहरू')
                  : t('People & Offices in Our Society', 'समाजका साझेदार तथा कार्यालयहरू')}
              </h2>
              <span className="text-xs font-mono-tabular font-bold text-slate-500">
                {displayedPartners.length} {t('partners', 'साझेदार')}
              </span>
            </div>

            {loadingList ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-white border border-slate-200 rounded-2xl p-4 h-28 animate-pulse"
                  />
                ))}
              </div>
            ) : displayedPartners.length === 0 ? (
              <div className="bg-white border-2 border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-sm">
                <p className="text-sm font-bold text-slate-600">
                  {t(
                    'No partners matched your search. Try another name, office, or service.',
                    'तपाईंको खोज अनुसार कुनै साझेदार फेला परेन।'
                  )}
                </p>
                <Link
                  to="/partners/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-xs transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t('Upload Your Partner Profile', 'आफ्नो साझेदार प्रोफाइल अपलोड गर्नुहोस्')}</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {displayedPartners.map((m) => {
                  const isOwn = Boolean(profile && profile.uid === m.uid);
                  const displayOffice =
                    m.officeName || m.headline || t('NagrikSewa Society Partner', 'नागरिक सेवा समाज साझेदार');

                  return (
                    <div
                      key={m.uid}
                      className={`bg-white border-2 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 shadow-sm hover:shadow-md transition-all ${
                        m.isPartnerFeatured
                          ? 'border-[#FACC15]/80 hover:border-[#EA580C]'
                          : 'border-slate-200 hover:border-[#2385D1]'
                      }`}
                    >
                      {/* Clickable Circular Photo -> Full Partner Profile */}
                      <Link
                        to={`/partners/${encodeURIComponent(m.uid)}`}
                        aria-label={m.fullName}
                        className="shrink-0 hover:scale-[1.03] transition-transform"
                      >
                        <PartnerCircleAvatar name={m.fullName} avatarUrl={m.avatarUrl} />
                      </Link>

                      {/* Right Content: Strictly Name, Office Name, Follow & Message buttons */}
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <Link
                          to={`/partners/${encodeURIComponent(m.uid)}`}
                          className="block group space-y-1"
                        >
                          <div className="font-display font-black text-base sm:text-xl text-[#0B2D6B] group-hover:text-[#2385D1] truncate flex items-center gap-1.5">
                            <span className="truncate">{m.fullName}</span>
                            {m.isPartnerFeatured && (
                              <Star
                                className="w-4 h-4 sm:w-5 sm:h-5 fill-[#FACC15] text-[#D97706] shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="text-xs sm:text-base font-bold text-slate-600 group-hover:text-[#0B2D6B] flex items-center gap-1.5 truncate">
                            <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#159447] shrink-0" aria-hidden="true" />
                            <span className="truncate">{displayOffice}</span>
                          </div>
                          {(m.partnerPosition || m.occupationSummary || m.address) && (
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs font-semibold text-slate-500">
                              {(m.partnerPosition || m.occupationSummary) && (
                                <span className="inline-flex items-center gap-1 truncate max-w-full">
                                  <Briefcase className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#0066FF] shrink-0" aria-hidden="true" />
                                  <span className="truncate">{m.partnerPosition || m.occupationSummary}</span>
                                </span>
                              )}
                              {m.address && (
                                <span className="inline-flex items-center gap-1 truncate max-w-full">
                                  <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                                  <span className="truncate">{m.address}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </Link>

                        {/* Side-by-side Action Buttons: Follow + Message */}
                        <div className="grid grid-cols-2 gap-2">
                          {isOwn ? (
                            <Link
                              to={`/partners/${encodeURIComponent(m.uid)}`}
                              className="min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] text-white font-black text-xs sm:text-sm transition-all shadow-sm min-w-0"
                            >
                              <span className="truncate">{t('My Profile', 'मेरो प्रोफाइल')}</span>
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleFollow(m.uid)}
                              className={`min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all shadow-sm min-w-0 ${
                                m.isFollowing
                                  ? 'bg-[#E8F5EE] hover:bg-[#D5EEDF] border-2 border-[#159447]/40 text-[#159447]'
                                  : 'bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] hover:from-[#08214F] hover:to-[#1E40AF] text-white'
                              }`}
                            >
                              {m.isFollowing ? (
                                <>
                                  <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{t('Following', 'फलो गरिएको')}</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{t('Follow', 'फलो गर्नुहोस्')}</span>
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setMessageTarget({
                                uid: m.uid,
                                fullName: m.fullName,
                                headline: displayOffice,
                                avatarUrl: m.avatarUrl,
                                isPartnerFeatured: m.isPartnerFeatured,
                                contextType: 'partner',
                              })
                            }
                            className="min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl sm:rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-xs sm:text-sm shadow-sm transition-all min-w-0"
                          >
                            <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                            <span className="truncate">{t('Message', 'सन्देश')}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <BatchGroupsSection />
          </div>
        )}
      </div>

      <MessageComposerModal
        open={Boolean(messageTarget)}
        onClose={() => setMessageTarget(null)}
        recipient={messageTarget}
      />
    </div>
  );
}
