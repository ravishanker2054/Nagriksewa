import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { SeoHead } from '../components/SeoHead';

const SECTORS = [
  'Commercial Bank',
  'Development Bank',
  'Finance Company',
  'Microfinance',
  'Insurance',
  'Hospital',
  'Clinic / Lab',
  'University',
  'School / College',
  'NGO / INGO',
  'Cooperative',
  'Training Centre',
  'Utility Provider',
];

export function PrivateServicesPage() {
  const { slug } = useParams();
  const { lang, t } = useLanguage();
  const { institutions, provinces, districts } = useData();

  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('');
  const [provinceId, setProvinceId] = useState('');

  const detail = useMemo(
    () => (slug ? institutions.find((i) => i.slug === slug) : null),
    [slug, institutions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (sector && inst.sector !== sector) return false;
      if (provinceId && inst.provinceId !== Number(provinceId)) return false;
      if (!q) return true;
      return `${inst.nameEn} ${inst.nameNe} ${inst.sector} ${inst.availableServicesEn}`.toLowerCase().includes(q);
    });
  }, [institutions, query, sector, provinceId]);

  if (slug && detail) {
    const prov = provinces.find((p) => p.id === detail.provinceId);
    const dist = districts.find((d) => d.id === detail.districtId);

    return (
      <div className="bg-[#EEF2F7] min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <SeoHead title={t(detail.nameEn, detail.nameNe)} description={t(detail.descriptionEn, detail.descriptionNe)} />

          <div className="text-xs text-slate-600 mb-4">
            <Link to="/private-services" className="font-bold text-[#0B2D6B] hover:text-[#2385D1]">
              {t('Non-Government Directory', 'गैर-सरकारी निर्देशिका')}
            </Link>{' '}
            / <span>{t(detail.nameEn, detail.nameNe)}</span>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-md">
            <div>
              <div className="text-xs font-extrabold text-[#EA580C] mb-1">
                {detail.sector} · {formatNepaliStatus(detail.verificationStatus, lang)}
              </div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B]">
                {t(detail.nameEn, detail.nameNe)}
              </h1>
              <p className="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">
                {t(detail.descriptionEn, detail.descriptionNe)}
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-5 text-sm">
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Location & Address', 'स्थान र ठेगाना')}</dt>
                <dd className="font-semibold text-[#102A43] mt-0.5">
                  {t(detail.addressEn, detail.addressNe)}
                  {dist ? ` · ${t(dist.nameEn, dist.nameNe)}` : ''}
                  {prov ? `, ${t(prov.nameEn, prov.nameNe)}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Opening Hours', 'खुल्ने समय')}</dt>
                <dd className="text-[#102A43] font-medium mt-0.5">{detail.openingHours}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Official Contact', 'आधिकारिक सम्पर्क')}</dt>
                <dd className="font-mono-tabular font-bold text-[#102A43] mt-0.5">{detail.contactPhone}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Available Services', 'उपलब्ध सेवाहरू')}</dt>
                <dd className="text-[#102A43] mt-0.5">
                  {t(detail.availableServicesEn, detail.availableServicesNe)}
                </dd>
              </div>
            </dl>

            {detail.website && (
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={detail.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-sm font-extrabold shadow-sm transition-colors"
                >
                  <span>{t('Visit Official Website', 'आधिकारिक वेबसाइट खोल्नुहोस्')}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#EEF2F7] min-h-screen">
      <SeoHead
        title={t('Non-Government & Private Service Directory', 'गैर-सरकारी तथा निजी सेवा निर्देशिका')}
        description="Search verified banks, hospitals, universities, NGOs, cooperatives, and utility service providers across Nepal."
      />

      <section className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-b-4 border-[#FACC15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15] mb-1.5">
            {t('Banks · Hospitals · Universities · Utilities', 'बैंक · अस्पताल · विश्वविद्यालय · सेवा प्रदायक')}
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
            {t('Non-Government & Institutional Directory', 'गैर-सरकारी तथा संस्थागत निर्देशिका')}
          </h1>
          <p className="text-sm sm:text-base text-white/90 mt-2 max-w-3xl">
            {t(
              'Explore commercial banks, hospitals, universities, NGOs, cooperatives, and utility providers across Nepal.',
              'नेपालका बैंक, अस्पताल, विश्वविद्यालय, गैर-सरकारी संस्था, सहकारी र उपयोगिता सेवा प्रदायकहरू खोज्नुहोस्।'
            )}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 mb-8 grid grid-cols-1 md:grid-cols-12 gap-3 shadow-sm">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search institution or service...', 'संस्था वा सेवा खोज्नुहोस्...')}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg pl-9 pr-3 py-2.5 text-sm text-[#102A43]"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg px-3 py-2.5 text-sm text-[#102A43]"
            >
              <option value="">{t('All Sectors', 'सबै क्षेत्रहरू')}</option>
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={provinceId}
              onChange={(e) => setProvinceId(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg px-3 py-2.5 text-sm text-[#102A43]"
            >
              <option value="">{t('All Provinces', 'सबै प्रदेश')}</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.nameEn, p.nameNe)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((inst) => (
            <Link
              key={inst.id}
              to={`/private-services/${inst.slug}`}
              className="bg-white border-2 border-slate-200 hover:border-[#2385D1] rounded-2xl p-5 flex flex-col justify-between group shadow-sm hover:shadow-md transition-all"
            >
              <div>
                <div className="text-xs font-extrabold text-[#EA580C] mb-1.5">
                  {inst.sector} · {formatNepaliStatus(inst.verificationStatus, lang)}
                </div>
                <h2 className="font-display font-black text-lg text-[#0B2D6B] group-hover:text-[#159447] transition-colors">
                  {t(inst.nameEn, inst.nameNe)}
                </h2>
                <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                  {t(inst.descriptionEn, inst.descriptionNe)}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 text-xs flex items-center justify-between gap-2">
                <span className="text-slate-600 truncate">{t(inst.addressEn, inst.addressNe)}</span>
                <span className="font-extrabold text-[#0B2D6B] group-hover:text-[#EA580C] shrink-0">
                  {t('View Profile →', 'प्रोफाइल हेर्नुहोस् →')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
