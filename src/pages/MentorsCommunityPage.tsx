import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  Pencil,
  Search,
  Star,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import { parseJsonResponse } from '../lib/api';
import { getStaticPartnerByUid, getStaticPartners } from '../lib/staticBootstrap';
import { CommunityFeedSection } from '../components/CommunityFeedSection';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export interface MentorCard {
  id: number;
  uid: string;
  fullName: string;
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

function MentorAvatar({ name, avatarUrl, size = 'md' }: { name: string; avatarUrl?: string; size?: 'md' | 'lg' }) {
  const safeAvatar = getSafeUrl(avatarUrl);
  const initials = (name || 'NP')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
  const dims = size === 'lg' ? 'w-20 h-20 text-xl' : 'w-12 h-12 text-sm';

  if (safeAvatar) {
    return (
      <div className={`${dims} rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0`}>
        <SafeImage src={safeAvatar} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }
  return (
    <div
      className={`${dims} rounded-xl bg-[#102A43] text-white font-display font-bold flex items-center justify-center shrink-0`}
    >
      {initials || 'NP'}
    </div>
  );
}

export function MentorsCommunityPage() {
  const { uid } = useParams();
  const decodedUid = uid ? decodeURIComponent(uid) : '';
  const { t } = useLanguage();
  const { user, profile, authFetch, refreshProfile } = useAuth();

  const [partners, setPartners] = useState<MentorCard[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<MentorCard | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'highlighted'>('all');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Quick Edit My Partner Card state
  const [editMyCardOpen, setEditMyCardOpen] = useState(false);
  const [partnerForm, setPartnerForm] = useState({
    fullName: '',
    address: '',
    officeName: '',
    officeAddress: '',
    partnerPosition: '',
    headline: '',
    expertise: '',
    bio: '',
    avatarUrl: '',
    isMentor: true,
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (profile) {
      setPartnerForm({
        fullName: profile.fullName || '',
        address: profile.address || '',
        officeName: profile.officeName || '',
        officeAddress: profile.officeAddress || '',
        partnerPosition: profile.partnerPosition || '',
        headline: profile.headline || '',
        expertise: profile.expertise || '',
        bio: profile.bio || '',
        avatarUrl: profile.avatarUrl || '',
        isMentor: profile.isMentor !== false,
      });
    }
  }, [profile]);

  const loadDirectory = useCallback(async () => {
    setLoadingList(true);
    try {
      const qParam = searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : '';
      const res = await authFetch(`/api/partners${qParam}`);
      const data = res.ok
        ? await parseJsonResponse<{ partners?: MentorCard[]; mentors?: MentorCard[] }>(res)
        : null;
      const list = data?.partners || data?.mentors;
      if (Array.isArray(list)) {
        setPartners(list);
      } else {
        setPartners(getStaticPartners(searchQuery));
      }
    } catch {
      setPartners(getStaticPartners(searchQuery));
    } finally {
      setLoadingList(false);
    }
  }, [authFetch, searchQuery]);

  const loadSinglePartner = useCallback(async () => {
    if (!decodedUid) {
      setSelectedPartner(null);
      return;
    }
    setLoadingList(true);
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
      setLoadingList(false);
    }
  }, [authFetch, decodedUid]);

  useEffect(() => {
    if (decodedUid) {
      loadSinglePartner();
    } else {
      loadDirectory();
    }
  }, [decodedUid, loadDirectory, loadSinglePartner]);

  const displayedPartners = useMemo(() => {
    if (filterMode === 'highlighted') {
      return partners.filter((p) => p.isPartnerFeatured);
    }
    return partners;
  }, [partners, filterMode]);

  const handleToggleFollow = async (targetUid: string) => {
    if (!user) {
      setErrorMsg(t('Please sign in to follow partners.', 'साझेदार फलो गर्न कृपया लगइन गर्नुहोस्।'));
      return;
    }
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

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setPartnerForm((prev) => ({ ...prev, avatarUrl: data.url }));
      setStatusMsg(t('Profile photo uploaded. Click Save Partner Profile to apply.', 'प्रोफाइल फोटो अपलोड भयो।'));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveMyPartnerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partnerForm),
    });
    if (res.ok) {
      await refreshProfile();
      setEditMyCardOpen(false);
      setStatusMsg(t('Your public Our Partner profile has been updated!', 'तपाईंको साझेदार प्रोफाइल अद्यावधिक भयो!'));
      loadDirectory();
      if (decodedUid) loadSinglePartner();
    } else {
      setErrorMsg(t('Unable to save partner profile.', 'साझेदार प्रोफाइल सुरक्षित गर्न सकिएन।'));
    }
  };

  // Single Partner Public Profile View (/partners/:uid)
  if (decodedUid) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <SeoHead
          title={selectedPartner ? `${selectedPartner.fullName} — Our Partner Profile` : 'Our Partner Profile'}
          description={selectedPartner?.bio || selectedPartner?.headline || 'Verified partner profile on NagrikSewa.'}
        />

        <div>
          <Link
            to="/partners"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2385D1] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('Back to Our Partner Directory', 'साझेदार निर्देशिकामा फर्कनुहोस्')}</span>
          </Link>
        </div>

        {loadingList ? (
          <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ) : !selectedPartner ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <h1 className="font-display font-bold text-xl text-[#102A43]">
              {t('Partner Profile Not Found', 'साझेदार प्रोफाइल फेला परेन')}
            </h1>
            <Link to="/partners" className="inline-block px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg">
              {t('Browse All Partners', 'सबै साझेदार हेर्नुहोस्')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Sidebar: Partner Card */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-start gap-4">
                  <MentorAvatar
                    name={selectedPartner.fullName}
                    avatarUrl={selectedPartner.avatarUrl}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#159447]">
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('Our Partner', 'हाम्रो साझेदार')}</span>
                      {selectedPartner.isPartnerFeatured && (
                        <span className="inline-flex items-center gap-0.5 text-amber-700 font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          <span>{t('Featured', 'विशेष')}</span>
                        </span>
                      )}
                    </div>
                    <h1 className="font-display font-bold text-xl text-[#102A43] mt-0.5 leading-snug">
                      {selectedPartner.fullName}
                    </h1>
                    {selectedPartner.partnerPosition && (
                      <p className="text-xs font-semibold text-[#2385D1] mt-0.5 flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 shrink-0" />
                        <span>{selectedPartner.partnerPosition}</span>
                      </p>
                    )}
                    <p className="text-xs text-slate-600 mt-1">{selectedPartner.headline}</p>
                  </div>
                </div>

                {selectedPartner.bio && (
                  <p className="text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-3">
                    {selectedPartner.bio}
                  </p>
                )}

                <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  {selectedPartner.officeName && (
                    <div className="flex items-start gap-2">
                      <Building2 className="w-4 h-4 text-[#102A43] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <div className="font-semibold text-[#102A43]">{selectedPartner.officeName}</div>
                        {selectedPartner.officeAddress && (
                          <div className="text-slate-500">{selectedPartner.officeAddress}</div>
                        )}
                      </div>
                    </div>
                  )}
                  {(selectedPartner.address || selectedPartner.location) && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#159447] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{selectedPartner.address || selectedPartner.location}</span>
                    </div>
                  )}
                  {selectedPartner.expertise && (
                    <div className="pt-1">
                      <div className="text-[11px] font-semibold text-[#102A43]">
                        {t('Partner Service Areas:', 'साझेदार सेवा क्षेत्रहरू:')}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{selectedPartner.expertise}</div>
                    </div>
                  )}
                </div>

                {/* Tabular Social Counts */}
                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-center">
                  <div>
                    <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                      {selectedPartner.followersCount}
                    </div>
                    <div className="text-[11px] text-slate-500">{t('Followers', 'फलोअर्स')}</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                      {selectedPartner.followingCount}
                    </div>
                    <div className="text-[11px] text-slate-500">{t('Following', 'फलोइङ')}</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                      {selectedPartner.postsCount}
                    </div>
                    <div className="text-[11px] text-slate-500">{t('Posts', 'पोस्ट')}</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular font-bold text-base text-[#159447]">
                      {selectedPartner.repliesCount}
                    </div>
                    <div className="text-[11px] text-slate-500">{t('Answers', 'उत्तर')}</div>
                  </div>
                </div>

                {(!profile || profile.uid !== selectedPartner.uid) ? (
                  <button
                    type="button"
                    onClick={() => handleToggleFollow(selectedPartner.uid)}
                    className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      selectedPartner.isFollowing
                        ? 'bg-[#F5F8FC] border border-slate-300 text-[#102A43]'
                        : 'bg-[#159447] hover:bg-[#117A3B] text-white'
                    }`}
                  >
                    {selectedPartner.isFollowing ? (
                      <>
                        <UserCheck className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                        <span>{t('Following Partner', 'फलो गरिएको छ')}</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" aria-hidden="true" />
                        <span>{t('Follow Partner', 'साझेदार फलो गर्नुहोस्')}</span>
                      </>
                    )}
                  </button>
                ) : (
                  <Link
                    to="/dashboard/profile"
                    className="w-full py-2.5 px-4 rounded-lg bg-[#102A43] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('Edit My Partner Profile', 'मेरो साझेदार प्रोफाइल सम्पादन')}</span>
                  </Link>
                )}
              </div>
            </aside>

            {/* Right Main: Posts, Videos, Photos & Q&A from this Partner */}
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <h2 className="font-display font-bold text-base text-[#102A43]">
                  {t(
                    `Videos, Photos, Guides & Q&A by ${selectedPartner.fullName}`,
                    `${selectedPartner.fullName} द्वारा साझा भिडियो, फोटो तथा प्रश्नोत्तर`
                  )}
                </h2>
              </div>
              <CommunityFeedSection
                authorUid={selectedPartner.uid}
                showComposer={Boolean(profile && profile.uid === selectedPartner.uid)}
                onFollowChange={() => loadSinglePartner()}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full Our Partner Directory & Community Hub (/partners)
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <SeoHead
        title={t('Our Partner Directory, Posts & Q&A', 'हाम्रो साझेदार निर्देशिका, पोस्ट तथा प्रश्नोत्तर')}
        description="Explore verified NagrikSewa Partners across Nepal, view their office location, position, client progress, follow updates, post videos/photos/text, and ask questions."
      />

      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#159447]">
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>{t('Verified Service & Business Partner Network', 'प्रमाणित सेवा तथा व्यवसाय साझेदार नेटवर्क')}</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43]">
            {t('Our Partner Directory & Community Q&A', 'हाम्रो साझेदार निर्देशिका तथा सामुदायिक प्रश्नोत्तर')}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {t(
              'Connect with verified Partners across Nepal. View office details, client progress, commission & completed work, post videos, photos, or text updates, follow partners, and ask questions in comments.',
              'नेपालभरिका प्रमाणित साझेदारहरूसँग जोडिनुहोस्। कार्यालय विवरण, ग्राहक संख्या, सम्पन्न कार्य हेर्नुहोस्, भिडियो, फोटो वा लेख पोस्ट गर्नुहोस्, र प्रश्नोत्तर गर्नुहोस्।'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user && profile ? (
            <>
              <button
                type="button"
                onClick={() => setEditMyCardOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('My Partner Profile Settings', 'मेरो साझेदार परिचय सेटिङ')}</span>
              </button>
              <Link
                to={`/partners/${encodeURIComponent(profile.uid)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 text-[#102A43] text-xs font-semibold rounded-lg hover:border-[#102A43]"
              >
                <span>{t('View My Public Profile', 'मेरो सार्वजनिक प्रोफाइल')}</span>
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2.5 bg-[#159447] text-white text-xs font-semibold rounded-lg"
            >
              {t('Sign In to Join Our Partner', 'साझेदार बन्न लगइन गर्नुहोस्')}
            </Link>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 bg-[#F5F8FC] border border-[#159447]/40 rounded-xl text-xs text-[#102A43]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Inline Edit My Partner Card Drawer */}
      {editMyCardOpen && user && (
        <form
          onSubmit={handleSaveMyPartnerProfile}
          className="bg-white border-2 border-[#159447]/30 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display font-bold text-lg text-[#102A43]">
                {t('Customize Your Public Partner Profile', 'तपाईंको सार्वजनिक साझेदार प्रोफाइल सजाउनुहोस्')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(
                  'Shown on Our Partner carousel, directory cards, and your posts. Progress metrics (Clients Found, Work Done, Commission) are verified by Admin.',
                  'हाम्रो साझेदार स्लाइड र निर्देशिकामा देखिनेछ। प्रगति विवरण प्रशासनद्वारा प्रमाणित गरिन्छ।'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Full Name', 'पूरा नाम')}</label>
              <input
                type="text"
                required
                value={partnerForm.fullName}
                onChange={(e) => setPartnerForm({ ...partnerForm, fullName: e.target.value })}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Position / Title', 'पद / भूमिका')}</label>
              <input
                type="text"
                value={partnerForm.partnerPosition}
                onChange={(e) => setPartnerForm({ ...partnerForm, partnerPosition: e.target.value })}
                placeholder="e.g. Regional Service Partner"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Personal Address', 'व्यक्तिगत ठेगाना')}</label>
              <input
                type="text"
                value={partnerForm.address}
                onChange={(e) => setPartnerForm({ ...partnerForm, address: e.target.value })}
                placeholder="e.g. Baneshwor, Kathmandu"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Office Name', 'कार्यालयको नाम')}</label>
              <input
                type="text"
                value={partnerForm.officeName}
                onChange={(e) => setPartnerForm({ ...partnerForm, officeName: e.target.value })}
                placeholder="e.g. Nepal Sewa Desk Pvt. Ltd."
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Office Address', 'कार्यालयको ठेगाना')}</label>
              <input
                type="text"
                value={partnerForm.officeAddress}
                onChange={(e) => setPartnerForm({ ...partnerForm, officeAddress: e.target.value })}
                placeholder="e.g. Putalisadak-31, Kathmandu"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Partner Headline', 'साझेदार शीर्षक')}</label>
              <input
                type="text"
                value={partnerForm.headline}
                onChange={(e) => setPartnerForm({ ...partnerForm, headline: e.target.value })}
                placeholder="e.g. Lok Sewa, PAN & Passport Partner"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Expertise Topics', 'दक्षता विषयहरू')}</label>
              <input
                type="text"
                value={partnerForm.expertise}
                onChange={(e) => setPartnerForm({ ...partnerForm, expertise: e.target.value })}
                placeholder="e.g. PSC Forms, Passport Renewal, PAN/VAT"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('Profile Photo URL or Upload', 'प्रोफाइल फोटो')}</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={partnerForm.avatarUrl}
                  onChange={(e) => setPartnerForm({ ...partnerForm, avatarUrl: e.target.value })}
                  placeholder="https://... or upload"
                  className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
                <label className="inline-flex items-center gap-1 px-3 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingAvatar ? '...' : t('Upload', 'अपलोड')}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] cursor-pointer">
                <input
                  type="checkbox"
                  checked={partnerForm.isMentor}
                  onChange={(e) => setPartnerForm({ ...partnerForm, isMentor: e.target.checked })}
                  className="accent-[#159447]"
                />
                <span>{t('List me in Our Partner Directory', 'साझेदार निर्देशिकामा देखाउनुहोस्')}</span>
              </label>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold mb-1">{t('Short Bio & Services', 'संक्षिप्त परिचय र सेवा')}</label>
              <textarea
                rows={2}
                value={partnerForm.bio}
                onChange={(e) => setPartnerForm({ ...partnerForm, bio: e.target.value })}
                placeholder={t(
                  'Share your office background and how you assist citizens...',
                  'आफ्नो अनुभव र नागरिकलाई प्रदान गर्ने सेवाबारे लेख्नुहोस्...'
                )}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditMyCardOpen(false)}
              className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg text-slate-600"
            >
              {t('Cancel', 'रद्द')}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('Save Partner Profile', 'साझेदार प्रोफाइल सुरक्षित गर्नुहोस्')}</span>
            </button>
          </div>
        </form>
      )}

      {/* Two-Column Layout: Our Partner Cards + Posts & Q&A Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-[#102A43]">
                {t('Our Partner List', 'हाम्रो साझेदार सूची')}
              </h2>
              <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                    filterMode === 'all' ? 'bg-[#102A43] text-white' : 'text-slate-600'
                  }`}
                >
                  {t('All', 'सबै')} ({partners.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('highlighted')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                    filterMode === 'highlighted' ? 'bg-[#102A43] text-white' : 'text-slate-600'
                  }`}
                >
                  <Star className="w-3 h-3 text-amber-400" />
                  <span>{t('Highlighted', 'विशेष')}</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search partners by name, office, position, address...', 'नाम, कार्यालय, पद वा ठेगाना खोज्नुहोस्...')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-[#102A43]"
              />
            </div>
          </div>

          {loadingList ? (
            <div className="space-y-3">
              <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <div className="space-y-3">
              {displayedPartners.map((m) => (
                <div
                  key={m.uid}
                  className={`bg-white border rounded-xl p-4 hover:border-[#2385D1] transition-colors space-y-3 ${
                    m.isPartnerFeatured ? 'border-amber-300' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to={`/partners/${encodeURIComponent(m.uid)}`}
                      className="flex items-start gap-3 min-w-0 group"
                    >
                      <MentorAvatar name={m.fullName} avatarUrl={m.avatarUrl} />
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[#102A43] group-hover:text-[#159447] flex items-center gap-1.5 truncate">
                          <span className="truncate">{m.fullName}</span>
                          {m.isPartnerFeatured && (
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        {m.partnerPosition && (
                          <div className="text-[11px] font-semibold text-[#2385D1] line-clamp-1">
                            {m.partnerPosition}
                          </div>
                        )}
                        <div className="text-xs text-slate-600 line-clamp-1">{m.headline}</div>
                      </div>
                    </Link>

                    {(!profile || profile.uid !== m.uid) && (
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(m.uid)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                          m.isFollowing
                            ? 'bg-[#F5F8FC] border border-slate-300 text-[#102A43]'
                            : 'bg-[#102A43] text-white hover:bg-[#1B3B5A]'
                        }`}
                      >
                        {m.isFollowing ? (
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
                  </div>

                  {/* Office & Location Summary */}
                  <div className="text-[11px] text-slate-600 space-y-1 bg-[#F8FAFC] border border-slate-100 rounded-lg p-2.5">
                    {m.officeName && (
                      <div className="flex items-start gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#102A43] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#102A43]">{m.officeName}</strong>
                          {m.officeAddress && ` · ${m.officeAddress}`}
                        </span>
                      </div>
                    )}
                    {(m.address || m.location) && (
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-[#159447] shrink-0" />
                        <span>{m.address || m.location}</span>
                      </div>
                    )}
                  </div>

                  {m.bio && <p className="text-xs text-slate-600 line-clamp-2">{m.bio}</p>}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="tabular-nums">
                      {m.followersCount} {t('Followers', 'फलोअर्स')} · {m.postsCount} {t('Posts', 'पोस्ट')} · {m.repliesCount} {t('Answers', 'उत्तर')}
                    </span>
                    <Link
                      to={`/partners/${encodeURIComponent(m.uid)}`}
                      className="font-semibold text-[#2385D1] hover:underline"
                    >
                      {t('Know Profile →', 'प्रोफाइल हेर्नुहोस् →')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Full Community Posts (Video/Image/Text) & Partner Q&A */}
        <section className="lg:col-span-7 space-y-4">
          <CommunityFeedSection
            showComposer={true}
            onFollowChange={() => loadDirectory()}
          />
        </section>
      </div>
    </div>
  );
}
