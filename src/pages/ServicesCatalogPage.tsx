import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Youtube } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import { SeoHead } from '../components/SeoHead';

interface ServicesCatalogPageProps {
  presetCategorySlug?: string;
  pageTitleEn?: string;
  pageTitleNe?: string;
  pageSubtitleEn?: string;
  pageSubtitleNe?: string;
}

export function ServicesCatalogPage({
  presetCategorySlug,
  pageTitleEn = 'Complete Citizen Service Directory',
  pageTitleNe = 'सम्पूर्ण नागरिक सेवा निर्देशिका',
  pageSubtitleEn = 'Browse verified service procedures, required documents, official portals, and optional NagrikSewa assistance.',
  pageSubtitleNe = 'प्रमाणित सेवा प्रक्रिया, आवश्यक कागजात, आधिकारिक पोर्टल र ऐच्छिक नागरिक सेवा सहायता हेर्नुहोस्।',
}: ServicesCatalogPageProps) {
  const { t } = useLanguage();
  const { categories, services, siteSettings, loading } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = presetCategorySlug || searchParams.get('category') || 'all';
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [query, setQuery] = useState(searchParams.get('q') || '');

  useEffect(() => {
    if (presetCategorySlug) {
      setSelectedCategory(presetCategorySlug);
    } else {
      setSelectedCategory(searchParams.get('category') || 'all');
    }
    setQuery(searchParams.get('q') || '');
  }, [presetCategorySlug, searchParams]);

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((svc) => {
      const cat = categories.find((c) => c.id === svc.categoryId);
      const matchesCat =
        selectedCategory === 'all' ||
        cat?.slug === selectedCategory ||
        (presetCategorySlug === 'business-tax' &&
          (cat?.slug === 'business-tax' || cat?.slug === 'tax-finance' || cat?.slug === 'company-business'));

      if (!matchesCat) return false;
      if (!q) return true;
      const hay = `${svc.titleEn} ${svc.titleNe} ${svc.summaryEn} ${svc.summaryNe} ${svc.authorityEn} ${svc.authorityNe}`.toLowerCase();
      return hay.includes(q);
    });
  }, [services, categories, selectedCategory, query, presetCategorySlug]);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    if (!presetCategorySlug) {
      const next = new URLSearchParams(searchParams);
      if (slug === 'all') next.delete('category');
      else next.set('category', slug);
      setSearchParams(next);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title={t(pageTitleEn, pageTitleNe)} description={t(pageSubtitleEn, pageSubtitleNe)} />

      <div className="mb-8">
        <div className="text-xs text-slate-500 mb-2">
          <Link to="/" className="hover:underline">
            {t('Home', 'गृहपृष्ठ')}
          </Link>{' '}
          / <span>{t(pageTitleEn, pageTitleNe)}</span>
        </div>
        <h1 className="font-display font-bold text-3xl text-[#102A43]">
          {t(pageTitleEn, pageTitleNe)}
        </h1>
        <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-3xl">
          {t(pageSubtitleEn, pageSubtitleNe)}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-8 space-y-4">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(
              'Filter services by name, authority, or keyword...',
              'सेवाको नाम, निकाय वा शब्दबाट खोज्नुहोस्...'
            )}
            className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-9 pr-4 py-2.5 text-sm text-[#102A43] focus:outline-none focus:border-[#2385D1]"
          />
        </div>

        {!presetCategorySlug && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-[#102A43] text-white'
                  : 'bg-[#F5F8FC] text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              {t('All Categories', 'सबै क्षेत्र')}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCategoryChange(c.slug)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === c.slug
                    ? 'bg-[#102A43] text-white'
                    : 'bg-[#F5F8FC] text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                {t(c.nameEn, c.nameNe)}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display font-semibold text-lg text-[#102A43]">
            {t('No matching services found', 'कुनै मिल्दो सेवा फेला परेन')}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {t(
              'Try clearing filters, searching in Nepali or English, or request custom assistance from our team.',
              'फिल्टर हटाएर पुनः प्रयास गर्नुहोस् वा हाम्रो टोलीसँग प्रत्यक्ष सहायता अनुरोध गर्नुहोस्।'
            )}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                handleCategoryChange('all');
              }}
              className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg"
            >
              {t('Reset Filters', 'फिल्टर रिसेट')}
            </button>
            <Link
              to="/request-service"
              className="px-4 py-2 text-sm font-semibold bg-[#159447] text-white rounded-lg"
            >
              {t('Request Custom Assistance', 'सहायता अनुरोध गर्नुहोस्')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((svc) => {
            const cat = categories.find((c) => c.id === svc.categoryId);
            const videoLink = getSafeUrl(svc.youtubeUrl || siteSettings.defaultYoutubeUrl);
            return (
              <div
                key={svc.id}
                className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#2385D1] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500 mb-1.5">
                    {cat ? t(cat.nameEn, cat.nameNe) : ''} · {t(svc.authorityEn, svc.authorityNe)}
                  </div>
                  <Link to={`/services/${svc.slug}`} className="block group">
                    <h2 className="font-display font-semibold text-lg text-[#102A43] group-hover:text-[#159447] leading-snug">
                      {t(svc.titleEn, svc.titleNe)}
                    </h2>
                  </Link>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {t(svc.summaryEn, svc.summaryNe)}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono-tabular text-slate-600">
                    {svc.assistanceFeeNpr > 0
                      ? `${t('Assistance:', 'सहायता:')} NPR ${svc.assistanceFeeNpr}`
                      : t('Guide Only', 'मार्गदर्शन मात्र')}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {videoLink && (
                      <a
                        href={videoLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold"
                      >
                        <Youtube className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('YouTube', 'भिडियो')}</span>
                      </a>
                    )}
                    <Link
                      to={`/services/${svc.slug}`}
                      className="font-semibold text-[#159447] hover:underline"
                    >
                      {t('Open Guide →', 'विवरण हेर्नुहोस् →')}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
