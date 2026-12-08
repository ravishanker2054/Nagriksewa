import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, PlayCircle, Search } from 'lucide-react';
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

  const detail = useMemo(
    () => (slug ? news.find((n) => n.slug === slug) : null),
    [slug, news]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return news;
    return news.filter((n) =>
      `${n.titleEn} ${n.titleNe} ${n.summaryEn} ${n.bodyEn} ${n.category}`.toLowerCase().includes(q)
    );
  }, [news, query]);

  if (slug && detail) {
    return (
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <SeoHead
          title={t(detail.titleEn, detail.titleNe)}
          description={t(detail.summaryEn, detail.summaryNe)}
        />
        <div className="text-xs text-slate-500 mb-4">
          <Link to="/news" className="hover:underline">
            {t('News & Notices', 'समाचार तथा सूचना')}
          </Link>{' '}
          / <span>{detail.category}</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
            <span>{detail.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{detail.publishedDate}</span>
            {detail.nepaliDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{detail.nepaliDate}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{formatNepaliStatus(detail.verificationStatus, lang)}</span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] leading-snug">
            {t(detail.titleEn, detail.titleNe)}
          </h1>

          {(getSafeUrl(detail.imageUrl) || getSafeUrl(detail.videoUrl)) && (
            <RichMediaViewer
              imageUrl={detail.imageUrl}
              videoUrl={detail.videoUrl}
              alt={t(detail.titleEn, detail.titleNe)}
            />
          )}

          <p className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
            {t(detail.bodyEn || detail.summaryEn, detail.bodyNe || detail.summaryNe)}
          </p>

          <div className="border-t border-slate-100 pt-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span>
              {t('Source:', 'स्रोत:')} {detail.sourceName}
            </span>
            {getSafeUrl(detail.sourceUrl) && (
              <a
                href={getSafeUrl(detail.sourceUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#2385D1] font-semibold hover:underline"
              >
                <span>{t('Open Source Reference', 'स्रोत लिङ्क खोल्नुहोस्')}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title={t('News & Verified Public Notices', 'समाचार तथा प्रमाणित सार्वजनिक सूचना')}
        description="Read verified citizen notices, video briefings, documentation updates, and digital service announcements across Nepal."
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#102A43]">
            {t('News & Verified Public Notices', 'समाचार तथा प्रमाणित सूचनाहरू')}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            {t(
              'Timely citizen advisories with photos, video briefings, official source links, and Nepali BS calendar dates.',
              'तस्बिर, भिडियो, आधिकारिक स्रोत लिङ्क र नेपाली मिति सहितका प्रमाणित नागरिक सूचनाहरू।'
            )}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search notices...', 'सूचना खोज्नुहोस्...')}
            className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => {
          const safeImg = getSafeUrl(item.imageUrl);
          const hasVideo = Boolean(getSafeUrl(item.videoUrl));
          return (
            <Link
              key={item.id}
              to={`/news/${item.slug}`}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#2385D1] transition-colors flex flex-col justify-between"
            >
              <div>
                {safeImg && (
                  <div className="h-44 bg-slate-100 border-b border-slate-200 relative overflow-hidden">
                    <SafeImage
                      src={safeImg}
                      alt={t(item.titleEn, item.titleNe)}
                      className="w-full h-full object-cover"
                    />
                    {hasVideo && (
                      <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#102A43]/90 text-white text-[11px] font-semibold">
                        <PlayCircle className="w-3.5 h-3.5 text-[#68D391]" aria-hidden="true" />
                        <span>{t('Video', 'भिडियो')}</span>
                      </div>
                    )}
                  </div>
                )}
                <div className="p-5">
                  <div className="text-xs text-slate-500 mb-1.5 flex flex-wrap items-center gap-1.5">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.publishedDate}</span>
                    {item.nepaliDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.nepaliDate}</span>
                      </>
                    )}
                    {!safeImg && hasVideo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#159447] font-semibold">Video</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display font-semibold text-lg text-[#102A43] leading-snug">
                    {t(item.titleEn, item.titleNe)}
                  </h2>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3">
                    {t(item.summaryEn, item.summaryNe)}
                  </p>
                </div>
              </div>
              <div className="px-5 py-3.5 border-t border-slate-100 text-xs flex items-center justify-between">
                <span className="text-slate-500 truncate">{item.sourceName}</span>
                <span className="font-semibold text-[#2385D1] shrink-0">
                  {t('Read Notice →', 'पूरा पढ्नुहोस् →')}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
