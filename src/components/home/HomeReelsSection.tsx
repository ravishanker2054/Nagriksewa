import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Film,
  MessageSquare,
  Pause,
  Play,
  Share2,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { parseJsonResponse } from '../../lib/api';
import { extractYouTubeEmbedUrl, getSafeUrl, isDirectVideoUrl } from '../../lib/media';
import { getStaticCommunityPosts } from '../../lib/staticBootstrap';
import type { HomeFeedPost } from './HomeSocialCommunitySection';
import { HomeOnePageModal } from './HomeOnePageModal';

interface HomeReelsSectionProps {
  onOpenAuthorProfile?: (authorUid: string) => void;
}

export function HomeReelsSection({ onOpenAuthorProfile }: HomeReelsSectionProps) {
  const { user, profile, authFetch } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [reels, setReels] = useState<HomeFeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const loadReels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/community/feed?mediaType=video&limit=12');
      const data = res.ok
        ? await parseJsonResponse<{ posts?: HomeFeedPost[] }>(res)
        : null;
      if (data && Array.isArray(data.posts)) {
        const videoPosts = data.posts.filter((p) => Boolean(getSafeUrl(p.videoUrl)));
        setReels(videoPosts);
      } else {
        setReels(getStaticCommunityPosts().filter((p) => Boolean(getSafeUrl(p.videoUrl))));
      }
    } catch {
      setReels(getStaticCommunityPosts().filter((p) => Boolean(getSafeUrl(p.videoUrl))));
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadReels();
  }, [loadReels]);

  const activeReel = activeIndex !== null ? reels[activeIndex] || null : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIndex((idx) => (idx !== null && idx < reels.length - 1 ? idx + 1 : idx));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIndex((idx) => (idx !== null && idx > 0 ? idx - 1 : idx));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, reels.length]);

  const toggleLike = async (postId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch(`/api/community/posts/${postId}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setReels((prev) =>
        prev.map((r) => (r.id === postId ? { ...r, isLikedByMe: data.liked, likesCount: data.likesCount } : r))
      );
    }
  };

  const submitComment = async (postId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const text = commentText.trim();
    if (!text) return;
    const res = await authFetch(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text, isMentorReply: Boolean(profile?.isMentor) }),
    });
    if (res.ok) {
      const data = await res.json();
      setCommentText('');
      setReels((prev) =>
        prev.map((r) => (r.id === postId ? { ...r, comments: [...r.comments, data.comment] } : r))
      );
    }
  };

  const shareReel = async (reel: HomeFeedPost) => {
    const shareUrl = `${window.location.origin}/#post-${reel.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: reel.title || reel.authorName, url: shareUrl });
        return;
      } catch {
        // ignore cancel
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(reel.id);
      window.setTimeout(() => setCopiedId((c) => (c === reel.id ? null : c)), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <section
      id="reels-section"
      className="bg-[#F0F2F5] border-b border-[#CED0D4] py-10 sm:py-12"
      aria-label={t('Reels and Short Videos', 'रिल्स तथा छोटो सेवा भिडियोहरू')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white border border-[#CED0D4] rounded-2xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
              <Film className="w-5 h-5" aria-hidden="true" />
              <span>{t('Reels & Short Guides', 'रिल्स तथा छोटो भिडियो गाइड')}</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-[#050505] mt-1">
              {t('Watch Quick Step-by-Step Reels (9:16)', 'छिटो बुझिने सेवा रिल्स तथा छोटो भिडियोहरू')}
            </h2>
          </div>

          <a
            href="#community-feed"
            className="min-h-[48px] inline-flex items-center px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm sm:text-base font-extrabold shadow-xs transition-colors"
          >
            + {t('Create a Reel in Feed', 'रिल अपलोड गर्नुहोस्')}
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[9/16] rounded-2xl bg-[#E4E6EB] border border-[#CED0D4]" />
            ))}
          </div>
        ) : reels.length === 0 ? (
          <div className="bg-white border border-[#CED0D4] rounded-2xl p-10 text-center space-y-2 shadow-sm">
            <p className="font-display font-extrabold text-lg text-[#050505]">
              {t('No Reels or short videos uploaded yet.', 'अहिलेसम्म कुनै रिल वा छोटो भिडियो अपलोड भएको छैन।')}
            </p>
            <p className="text-sm sm:text-base text-[#65676B]">
              {t(
                'Use "Create Reel" in the Community Post composer above to share a 9:16 citizen guide video.',
                'माथिको समुदाय पोस्ट खण्डबाट "रिल (९:१६)" छानेर छोटो मार्गदर्शन भिडियो अपलोड गर्न सक्नुहुन्छ।'
              )}
            </p>
          </div>
        ) : (
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-2">
            {reels.slice(0, 8).map((reel, idx) => {
              const safeVid = getSafeUrl(reel.videoUrl);
              const safeThumb = getSafeUrl(reel.imageUrl);
              const directVid = safeVid ? isDirectVideoUrl(safeVid) : false;

              return (
                <button
                  key={reel.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setPaused(false);
                  }}
                  className="snap-start shrink-0 w-[250px] sm:w-auto aspect-[9/16] relative rounded-2xl overflow-hidden bg-[#18191A] border border-[#CED0D4] hover:border-[#1877F2] text-left group shadow-sm focus-visible:outline-2 focus-visible:outline-[#1877F2]"
                >
                  {safeThumb ? (
                    <img
                      src={safeThumb}
                      alt={reel.title || reel.authorName}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : directVid ? (
                    <video
                      src={safeVid}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#1877F2] to-[#0D4A9E] p-5 text-center">
                      <Play className="w-14 h-14 text-white mb-3" aria-hidden="true" />
                      <span className="text-sm font-bold text-white line-clamp-3">
                        {reel.title || reel.content}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

                  <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1877F2] text-white text-xs font-extrabold shadow-sm">
                    <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                    <span>{reel.postType === 'reel' ? 'REEL' : 'VIDEO'}</span>
                  </div>

                  <div className="absolute bottom-0 inset-x-0 p-4 text-white space-y-1.5">
                    <div className="flex items-center gap-1.5 text-sm sm:text-base font-extrabold">
                      <span className="truncate">{reel.authorName}</span>
                      {reel.authorIsPartnerFeatured && (
                        <BadgeCheck className="w-4 h-4 text-[#1877F2] fill-white shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-sm text-white/95 line-clamp-2 leading-snug font-medium">
                      {reel.title || reel.content}
                    </p>
                    <div className="text-xs font-semibold text-white/85 flex items-center gap-3 tabular-nums pt-0.5">
                      <span>{reel.likesCount} Likes</span>
                      <span>·</span>
                      <span>{reel.comments.length} Replies</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Immersive Vertical 9:16 Reel Viewer Modal */}
      <HomeOnePageModal
        open={Boolean(activeReel)}
        onClose={() => setActiveIndex(null)}
        title={activeReel?.title || activeReel?.authorName || t('Reel Viewer', 'रिल प्लेयर')}
        subtitle={activeReel ? `${activeReel.authorName} · ${activeReel.topic}` : ''}
        size="xl"
        dark
      >
        {activeReel && activeIndex !== null && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* 9:16 Video Player Stage */}
            <div className="lg:col-span-7 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => setActiveIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                aria-label={t('Previous reel', 'अघिल्लो रिल')}
                className="w-12 h-12 rounded-full border border-slate-700 bg-slate-900 text-white flex items-center justify-center disabled:opacity-30 shrink-0"
              >
                <ChevronLeft className="w-6 h-6" aria-hidden="true" />
              </button>

              <div className="relative w-full max-w-[400px] aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-slate-700">
                {(() => {
                  const safeVid = getSafeUrl(activeReel.videoUrl);
                  const yt = safeVid ? extractYouTubeEmbedUrl(safeVid) : null;
                  const direct = safeVid ? isDirectVideoUrl(safeVid) : false;

                  if (yt) {
                    return (
                      <iframe
                        src={yt}
                        title={activeReel.title || activeReel.authorName}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    );
                  }
                  if (direct) {
                    return (
                      <>
                        <video
                          key={activeReel.id}
                          src={safeVid}
                          autoPlay={!paused}
                          loop
                          muted={muted}
                          playsInline
                          controls
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-3 right-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPaused((p) => !p)}
                            aria-label={paused ? t('Play', 'चलाउनुहोस्') : t('Pause', 'रोक्नुहोस्')}
                            className="w-11 h-11 rounded-full bg-black/70 text-white flex items-center justify-center"
                          >
                            {paused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setMuted((m) => !m)}
                            aria-label={muted ? t('Unmute', 'आवाज खोल्नुहोस्') : t('Mute', 'म्युट गर्नुहोस्')}
                            className="w-11 h-11 rounded-full bg-black/70 text-white flex items-center justify-center"
                          >
                            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                          </button>
                        </div>
                      </>
                    );
                  }
                  return (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                      <p className="text-base text-slate-200">{activeReel.content}</p>
                      {safeVid && (
                        <a
                          href={safeVid}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-5 py-2.5 rounded-xl bg-[#1877F2] text-white text-sm font-bold"
                        >
                          {t('Open External Video', 'बाह्य भिडियो खोल्नुहोस्')}
                        </a>
                      )}
                    </div>
                  );
                })()}
              </div>

              <button
                type="button"
                disabled={activeIndex >= reels.length - 1}
                onClick={() => setActiveIndex((i) => (i !== null && i < reels.length - 1 ? i + 1 : i))}
                aria-label={t('Next reel', 'अर्को रिल')}
                className="w-12 h-12 rounded-full border border-slate-700 bg-slate-900 text-white flex items-center justify-center disabled:opacity-30 shrink-0"
              >
                <ChevronRight className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>

            {/* Creator Info, Likes & Comments */}
            <div className="lg:col-span-5 bg-[#242526] border border-[#3A3B3C] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const uid = activeReel.authorUid;
                    setActiveIndex(null);
                    if (onOpenAuthorProfile) onOpenAuthorProfile(uid);
                    else navigate(`/partners/${encodeURIComponent(uid)}`);
                  }}
                  className="text-left hover:underline"
                >
                  <div className="font-display font-extrabold text-lg text-white flex items-center gap-1.5">
                    <span>{activeReel.authorName}</span>
                    {activeReel.authorIsPartnerFeatured && (
                      <BadgeCheck className="w-5 h-5 text-[#1877F2]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="text-sm text-[#B0B3B8]">{activeReel.authorHeadline}</div>
                </button>
              </div>

              <p className="text-[15px] text-[#E4E6EB] leading-relaxed whitespace-pre-line">
                {activeReel.content}
              </p>

              <div className="flex items-center gap-2.5 border-y border-[#3A3B3C] py-3">
                <button
                  type="button"
                  onClick={() => toggleLike(activeReel.id)}
                  className={`min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold ${
                    activeReel.isLikedByMe ? 'bg-[#1877F2] text-white' : 'bg-[#3A3B3C] text-[#E4E6EB]'
                  }`}
                >
                  <ThumbsUp className="w-5 h-5" aria-hidden="true" />
                  <span className="tabular-nums">
                    {activeReel.likesCount} {t('Like', 'मन पर्‍यो')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => shareReel(activeReel)}
                  className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3A3B3C] text-[#E4E6EB] text-sm font-bold"
                >
                  <Share2 className="w-5 h-5" aria-hidden="true" />
                  <span>{copiedId === activeReel.id ? t('Copied', 'कपी भयो') : t('Share', 'सेयर')}</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                <div className="text-sm font-bold text-[#B0B3B8] flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t('Comments', 'प्रतिक्रिया')} ({activeReel.comments.length})
                  </span>
                </div>
                {activeReel.comments.map((cm) => (
                  <div key={cm.id} className="p-3 rounded-xl bg-[#3A3B3C] text-sm space-y-1">
                    <div className="font-bold text-white">{cm.authorName}</div>
                    <div className="text-[#E4E6EB]">{cm.content}</div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      submitComment(activeReel.id);
                    }
                  }}
                  placeholder={t('Add a comment...', 'प्रतिक्रिया लेख्नुहोस्...')}
                  className="flex-1 min-h-[48px] bg-[#3A3B3C] border border-[#4E4F50] rounded-full px-4 py-2 text-sm text-white placeholder:text-[#B0B3B8]"
                />
                <button
                  type="button"
                  onClick={() => submitComment(activeReel.id)}
                  className="min-h-[48px] px-5 py-2 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold"
                >
                  {t('Send', 'पठाउनुहोस्')}
                </button>
              </div>
            </div>
          </div>
        )}
      </HomeOnePageModal>
    </section>
  );
}
