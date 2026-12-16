import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Check,
  MapPin,
  MessageCircle,
  Store,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useLanguage } from '../../context/LanguageContext';
import { parseJsonResponse } from '../../lib/api';
import { getSafeUrl } from '../../lib/media';
import { getStaticPartners } from '../../lib/staticBootstrap';
import type { MentorCard } from '../../pages/MentorsCommunityPage';
import { HomeOnePageModal } from './HomeOnePageModal';
import type { HomeFeedPost } from './HomeSocialCommunitySection';
import { MessageComposerModal, type MessageRecipient } from '../MessageComposerModal';
import { BatchGroupsSection } from '../BatchGroupsSection';

export interface MiniConnectionProfile {
  id: number;
  uid: string;
  fullName: string;
  headline: string;
  officeName?: string;
  address?: string;
  avatarUrl?: string;
  isPartnerFeatured?: boolean;
  isMentor?: boolean;
  followersCount: number;
  isFollowing: boolean;
  requestId?: number;
  requestStatus?: 'none' | 'incoming' | 'outgoing' | 'accepted';
}

export interface SuggestedShopSummary {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  categorySlug: string;
  address: string;
  logoUrl: string;
  isVerified: boolean;
  followersCount: number;
  isFollowing: boolean;
}

interface HomeConnectionsSectionProps {
  externalProfileUid?: string | null;
  onClearExternalProfile?: () => void;
  onSelectShopSlug?: (slug: string) => void;
}

type ConnectionTab = 'requests' | 'people' | 'partners' | 'shops' | 'batches';

export function HomeConnectionsSection({
  externalProfileUid,
  onClearExternalProfile,
  onSelectShopSlug,
}: HomeConnectionsSectionProps) {
  const { user, authFetch } = useAuth();
  const { localBusinesses } = useData();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<ConnectionTab>('requests');
  const [loading, setLoading] = useState(true);
  const [incomingRequests, setIncomingRequests] = useState<MiniConnectionProfile[]>([]);
  const [friends, setFriends] = useState<MiniConnectionProfile[]>([]);
  const [suggestedPeople, setSuggestedPeople] = useState<MiniConnectionProfile[]>([]);
  const [suggestedPartners, setSuggestedPartners] = useState<MiniConnectionProfile[]>([]);
  const [suggestedShops, setSuggestedShops] = useState<SuggestedShopSummary[]>([]);

  // In-page Profile Modal state
  const [internalProfileUid, setInternalProfileUid] = useState<string | null>(null);
  const [profileDetail, setProfileDetail] = useState<MentorCard | null>(null);
  const [profilePosts, setProfilePosts] = useState<HomeFeedPost[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [messageTarget, setMessageTarget] = useState<MessageRecipient | null>(null);

  const activeProfileUid = externalProfileUid || internalProfileUid;

  const loadConnections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/friends/overview');
      const data = res.ok
        ? await parseJsonResponse<{
            incomingRequests?: MiniConnectionProfile[];
            friends?: MiniConnectionProfile[];
            suggestedPeople?: MiniConnectionProfile[];
            suggestedPartners?: MiniConnectionProfile[];
            suggestedShops?: SuggestedShopSummary[];
          }>(res)
        : null;

      if (data && (Array.isArray(data.suggestedPartners) || Array.isArray(data.incomingRequests))) {
        const inc = data.incomingRequests || [];
        setIncomingRequests(inc);
        setFriends(data.friends || []);
        setSuggestedPeople(data.suggestedPeople || []);
        setSuggestedPartners(data.suggestedPartners || []);
        setSuggestedShops(data.suggestedShops || []);
        if (inc.length === 0 && (data.suggestedPartners || []).length > 0 && activeTab === 'requests') {
          setActiveTab('partners');
        }
      } else {
        const fallbackPartners = getStaticPartners().map((p) => ({
          id: p.id,
          uid: p.uid,
          fullName: p.fullName,
          headline: p.headline,
          officeName: p.officeName,
          address: p.address,
          avatarUrl: p.avatarUrl,
          isPartnerFeatured: p.isPartnerFeatured,
          isMentor: p.isMentor,
          followersCount: p.followersCount,
          isFollowing: p.isFollowing,
          requestStatus: 'none' as const,
        }));
        setIncomingRequests([]);
        setFriends([]);
        setSuggestedPeople([]);
        setSuggestedPartners(fallbackPartners);
        setSuggestedShops(
          localBusinesses.slice(0, 8).map((b) => ({
            id: b.id,
            slug: b.slug,
            nameEn: b.businessNameEn,
            nameNe: b.businessNameNe,
            categorySlug: b.categorySlug,
            address: [b.streetAddress, b.municipalityName].filter(Boolean).join(', '),
            logoUrl: b.logoUrl || b.coverImageUrl || '',
            isVerified: b.isVerified,
            followersCount: 0,
            isFollowing: false,
          }))
        );
      }
    } catch {
      setIncomingRequests([]);
      setSuggestedPartners([]);
    } finally {
      setLoading(false);
    }
  }, [authFetch, localBusinesses, activeTab]);

  useEffect(() => {
    loadConnections();
    if (!user && activeTab === 'batches') {
      setActiveTab('partners');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!activeProfileUid) {
      setProfileDetail(null);
      setProfilePosts([]);
      return;
    }
    let cancelled = false;
    setLoadingProfile(true);
    Promise.all([
      authFetch(`/api/partners/${encodeURIComponent(activeProfileUid)}`).then((r) =>
        r.ok ? r.json() : null
      ),
      authFetch(`/api/community/feed?authorUid=${encodeURIComponent(activeProfileUid)}&limit=10`).then(
        (r) => (r.ok ? r.json() : null)
      ),
    ])
      .then(([pData, fData]) => {
        if (cancelled) return;
        const card: MentorCard | null = pData?.partner || pData?.mentor || null;
        if (card) {
          setProfileDetail(card);
        } else {
          const fallback = getStaticPartners().find((m) => m.uid === activeProfileUid) || null;
          setProfileDetail(fallback);
        }
        setProfilePosts(Array.isArray(fData?.posts) ? fData.posts : []);
      })
      .catch(() => {
        if (!cancelled) setProfileDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeProfileUid, authFetch]);

  const handleRespondRequest = async (requestId: number, action: 'accept' | 'decline') => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, action }),
    });
    if (res.ok) {
      await loadConnections();
    }
  };

  const handleSendFriendRequest = async (targetUid: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetUid }),
    });
    if (res.ok) {
      const data = await res.json();
      setSuggestedPeople((prev) =>
        prev.map((p) => (p.uid === targetUid ? { ...p, requestStatus: data.status === 'accepted' ? 'accepted' : 'outgoing' } : p))
      );
      setSuggestedPartners((prev) =>
        prev.map((p) => (p.uid === targetUid ? { ...p, requestStatus: data.status === 'accepted' ? 'accepted' : 'outgoing' } : p))
      );
    }
  };

  const handleToggleFollowPerson = async (targetUid: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch(`/api/partners/${encodeURIComponent(targetUid)}/follow`, {
      method: 'POST',
    });
    if (res.ok) {
      const data = await res.json();
      const apply = (list: MiniConnectionProfile[]) =>
        list.map((p) =>
          p.uid === targetUid
            ? { ...p, isFollowing: data.following, followersCount: data.followersCount }
            : p
        );
      setSuggestedPeople(apply);
      setSuggestedPartners(apply);
      setIncomingRequests(apply);
      setFriends(apply);
      setProfileDetail((prev) =>
        prev && prev.uid === targetUid
          ? { ...prev, isFollowing: data.following, followersCount: data.followersCount }
          : prev
      );
    }
  };

  const handleToggleFollowShop = async (businessId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch(`/api/businesses/${businessId}/follow`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setSuggestedShops((prev) =>
        prev.map((s) =>
          s.id === businessId
            ? { ...s, isFollowing: data.following, followersCount: data.followersCount }
            : s
        )
      );
    }
  };

  const closeProfileModal = () => {
    setInternalProfileUid(null);
    if (externalProfileUid && onClearExternalProfile) onClearExternalProfile();
  };

  return (
    <section
      id="connections"
      className="bg-[#F0F2F5] border-b border-[#CED0D4] py-10 sm:py-12"
      aria-label={t('Friend Requests and Follow Suggestions', 'साथी अनुरोध र फलो सुझावहरू')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white border border-[#CED0D4] rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
              <Users className="w-5 h-5" aria-hidden="true" />
              <span>{t('People, Partners & Local Shops', 'नागरिक सञ्जाल, साझेदार र पसलहरू')}</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-[#050505] mt-1">
              {t('Friend Requests & Follow Suggestions', 'साथी अनुरोध र उपयोगी फलो सुझाव')}
            </h2>
          </div>

          <Link
            to="/partners"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-sm sm:text-[15px] font-extrabold text-[#050505] transition-colors shrink-0"
          >
            <span>{t('Open Full Partners Directory', 'सबै साझेदार निर्देशिका हेर्नुहोस्')}</span>
          </Link>
        </div>

        {/* Category Switcher */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1" role="tablist">
          {[
            {
              key: 'requests' as const,
              ne: `साथी अनुरोध (${incomingRequests.length})`,
              en: `Friend Requests (${incomingRequests.length})`,
            },
            {
              key: 'partners' as const,
              ne: `साझेदार र पृष्ठहरू (${suggestedPartners.length})`,
              en: `Suggested Partners (${suggestedPartners.length})`,
            },
            {
              key: 'people' as const,
              ne: `नागरिक सदस्यहरू (${suggestedPeople.length})`,
              en: `Suggested People (${suggestedPeople.length})`,
            },
            {
              key: 'shops' as const,
              ne: `नजिकका पसलहरू (${suggestedShops.length})`,
              en: `Suggested Shops (${suggestedShops.length})`,
            },
            ...(user
              ? [
                  {
                    key: 'batches' as const,
                    ne: 'मेरो ब्याच समूह र साथीहरू',
                    en: 'Batch Groups & Friends',
                  },
                ]
              : []),
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[46px] px-5 py-2.5 rounded-full text-sm sm:text-[15px] font-bold whitespace-nowrap transition-colors tabular-nums ${
                  active
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-white text-[#050505] border border-[#CED0D4] hover:bg-[#E4E6EB]'
                }`}
              >
                {lang === 'ne' ? tab.ne : tab.en}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-56 rounded-2xl bg-white border border-[#CED0D4]" />
            ))}
          </div>
        ) : (
          <>
            {/* TAB 1: FRIEND REQUESTS */}
            {activeTab === 'requests' && (
              <div className="space-y-4">
                {!user ? (
                  <div className="bg-white border border-[#CED0D4] rounded-2xl p-8 text-center space-y-3 shadow-sm">
                    <p className="font-display font-extrabold text-lg text-[#050505]">
                      {t('Sign in to see your friend requests and connections.', 'तपाईंका साथी अनुरोध र जडानहरू हेर्न कृपया लगइन गर्नुहोस्।')}
                    </p>
                    <Link
                      to="/login"
                      className="min-h-[48px] inline-flex items-center px-6 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm sm:text-base font-bold"
                    >
                      {t('Sign In', 'लगइन गर्नुहोस्')}
                    </Link>
                  </div>
                ) : incomingRequests.length === 0 ? (
                  <div className="bg-white border border-[#CED0D4] rounded-2xl p-8 text-center space-y-2 shadow-sm">
                    <p className="font-display font-extrabold text-lg text-[#050505]">
                      {t('No pending friend requests right now.', 'हाल कुनै नयाँ साथी अनुरोध आएको छैन।')}
                    </p>
                    <p className="text-sm sm:text-base text-[#65676B]">
                      {friends.length > 0
                        ? t(`You are connected with ${friends.length} friend(s). Explore Suggested People or Partners.`, `तपाईंका ${friends.length} जना साथी छन्। अन्य सदस्य वा साझेदारसँग जोडिनुहोस्।`)
                        : t('Explore Suggested People and Partners to connect.', 'सुझाव गरिएका व्यक्ति र साझेदार ट्याबबाट साथी थप्नुहोस्।')}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {incomingRequests.map((reqItem) => (
                      <div
                        key={reqItem.requestId || reqItem.uid}
                        className="bg-white border border-[#CED0D4] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm"
                      >
                        <button
                          type="button"
                          onClick={() => setInternalProfileUid(reqItem.uid)}
                          className="flex items-center gap-3.5 text-left"
                        >
                          {getSafeUrl(reqItem.avatarUrl) ? (
                            <img
                              src={getSafeUrl(reqItem.avatarUrl)}
                              alt={reqItem.fullName}
                              className="w-16 h-16 rounded-full object-cover border border-[#CED0D4] shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-[#1877F2] text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                              {reqItem.fullName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-base text-[#050505] truncate">
                              {reqItem.fullName}
                            </div>
                            <div className="text-sm text-[#65676B] truncate">{reqItem.headline}</div>
                          </div>
                        </button>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => reqItem.requestId && handleRespondRequest(reqItem.requestId, 'accept')}
                            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold"
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>{t('Confirm', 'स्वीकार')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => reqItem.requestId && handleRespondRequest(reqItem.requestId, 'decline')}
                            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] text-sm font-bold"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                            <span>{t('Remove', 'हटाउनुहोस्')}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2 & 3: SUGGESTED PARTNERS & PEOPLE */}
            {(activeTab === 'partners' || activeTab === 'people') && (
              <div>
                {(activeTab === 'partners' ? suggestedPartners : suggestedPeople).length === 0 ? (
                  <div className="bg-white border border-[#CED0D4] rounded-2xl p-8 text-center text-base text-[#65676B]">
                    {t('No registered profiles in this list yet.', 'यस सूचीमा हाल कुनै दर्ता प्रोफाइल उपलब्ध छैन।')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {(activeTab === 'partners' ? suggestedPartners : suggestedPeople).map((person) => (
                      <div
                        key={person.uid}
                        className="bg-white border border-[#CED0D4] hover:border-[#1877F2] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm transition-colors"
                      >
                        <div className="flex items-start gap-3.5">
                          <button
                            type="button"
                            onClick={() => setInternalProfileUid(person.uid)}
                            className="shrink-0 rounded-full"
                          >
                            {getSafeUrl(person.avatarUrl) ? (
                              <img
                                src={getSafeUrl(person.avatarUrl)}
                                alt={person.fullName}
                                className="w-16 h-16 rounded-full object-cover border border-[#CED0D4]"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-full bg-[#1877F2] text-white font-extrabold text-lg flex items-center justify-center">
                                {person.fullName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => setInternalProfileUid(person.uid)}
                              className="font-display font-extrabold text-base sm:text-[17px] text-[#050505] hover:text-[#1877F2] flex items-center gap-1.5 text-left w-full"
                            >
                              <span className="truncate">{person.fullName}</span>
                              {person.isPartnerFeatured && (
                                <BadgeCheck className="w-4 h-4 text-[#1877F2] shrink-0" aria-hidden="true" />
                              )}
                            </button>
                            <div className="text-sm text-[#65676B] line-clamp-2 mt-0.5">
                              {person.officeName || person.headline}
                            </div>
                            <div className="text-xs font-semibold text-[#65676B] mt-1 tabular-nums">
                              {person.followersCount} {t('followers', 'फलोअर')}
                              {person.address ? ` · ${person.address}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          {activeTab === 'people' ? (
                            <button
                              type="button"
                              disabled={person.requestStatus === 'outgoing' || person.requestStatus === 'accepted'}
                              onClick={() => handleSendFriendRequest(person.uid)}
                              className={`min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-colors ${
                                person.requestStatus === 'outgoing' || person.requestStatus === 'accepted'
                                  ? 'bg-[#E7F3FF] text-[#1877F2]'
                                  : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
                              }`}
                            >
                              <UserPlus className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {person.requestStatus === 'accepted'
                                  ? t('Friends', 'साथी')
                                  : person.requestStatus === 'outgoing'
                                  ? t('Sent', 'पठाइयो')
                                  : t('Add friend', 'साथी थप्नुहोस्')}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleFollowPerson(person.uid)}
                              className={`min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-colors ${
                                person.isFollowing
                                  ? 'bg-[#E4E6EB] text-[#050505]'
                                  : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
                              }`}
                            >
                              {person.isFollowing ? (
                                <>
                                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                                  <span>{t('Following', 'फलो')}</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                                  <span>{t('Follow', 'फलो गर्नुहोस्')}</span>
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setMessageTarget({
                                uid: person.uid,
                                fullName: person.fullName,
                                headline: person.officeName || person.headline,
                                avatarUrl: person.avatarUrl,
                                isPartnerFeatured: person.isPartnerFeatured,
                                contextType: 'partner',
                              })
                            }
                            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-sm font-bold text-white transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                            <span>{t('Message', 'सन्देश')}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setInternalProfileUid(person.uid)}
                          className="w-full min-h-[42px] inline-flex items-center justify-center rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-sm font-bold text-[#050505]"
                        >
                          {t('View Profile', 'प्रोफाइल हेर्नुहोस्')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: SUGGESTED LOCAL SHOPS */}
            {activeTab === 'shops' && (
              <div>
                {suggestedShops.length === 0 ? (
                  <div className="bg-white border border-[#CED0D4] rounded-2xl p-8 text-center text-base text-[#65676B]">
                    {t('No local shops registered yet.', 'अहिलेसम्म कुनै स्थानीय पसल दर्ता भएको छैन।')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {suggestedShops.map((shop) => (
                      <div
                        key={shop.id}
                        className="bg-white border border-[#CED0D4] hover:border-[#1877F2] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm"
                      >
                        <div className="flex items-start gap-3.5">
                          {getSafeUrl(shop.logoUrl) ? (
                            <img
                              src={getSafeUrl(shop.logoUrl)}
                              alt={shop.nameEn}
                              className="w-16 h-16 rounded-xl object-cover border border-[#CED0D4] shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-xl bg-[#E7F3FF] border border-[#CED0D4] flex items-center justify-center shrink-0">
                              <Store className="w-7 h-7 text-[#1877F2]" aria-hidden="true" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-base text-[#050505] flex items-center gap-1.5">
                              <span className="truncate">
                                {lang === 'ne' ? shop.nameNe || shop.nameEn : shop.nameEn}
                              </span>
                              {shop.isVerified && (
                                <BadgeCheck className="w-4 h-4 text-[#1877F2] shrink-0" aria-hidden="true" />
                              )}
                            </div>
                            <div className="text-sm text-[#65676B] truncate mt-0.5">{shop.address}</div>
                            <div className="text-xs font-semibold text-[#65676B] mt-1 tabular-nums">
                              {shop.followersCount} {t('followers', 'फलोअर')}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleToggleFollowShop(shop.id)}
                            className={`min-h-[46px] inline-flex items-center justify-center gap-1 rounded-xl text-sm font-bold ${
                              shop.isFollowing
                                ? 'bg-[#E4E6EB] text-[#050505]'
                                : 'bg-[#42B72A] hover:bg-[#36A420] text-white'
                            }`}
                          >
                            <span>{shop.isFollowing ? t('Following', 'फलो गरिएको') : t('Follow Shop', 'पसल फलो')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (onSelectShopSlug) onSelectShopSlug(shop.slug);
                              else navigate(`/business-near-me/${shop.slug}`);
                            }}
                            className="min-h-[46px] inline-flex items-center justify-center rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-sm font-bold text-[#050505]"
                          >
                            {t('View Shop', 'पसल हेर्नुहोस्')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5 (Logged-in Users): BATCH GROUPS */}
            {activeTab === 'batches' && user && (
              <BatchGroupsSection
                compact
                onSelectProfileUid={(uid) => setInternalProfileUid(uid)}
              />
            )}
          </>
        )}

        {/* Logged-in Batch Society Quick Section on Home (hidden when logged out so guest layout stays unchanged) */}
        {user && activeTab !== 'batches' && (
          <div className="pt-2">
            <BatchGroupsSection
              compact
              onSelectProfileUid={(uid) => setInternalProfileUid(uid)}
            />
          </div>
        )}
      </div>

      {/* IN-PAGE PROFILE MODAL */}
      <HomeOnePageModal
        open={Boolean(activeProfileUid)}
        onClose={closeProfileModal}
        title={profileDetail?.fullName || t('Member Profile', 'सदस्य प्रोफाइल')}
        subtitle={profileDetail?.officeName || profileDetail?.headline || ''}
        size="lg"
      >
        {loadingProfile ? (
          <div className="py-12 text-center text-base text-[#65676B]">
            {t('Loading profile details...', 'प्रोफाइल विवरण लोड हुँदैछ...')}
          </div>
        ) : !profileDetail ? (
          <div className="py-10 text-center space-y-2">
            <p className="font-bold text-lg text-[#050505]">{t('Profile unavailable', 'प्रोफाइल भेटिएन')}</p>
            <Link to="/partners" className="text-sm font-bold text-[#1877F2] hover:underline">
              {t('Browse Partners Directory', 'साझेदार निर्देशिका हेर्नुहोस्')} →
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#F0F2F5] border border-[#CED0D4]">
              <div className="flex items-center gap-4">
                {getSafeUrl(profileDetail.avatarUrl) ? (
                  <img
                    src={getSafeUrl(profileDetail.avatarUrl)}
                    alt={profileDetail.fullName}
                    className="w-20 h-20 rounded-full object-cover border-2 border-[#1877F2]"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-[#1877F2] text-white font-extrabold text-xl flex items-center justify-center">
                    {profileDetail.fullName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="font-display font-extrabold text-xl text-[#050505] flex items-center gap-1.5">
                    <span>{profileDetail.fullName}</span>
                    {profileDetail.isPartnerFeatured && (
                      <BadgeCheck className="w-5 h-5 text-[#1877F2]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="text-sm text-[#65676B]">{profileDetail.headline}</div>
                  <div className="text-sm font-semibold text-[#050505] flex flex-wrap gap-x-2 mt-1 tabular-nums">
                    <span>{profileDetail.followersCount} {t('followers', 'फलोअर')}</span>
                    <span>·</span>
                    <span>{profileDetail.postsCount} {t('posts', 'पोस्ट')}</span>
                    {profileDetail.officeAddress && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-[#65676B]">
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          {profileDetail.officeAddress}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleFollowPerson(profileDetail.uid)}
                  className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-bold ${
                    profileDetail.isFollowing
                      ? 'bg-[#E4E6EB] text-[#050505]'
                      : 'bg-[#42B72A] text-white'
                  }`}
                >
                  {profileDetail.isFollowing ? t('Following', 'फलो गरिएको') : t('Follow', 'फलो गर्नुहोस्')}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setMessageTarget({
                      uid: profileDetail.uid,
                      fullName: profileDetail.fullName,
                      headline: profileDetail.officeName || profileDetail.headline,
                      avatarUrl: profileDetail.avatarUrl,
                      isPartnerFeatured: profileDetail.isPartnerFeatured,
                      contextType: 'partner',
                    })
                  }
                  className="min-h-[46px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Message', 'सन्देश')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSendFriendRequest(profileDetail.uid)}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-sm font-bold"
                >
                  {t('Add friend', 'साथी अनुरोध')}
                </button>

                <Link
                  to={`/partners/${encodeURIComponent(profileDetail.uid)}`}
                  onClick={closeProfileModal}
                  className="min-h-[46px] inline-flex items-center px-4 py-2 rounded-xl bg-[#050505] text-white text-sm font-bold"
                >
                  {t('Full Page', 'पूरा पृष्ठ')} →
                </Link>
              </div>
            </div>

            {profileDetail.bio && (
              <p className="text-base text-[#050505] leading-relaxed">{profileDetail.bio}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {profileDetail.officeName && (
                <div className="p-3.5 rounded-xl bg-[#F0F2F5] border border-[#CED0D4] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#1877F2] shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-[#050505]">{profileDetail.officeName}</span>
                </div>
              )}
              {profileDetail.expertise && (
                <div className="p-3.5 rounded-xl bg-[#F0F2F5] border border-[#CED0D4] flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#42B72A] shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-[#050505]">{profileDetail.expertise}</span>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t border-[#E4E6EB]">
              <h4 className="font-display font-extrabold text-base text-[#050505]">
                {t(`Recent Posts by ${profileDetail.fullName}`, `${profileDetail.fullName} का हालका पोस्टहरू`)}
              </h4>
              {profilePosts.length === 0 ? (
                <p className="text-sm text-[#65676B]">
                  {t('No public posts shared by this member yet.', 'यस सदस्यले अहिलेसम्म कुनै सार्वजनिक पोस्ट राख्नुभएको छैन।')}
                </p>
              ) : (
                <div className="space-y-3">
                  {profilePosts.map((p) => (
                    <div key={p.id} className="p-4 rounded-xl border border-[#CED0D4] bg-white space-y-1.5">
                      <div className="text-xs font-extrabold text-[#1877F2]">{p.topic}</div>
                      {p.title && <div className="font-bold text-base text-[#050505]">{p.title}</div>}
                      <p className="text-sm text-[#65676B] line-clamp-3">{p.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </HomeOnePageModal>

      <MessageComposerModal
        open={Boolean(messageTarget)}
        onClose={() => setMessageTarget(null)}
        recipient={messageTarget}
      />
    </section>
  );
}
