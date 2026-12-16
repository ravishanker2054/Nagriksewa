import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, PlayCircle, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { getSafeUrl } from '../lib/media';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export function NewsPage() {
  const { slug } = useParams();
  const { lang, t } = useLanguage();
  const { news } = useData();
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'highlight'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Latest notices first (publishedDate DESC, then id DESC)
  const orderedNews = useMemo(() => {
    return [...news].sort((a, b) => {
      const dateCmp = (b.publishedDate || '').localeCompare(a.publishedDate || '');
      if (dateCmp !== 0) return dateCmp;
      return (b.id || 0) - (a.id || 0);
    });
  }, [news]);

  const highlightCount = useMemo(
    () => orderedNews.filter((n) => Boolean(n.isHighlight)).length,
    [orderedNews]
  );

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const item of orderedNews) {
      if (item.category?.trim()) seen.add(item.category.trim());
    }
    return Array.from(seen);
  }, [orderedNews]);

  const detail = useMemo(
    () => (slug ? orderedNews.find((n) => n.slug === slug) : null),
    [slug, orderedNews]
  );

  const filtered = useMemo(() => {
    let base =
      filterMode === 'highlight'
        ? orderedNews.filter((n) => Boolean(n.isHighlight))
        : orderedNews;
    if (selectedCategory !== 'all') {
      base = base.filter((n) => n.category === selectedCategory);
    }
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((n) =>
      `${n.titleEn} ${n.titleNe} ${n.summaryEn} ${n.bodyEn} ${n.category} ${n.sourceName}`
        .toLowerCase()
        .includes(q)
    );
  }, [orderedNews, filterMode, selectedCategory, query]);

  // Article Detail View (Classic Two-Column Editorial Reading Canvas)
  if (slug && detail) {
    const recentOthers = orderedNews.filter((n) => n.id !== detail.id).slice(0, 5);
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <SeoHead
          title={t(detail.titleEn, detail.titleNe)}
          description={t(detail.summaryEn, detail.summaryNe)}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-[#E7E3DA] text-xs text-[#526273]">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/news"
              className="inline-flex items-center gap-1 font-semibold text-[#10243A] hover:text-[#167B62] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('All News & Notices', 'सबै समाचार तथा सूचना')}</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate">{detail.category}</span>
          </div>
          <span className="font-mono-tabular">{detail.publishedDate}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <article className="lg:col-span-8 ns-card p-5 sm:p-7 space-y-4">
            <div className="text-xs text-[#526273] flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#10243A]">{detail.category}</span>
              <span aria-hidden="true">·</span>
              <time className="font-mono-tabular">{detail.publishedDate}</time>
              {detail.nepaliDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{detail.nepaliDate}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="text-[#167B62] font-medium">
                {formatNepaliStatus(detail.verificationStatus, lang)}
              </span>
              {detail.isHighlight && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#E66A42] font-semibold">
                    {t('Highlighted', 'मुख्य सूचना')}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-editorial font-bold text-2xl sm:text-3xl text-[#10243A] leading-snug text-balance">
              {t(detail.titleEn, detail.titleNe)}
            </h1>

            {(getSafeUrl(detail.imageUrl) || getSafeUrl(detail.videoUrl)) && (
              <RichMediaViewer
                imageUrl={detail.imageUrl}
                videoUrl={detail.videoUrl}
                alt={t(detail.titleEn, detail.titleNe)}
              />
            )}

            <p className="text-[15px] sm:text-base text-[#10243A]/90 leading-relaxed whitespace-pre-line max-w-prose">
              {t(detail.bodyEn || detail.summaryEn, detail.bodyNe || detail.summaryNe)}
            </p>

            <div className="border-t border-[#E7E3DA] pt-4 text-xs text-[#526273] flex flex-wrap items-center justify-between gap-3">
              <span>
                {t('Source:', 'स्रोत:')} <strong className="text-[#10243A]">{detail.sourceName}</strong>
              </span>
              {getSafeUrl(detail.sourceUrl) && (
                <a
                  href={getSafeUrl(detail.sourceUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ns-btn ns-btn-ivory text-xs"
                >
                  <span>{t('Open Source Reference', 'स्रोत लिङ्क खोल्नुहोस्')}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </article>

          {/* Compact Related Notices Rail */}
          <aside className="lg:col-span-4 bg-white border border-[#E7E3DA] rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-2.5">
              <h2 className="font-editorial font-bold text-sm text-[#10243A]">
                {t('Recent Notices', 'अन्य ताजा सूचनाहरू')}
              </h2>
              <Link to="/news" className="text-xs font-semibold text-[#A6823B] hover:underline">
                {t('View All', 'सबै')}
              </Link>
            </div>
            <div className="divide-y divide-[#E7E3DA]">
              {recentOthers.map((other) => (
                <Link
                  key={other.id}
                  to={`/news/${other.slug}`}
                  className="block py-2.5 first:pt-0 last:pb-0 group"
                >
                  <div className="text-[11px] text-[#526273] flex items-center gap-1.5">
                    <span>{other.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{other.publishedDate}</span>
                  </div>
                  <div className="font-editorial font-semibold text-sm text-[#10243A] group-hover:text-[#167B62] leading-snug line-clamp-2 mt-0.5">
                    {t(other.titleEn, other.titleNe)}
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const showLeadSplit = !query.trim() && selectedCategory === 'all' && filtered.length > 0;
  const leadNotice = showLeadSplit ? filtered[0] : null;
  const feedNotices = showLeadSplit ? filtered.slice(1) : filtered;
  const highlightSidebarItems = orderedNews.filter((n) => Boolean(n.isHighlight)).slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
      <SeoHead
        title={t('News & Verified Public Notices', 'समाचार तथा प्रमाणित सार्वजनिक सूचना')}
        description="Read verified citizen notices, video briefings, documentation updates, and digital service announcements across Nepal."
      />

      {/* Compact Classic Masthead & Filter Toolbar */}
      <header className="border-b-2 border-[#C9A45C]/50 pb-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <h1 className="font-editorial font-bold text-2xl sm:text-3xl text-[#10243A] tracking-tight">
              {t('News & Verified Public Notices', 'समाचार तथा प्रमाणित सूचनाहरू')}
            </h1>
            <p className="text-xs sm:text-sm text-[#526273] mt-1">
              {t(
                'Latest verified citizen notices, documentation updates, and source-linked briefings arranged chronologically.',
                'पछिल्ला प्रमाणित नागरिक सूचना, कागजात मार्गदर्शन तथा आधिकारिक स्रोत लिङ्कहरू।'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="tablist"
              aria-label={t('Filter notices', 'सूचना छान्नुहोस्')}
              className="inline-flex items-center p-0.5 rounded-lg bg-[#F8F6F0] border border-[#E7E3DA]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'all'}
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-[#10243A] text-white shadow-2xs'
                    : 'text-[#526273] hover:text-[#10243A]'
                }`}
              >
                {t('All', 'सबै')} ({orderedNews.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'highlight'}
                onClick={() => setFilterMode('highlight')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  filterMode === 'highlight'
                    ? 'bg-[#167B62] text-white shadow-2xs'
                    : 'text-[#526273] hover:text-[#10243A]'
                }`}
              >
                {t('Highlight', 'मुख्य सूचना')} ({highlightCount})
              </button>
            </div>

            <div className="relative w-full sm:w-60">
              <Search
                className="w-3.5 h-3.5 text-[#526273] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search notices...', 'सूचना खोज्नुहोस्...')}
                className="w-full bg-white border border-[#E7E3DA] focus:border-[#C9A45C] focus:outline-none rounded-lg pl-8 pr-3 py-1.5 text-xs sm:text-sm text-[#10243A]"
              />
            </div>
          </div>
        </div>

        {/* Clean Category Strip */}
        {categories.length > 1 && (
          <div className="flex items-center gap-4 overflow-x-auto pt-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`pb-1 border-b-2 transition-colors whitespace-nowrap font-semibold ${
                selectedCategory === 'all'
                  ? 'border-[#10243A] text-[#10243A]'
                  : 'border-transparent text-[#526273] hover:text-[#10243A]'
              }`}
            >
              {t('All Topics', 'सबै विषय')}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`pb-1 border-b-2 transition-colors whitespace-nowrap font-semibold ${
                  selectedCategory === cat
                    ? 'border-[#C9A45C] text-[#10243A]'
                    : 'border-transparent text-[#526273] hover:text-[#10243A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </header>

      {filtered.length === 0 ? (
        <div className="ns-card p-8 text-center space-y-2">
          <p className="font-editorial font-semibold text-base text-[#10243A]">
            {t('No matching notices found.', 'मिल्दो सूचना फेला परेन।')}
          </p>
          {(filterMode === 'highlight' || selectedCategory !== 'all' || query) && (
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setSelectedCategory('all');
                setQuery('');
              }}
              className="ns-btn ns-btn-navy text-xs"
            >
              {t('Show All Notices', 'सबै सूचना हेर्नुहोस्')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Tier 1: Compact Broadsheet Lead Notice */}
          {leadNotice && (
            <article className="ns-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div
                className={`${
                  getSafeUrl(leadNotice.imageUrl) ? 'lg:col-span-7' : 'lg:col-span-12'
                } p-5 sm:p-6 flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2">
                  <div className="text-xs text-[#526273] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-bold text-[#A6823B]">
                      {t('Latest Notice', 'नयाँ सूचना')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#10243A]">{leadNotice.category}</span>
                    <span aria-hidden="true">·</span>
                    <time className="font-mono-tabular">{leadNotice.publishedDate}</time>
                    {leadNotice.nepaliDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{leadNotice.nepaliDate}</span>
                      </>
                    )}
                    {leadNotice.isHighlight && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#E66A42] font-semibold">
                          {t('Highlighted', 'मुख्य सूचना')}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="font-editorial font-bold text-xl sm:text-2xl text-[#10243A] leading-snug text-balance">
                    <Link
                      to={`/news/${leadNotice.slug}`}
                      className="hover:text-[#167B62] transition-colors"
                    >
                      {t(leadNotice.titleEn, leadNotice.titleNe)}
                    </Link>
                  </h2>

                  <p className="text-sm text-[#526273] leading-relaxed line-clamp-2 max-w-2xl">
                    {t(leadNotice.summaryEn, leadNotice.summaryNe)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#E7E3DA] text-xs">
                  <span className="text-[#526273] font-medium truncate">
                    {t('Source:', 'स्रोत:')} {leadNotice.sourceName}
                  </span>
                  <Link
                    to={`/news/${leadNotice.slug}`}
                    className="ns-btn ns-btn-navy text-xs whitespace-nowrap"
                  >
                    <span>{t('Read Full Notice', 'पूरा पढ्नुहोस्')}</span>
                    <ArrowRight className="w-3.5 h-3.5 ns-arrow-glide" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {getSafeUrl(leadNotice.imageUrl) && (
                <Link
                  to={`/news/${leadNotice.slug}`}
                  className="lg:col-span-5 relative h-44 sm:h-52 lg:h-auto lg:min-h-[210px] bg-[#F8F6F0] overflow-hidden group block"
                >
                  <SafeImage
                    src={getSafeUrl(leadNotice.imageUrl)}
                    alt={t(leadNotice.titleEn, leadNotice.titleNe)}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  {getSafeUrl(leadNotice.videoUrl) && (
                    <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#10243A]/90 text-white text-[11px] font-semibold">
                      <PlayCircle className="w-3.5 h-3.5 text-[#EAD6A4]" aria-hidden="true" />
                      <span>{t('Video', 'भिडियो')}</span>
                    </div>
                  )}
                </Link>
              )}
            </article>
          )}

          {/* Tier 2 & 3: Compact Horizontal Notice Cards + Classic Highlight Bulletin Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-3">
              {feedNotices.length > 0 ? (
                feedNotices.map((item) => {
                  const safeImg = getSafeUrl(item.imageUrl);
                  const hasVideo = Boolean(getSafeUrl(item.videoUrl));
                  return (
                    <Link
                      key={item.id}
                      to={`/news/${item.slug}`}
                      className="group ns-card ns-card-interactive p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch gap-3.5"
                    >
                      {safeImg && (
                        <div className="w-full sm:w-44 h-36 sm:h-28 rounded-lg bg-[#F8F6F0] overflow-hidden relative shrink-0 border border-[#E7E3DA]">
                          <SafeImage
                            src={safeImg}
                            alt={t(item.titleEn, item.titleNe)}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {hasVideo && (
                            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#10243A]/90 text-white text-[10px] font-semibold">
                              <PlayCircle className="w-3 h-3 text-[#EAD6A4]" aria-hidden="true" />
                              <span>{t('Video', 'भिडियो')}</span>
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-[#526273] flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1">
                            <span className="font-semibold text-[#10243A]">{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <time className="font-mono-tabular">{item.publishedDate}</time>
                            {item.nepaliDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{item.nepaliDate}</span>
                              </>
                            )}
                            {item.isHighlight && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#E66A42] font-semibold">
                                  {t('Highlighted', 'मुख्य')}
                                </span>
                              </>
                            )}
                          </div>

                          <h3 className="font-editorial font-semibold text-base sm:text-[17px] text-[#10243A] group-hover:text-[#167B62] leading-snug line-clamp-2">
                            {t(item.titleEn, item.titleNe)}
                          </h3>

                          <p className="text-xs sm:text-[13px] text-[#526273] mt-1 line-clamp-2">
                            {t(item.summaryEn, item.summaryNe)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E7E3DA]">
                          <span className="text-[#526273] truncate">{item.sourceName}</span>
                          <span className="font-semibold text-[#10243A] group-hover:text-[#A6823B] shrink-0">
                            {t('Read Notice →', 'पूरा पढ्नुहोस् →')}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="ns-card p-5 text-xs text-[#526273]">
                  {t(
                    'All matching notices are featured in the lead panel above.',
                    'सबै सूचना माथिको मुख्य खण्डमा देखाइएको छ।'
                  )}
                </div>
              )}
            </div>

            {/* Classic Compact Highlights Rail */}
            <aside className="lg:col-span-4 ns-card p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-2">
                <h2 className="font-editorial font-bold text-sm text-[#10243A]">
                  {t('Highlighted Bulletin', 'मुख्य सूचना सूची')}
                </h2>
                <button
                  type="button"
                  onClick={() => setFilterMode(filterMode === 'highlight' ? 'all' : 'highlight')}
                  className="text-xs font-semibold text-[#167B62] hover:underline"
                >
                  {filterMode === 'highlight' ? t('Show All', 'सबै') : t('Filter Highlight', 'मुख्य मात्र')}
                </button>
              </div>

              {highlightSidebarItems.length === 0 ? (
                <p className="text-xs text-[#526273]">
                  {t('No highlighted notices yet.', 'कुनै मुख्य सूचना तोकिएको छैन।')}
                </p>
              ) : (
                <div className="divide-y divide-[#E7E3DA]">
                  {highlightSidebarItems.map((hItem, idx) => (
                    <Link
                      key={hItem.id}
                      to={`/news/${hItem.slug}`}
                      className="block py-2.5 first:pt-0 last:pb-0 group"
                    >
                      <div className="text-[11px] text-[#526273] flex items-center gap-1.5">
                        <span className="font-mono-tabular font-semibold text-[#E66A42]">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{hItem.category}</span>
                        <span aria-hidden="true">·</span>
                        <time className="font-mono-tabular">{hItem.publishedDate}</time>
                      </div>
                      <div className="font-editorial font-semibold text-sm text-[#10243A] group-hover:text-[#167B62] leading-snug line-clamp-2 mt-0.5">
                        {t(hItem.titleEn, hItem.titleNe)}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
