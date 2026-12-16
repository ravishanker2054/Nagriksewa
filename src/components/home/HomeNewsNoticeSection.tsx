import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ExternalLink,
  FileText,
  Megaphone,
  Search,
  Share2,
} from 'lucide-react';
import type { NewsItem } from '../../context/DataContext';
import { useLanguage } from '../../context/LanguageContext';
import { getSafeUrl } from '../../lib/media';
import { SafeImage } from '../SafeImage';
import { RichMediaViewer } from '../RichMediaViewer';
import { HomeOnePageModal } from './HomeOnePageModal';

export type NoticeTabKey =
  | 'all'
  | 'government'
  | 'education'
  | 'exam'
  | 'transport'
  | 'local'
  | 'nagriksewa';

interface HomeNewsNoticeSectionProps {
  news: NewsItem[];
  isAdmin?: boolean;
  onShareNoticeToFeed?: (notice: NewsItem) => void;
  externalSelectedNotice?: NewsItem | null;
  onClearExternalNotice?: () => void;
}

const NOTICE_TABS: { key: NoticeTabKey; labelNe: string; labelEn: string }[] = [
  { key: 'all', labelNe: 'सबै', labelEn: 'All' },
  { key: 'government', labelNe: 'सरकारी सूचना', labelEn: 'Government Notice' },
  { key: 'education', labelNe: 'शिक्षा', labelEn: 'Education' },
  { key: 'exam', labelNe: 'परीक्षा तथा नतिजा', labelEn: 'Exam & Result' },
  { key: 'transport', labelNe: 'यातायात', labelEn: 'Transport' },
  { key: 'local', labelNe: 'स्थानीय सूचना', labelEn: 'Local Notice' },
  { key: 'nagriksewa', labelNe: 'NagrikSewa Updates', labelEn: 'NagrikSewa Updates' },
];

const SAVED_NOTICES_KEY = 'ns_saved_notices_v1';

function readSavedNoticeIds(): number[] {
  try {
    const raw = localStorage.getItem(SAVED_NOTICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function matchNoticeTab(item: NewsItem, tab: NoticeTabKey): boolean {
  if (tab === 'all') return true;
  const hay = `${item.category} ${item.titleEn} ${item.titleNe} ${item.sourceName} ${item.summaryEn} ${item.summaryNe}`.toLowerCase();
  if (tab === 'government') {
    return /gov|official|ministry|passport|nid|citizenship|tax|ird|donidcr|सरकारी|मन्त्रालय|राहदानी|नागरिकता/.test(hay);
  }
  if (tab === 'education') {
    return /education|tu|neb|noc|scholarship|school|university|college|शिक्षा|त्रिवि|छात्रवृत्ति|कलेज/.test(hay);
  }
  if (tab === 'exam') {
    return /exam|result|routine|see|class 12|admit|परीक्षा|नतिजा|तालिका/.test(hay);
  }
  if (tab === 'transport') {
    return /transport|dotm|licen|bluebook|vehicle|traffic|यातायात|लाइसेन्स|सवारी|ब्लुबुक/.test(hay);
  }
  if (tab === 'local') {
    return /local|municipality|ward|palika|district|स्थानीय|पालिका|वडा|जिल्ला/.test(hay);
  }
  if (tab === 'nagriksewa') {
    return /nagriksewa|platform|update|feature|app|नागरिक सेवा|नागरिकसेवा/.test(hay);
  }
  return true;
}

export function HomeNewsNoticeSection({
  news,
  isAdmin = false,
  onShareNoticeToFeed,
  externalSelectedNotice,
  onClearExternalNotice,
}: HomeNewsNoticeSectionProps) {
  const { t, lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<NoticeTabKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<number[]>(() => readSavedNoticeIds());
  const [internalNotice, setInternalNotice] = useState<NewsItem | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(6);

  const activeNotice = externalSelectedNotice || internalNotice;

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return news.filter((item) => {
      if (showSavedOnly && !savedIds.includes(item.id)) return false;
      if (!matchNoticeTab(item, activeTab)) return false;
      if (q) {
        const hay = `${item.titleEn} ${item.titleNe} ${item.summaryEn} ${item.summaryNe} ${item.sourceName} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [news, activeTab, searchQuery, showSavedOnly, savedIds]);

  const toggleSaveNotice = (id: number) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_NOTICES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleShareNotice = async (item: NewsItem) => {
    const shareUrl = `${window.location.origin}/news/${item.slug}`;
    const title = lang === 'ne' ? item.titleNe || item.titleEn : item.titleEn || item.titleNe;
    if (navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch {
        // user dismissed or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const closeModal = () => {
    setInternalNotice(null);
    if (externalSelectedNotice && onClearExternalNotice) {
      onClearExternalNotice();
    }
  };

  const displayedNotices = filteredNotices.slice(0, visibleCount);

  return (
    <section
      id="news-notice-centre"
      className="bg-white border-b border-[#E7E3DA] py-8 sm:py-10"
      aria-label={t('News & Notice Centre', 'ताजा समाचार तथा सूचना केन्द्र')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              <span>{t('Notice & Information Centre', 'सूचना तथा समाचार केन्द्र')}</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#102A43]">
              {t('Official Notices, Results & Citizen Updates', 'आधिकारिक सूचना, नतिजा तथा नागरिक समाचार')}
            </h2>
            <p className="text-sm text-[#64748B] max-w-2xl">
              {t(
                'Verified public notices, exam updates, transport announcements, and local alerts across Nepal. Click any notice to read full details.',
                'नेपालभरका प्रमाणित सरकारी सूचना, परीक्षा तथा नतिजा, यातायात र स्थानीय जानकारीहरू। पूरा विवरण हेर्न कुनै पनि सूचनामा थिच्नुहोस्।'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial min-w-[210px]">
              <Search
                className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(6);
                }}
                placeholder={t('Search notices...', 'सूचना खोज्नुहोस्...')}
                aria-label={t('Search notices', 'सूचना खोज्नुहोस्')}
                className="w-full min-h-[44px] bg-[#F5F7FA] border border-[#E7E3DA] rounded-xl pl-9 pr-3 py-2 text-sm text-[#172B3A] placeholder:text-[#64748B] focus:outline-none focus:border-[#1769AA] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSavedOnly((v) => !v)}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors ${
                showSavedOnly
                  ? 'bg-[#102A43] text-white border-[#102A43]'
                  : 'bg-[#F5F7FA] text-[#172B3A] border-[#E7E3DA] hover:border-[#1769AA]'
              }`}
            >
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              <span>{t(`Saved (${savedIds.length})`, `सेभ (${savedIds.length})`)}</span>
            </button>

            <Link
              to="/news"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F8F6F0] border border-[#E7E3DA] hover:border-[#D6A84B] text-xs sm:text-sm font-bold text-[#102A43]"
            >
              <span>{t('Full Archive', 'सबै संग्रह')}</span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin/news"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-bold hover:bg-[#0B5D56]"
              >
                <span>+ {t('Manage Notices', 'सूचना थप्नुहोस्')}</span>
              </Link>
            )}
          </div>
        </div>

        {/* 8 Required Category Filter Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="tablist"
          aria-label={t('Notice categories', 'सूचना वर्गहरू')}
        >
          {NOTICE_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.key);
                  setVisibleCount(6);
                }}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-[#102A43] text-white border-[#102A43]'
                    : 'bg-[#F5F7FA] text-[#172B3A] border-[#E7E3DA] hover:bg-white hover:border-[#1769AA]'
                }`}
              >
                {lang === 'ne' ? tab.labelNe : tab.labelEn}
              </button>
            );
          })}
        </div>

        {/* Notices Grid */}
        {displayedNotices.length === 0 ? (
          <div className="bg-[#F5F7FA] border border-[#E7E3DA] rounded-2xl p-8 text-center space-y-2">
            <p className="font-display font-bold text-base text-[#102A43]">
              {showSavedOnly
                ? t('No saved notices yet.', 'तपाईंले अहिलेसम्म कुनै सूचना सेभ गर्नुभएको छैन।')
                : t('No verified notices found in this category.', 'यस वर्गमा हाल कुनै प्रमाणित सूचना उपलब्ध छैन।')}
            </p>
            <p className="text-xs sm:text-sm text-[#64748B]">
              {t(
                'Try switching tabs or clearing the search filter.',
                'कृपया अन्य वर्ग छान्नुहोस् वा खोज शब्द हटाएर पुनः हेर्नुहोस्।'
              )}
            </p>
            {(activeTab !== 'all' || searchQuery || showSavedOnly) && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setSearchQuery('');
                  setShowSavedOnly(false);
                }}
                className="min-h-[44px] mt-2 inline-flex items-center px-4 py-2 rounded-xl bg-[#102A43] text-white text-xs font-bold"
              >
                {t('Reset Notice Filters', 'सबै सूचना देखाउनुहोस्')}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {displayedNotices.map((item) => {
                const isSaved = savedIds.includes(item.id);
                const safeImg = getSafeUrl(item.imageUrl);
                const safeSource = getSafeUrl(item.sourceUrl);
                const title = lang === 'ne' ? item.titleNe || item.titleEn : item.titleEn || item.titleNe;
                const summary = lang === 'ne' ? item.summaryNe || item.summaryEn : item.summaryEn || item.summaryNe;
                const isPdf = Boolean(safeSource && /\.pdf($|\?)/i.test(safeSource));

                return (
                  <article
                    key={item.id}
                    className="bg-white border border-[#E7E3DA] hover:border-[#D6A84B] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
                  >
                    <div>
                      {safeImg && (
                        <button
                          type="button"
                          onClick={() => setInternalNotice(item)}
                          className="w-full block aspect-[16/9] bg-[#F5F7FA] overflow-hidden border-b border-[#E7E3DA] focus-visible:outline-2 focus-visible:outline-[#1769AA]"
                        >
                          <SafeImage
                            src={safeImg}
                            alt={title}
                            fallbackTitle={item.sourceName}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )}

                      <div className="p-4 sm:p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#64748B]">
                          <span className="text-[#1769AA] font-bold">{item.category}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{item.nepaliDate || item.publishedDate}</span>
                          </span>
                          {item.verificationStatus === 'verified' && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 text-[#0F766E]">
                                <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('Verified', 'प्रमाणित')}</span>
                              </span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setInternalNotice(item)}
                          className="text-left block w-full group"
                        >
                          <h3 className="font-display font-bold text-base sm:text-lg text-[#102A43] group-hover:text-[#1769AA] line-clamp-2 leading-snug">
                            {title}
                          </h3>
                        </button>

                        <p className="text-xs sm:text-sm text-[#526273] line-clamp-2 leading-relaxed">
                          {summary}
                        </p>

                        <div className="text-xs text-[#64748B] pt-0.5 truncate">
                          {t('Source:', 'स्रोत:')} <span className="font-semibold text-[#172B3A]">{item.sourceName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 sm:px-5 py-3 border-t border-[#E7E3DA] bg-[#F5F7FA]/60 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setInternalNotice(item)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#102A43] hover:bg-[#173B5E] text-white text-xs font-bold transition-colors"
                      >
                        <span>{t('Read More', 'थप पढ्नुहोस्')}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleSaveNotice(item.id)}
                          aria-label={isSaved ? t('Remove bookmark', 'सेभ हटाउनुहोस्') : t('Save notice', 'सूचना सेभ गर्नुहोस्')}
                          title={isSaved ? t('Saved', 'सेभ गरिएको') : t('Save', 'सेभ')}
                          className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border transition-colors ${
                            isSaved
                              ? 'bg-[#0F766E] border-[#0F766E] text-white'
                              : 'bg-white border-[#E7E3DA] text-[#172B3A] hover:border-[#1769AA]'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Bookmark className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareNotice(item)}
                          aria-label={t('Share notice', 'सूचना सेयर गर्नुहोस्')}
                          title={copiedId === item.id ? t('Link copied', 'लिङ्क कपी भयो') : t('Share', 'सेयर')}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#E7E3DA] bg-white text-[#172B3A] hover:border-[#1769AA] transition-colors"
                        >
                          <Share2 className="w-4 h-4" aria-hidden="true" />
                        </button>

                        {safeSource && (
                          <a
                            href={safeSource}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t('Open official link', 'आधिकारिक लिङ्क खोल्नुहोस्')}
                            title={isPdf ? t('Open PDF Notice', 'PDF सूचना खोल्नुहोस्') : t('Official Link', 'आधिकारिक लिङ्क')}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#E7E3DA] bg-white text-[#1769AA] hover:border-[#1769AA] transition-colors"
                          >
                            {isPdf ? (
                              <FileText className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <ExternalLink className="w-4 h-4" aria-hidden="true" />
                            )}
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredNotices.length > visibleCount && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + 6)}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E7E3DA] hover:border-[#1769AA] text-sm font-bold text-[#102A43]"
                >
                  {t(
                    `Show More Notices (${filteredNotices.length - visibleCount} remaining)`,
                    `थप सूचना हेर्नुहोस् (बाँकी ${filteredNotices.length - visibleCount})`
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Large Readable Notice Modal */}
      <HomeOnePageModal
        open={Boolean(activeNotice)}
        onClose={closeModal}
        title={
          activeNotice
            ? lang === 'ne'
              ? activeNotice.titleNe || activeNotice.titleEn
              : activeNotice.titleEn || activeNotice.titleNe
            : ''
        }
        subtitle={
          activeNotice
            ? `${activeNotice.sourceName} · ${activeNotice.nepaliDate || activeNotice.publishedDate}`
            : ''
        }
        size="lg"
      >
        {activeNotice && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E7E3DA] text-xs font-semibold text-[#64748B]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#F5F7FA] border border-[#E7E3DA] text-[#102A43]">
                  {activeNotice.category}
                </span>
                {activeNotice.verificationStatus === 'verified' && (
                  <span className="inline-flex items-center gap-1 text-[#0F766E] font-bold">
                    <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                    <span>{t('Verified Notice', 'प्रमाणित सूचना')}</span>
                  </span>
                )}
                <span className="tabular-nums">
                  {activeNotice.publishedDate}
                  {activeNotice.nepaliDate ? ` (${activeNotice.nepaliDate})` : ''}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleSaveNotice(activeNotice.id)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E7E3DA] bg-[#F5F7FA] text-xs font-bold text-[#102A43]"
                >
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {savedIds.includes(activeNotice.id)
                      ? t('Saved', 'सेभ गरिएको')
                      : t('Save Notice', 'सूचना सेभ गर्नुहोस्')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareNotice(activeNotice)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E7E3DA] bg-[#F5F7FA] text-xs font-bold text-[#102A43]"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {copiedId === activeNotice.id
                      ? t('Copied!', 'कपी भयो!')
                      : t('Share', 'सेयर गर्नुहोस्')}
                  </span>
                </button>
              </div>
            </div>

            <RichMediaViewer
              imageUrl={activeNotice.imageUrl}
              videoUrl={activeNotice.videoUrl}
              alt={activeNotice.titleEn || activeNotice.titleNe}
            />

            <div className="space-y-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F7FA] border border-[#E7E3DA] space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  {t('Nepali Summary & Details', 'नेपाली विवरण')}
                </div>
                <p className="text-base text-[#172B3A] leading-relaxed whitespace-pre-line">
                  {activeNotice.bodyNe || activeNotice.summaryNe || activeNotice.bodyEn}
                </p>
              </div>

              {(activeNotice.bodyEn || activeNotice.summaryEn) && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E7E3DA] space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1769AA]">
                    {t('English Notice Details', 'अंग्रेजी विवरण')}
                  </div>
                  <p className="text-sm sm:text-base text-[#526273] leading-relaxed whitespace-pre-line">
                    {activeNotice.bodyEn || activeNotice.summaryEn}
                  </p>
                </div>
              )}
            </div>

            {getSafeUrl(activeNotice.sourceUrl) && /\.pdf($|\?)/i.test(getSafeUrl(activeNotice.sourceUrl)) && (
              <div className="rounded-2xl border border-[#E7E3DA] overflow-hidden bg-[#F5F7FA]">
                <div className="px-4 py-2.5 border-b border-[#E7E3DA] flex items-center justify-between text-xs font-bold text-[#102A43]">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    <span>{t('Attached PDF Notice Preview', 'संलग्न PDF सूचना')}</span>
                  </span>
                  <a
                    href={getSafeUrl(activeNotice.sourceUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1769AA] hover:underline"
                  >
                    {t('Open Full PDF', 'पूर्ण PDF खोल्नुहोस्')} →
                  </a>
                </div>
                <iframe
                  src={getSafeUrl(activeNotice.sourceUrl)}
                  title={activeNotice.titleEn}
                  className="w-full h-72 bg-white"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7E3DA]">
              {getSafeUrl(activeNotice.sourceUrl) ? (
                <a
                  href={getSafeUrl(activeNotice.sourceUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1769AA] hover:bg-[#102A43] text-white text-sm font-bold"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Visit Official Source', 'आधिकारिक स्रोतमा जानुहोस्')}</span>
                </a>
              ) : (
                <span className="text-xs text-[#64748B]">
                  {t('Published on NagrikSewa Notice Centre', 'नागरिक सेवा सूचना केन्द्रमा प्रकाशित')}
                </span>
              )}

              {onShareNoticeToFeed && (
                <button
                  type="button"
                  onClick={() => {
                    const chosen = activeNotice;
                    closeModal();
                    onShareNoticeToFeed(chosen);
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5D56] text-white text-sm font-bold"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Share to Community Feed', 'समुदाय फिडमा सेयर गर्नुहोस्')}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </HomeOnePageModal>
    </section>
  );
}
