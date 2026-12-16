import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ExternalLink, MapPin, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { formatNepaliStatus } from '../i18n/translations';
import { SeoHead } from '../components/SeoHead';

interface OfficeDirectoryPageProps {
  initialView?: 'offices' | 'provinces' | 'districts' | 'municipalities';
}

export function OfficeDirectoryPage({ initialView = 'offices' }: OfficeDirectoryPageProps) {
  const { slug } = useParams();
  const { lang, t } = useLanguage();
  const { provinces, districts, municipalities, offices } = useData();
  const [searchParams] = useSearchParams();

  const [selectedProvinceId, setSelectedProvinceId] = useState(
    searchParams.get('provinceId') || ''
  );
  const [selectedDistrictId, setSelectedDistrictId] = useState(
    searchParams.get('districtId') || ''
  );
  const [selectedMunicipalityId, setSelectedMunicipalityId] = useState('');
  const [selectedWard, setSelectedWard] = useState('');
  const [officeType, setOfficeType] = useState('');
  const [query, setQuery] = useState(searchParams.get('q') || '');

  const availableDistricts = useMemo(() => {
    if (!selectedProvinceId) return districts;
    return districts.filter((d) => d.provinceId === Number(selectedProvinceId));
  }, [districts, selectedProvinceId]);

  const availableMunicipalities = useMemo(() => {
    if (!selectedDistrictId) return municipalities;
    return municipalities.filter((m) => m.districtId === Number(selectedDistrictId));
  }, [municipalities, selectedDistrictId]);

  const selectedMuniObj = municipalities.find((m) => m.id === Number(selectedMunicipalityId));

  const detailOffice = useMemo(
    () => (slug ? offices.find((o) => o.slug === slug) : null),
    [slug, offices]
  );

  const filteredOffices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return offices.filter((o) => {
      if (selectedProvinceId && o.provinceId !== Number(selectedProvinceId)) return false;
      if (selectedDistrictId && o.districtId !== Number(selectedDistrictId)) return false;
      if (selectedMunicipalityId && o.municipalityId !== Number(selectedMunicipalityId)) return false;
      if (officeType && o.officeType !== officeType) return false;
      if (!q) return true;
      return `${o.nameEn} ${o.nameNe} ${o.addressEn} ${o.servicesOfferedEn}`
        .toLowerCase()
        .includes(q);
    });
  }, [offices, selectedProvinceId, selectedDistrictId, selectedMunicipalityId, officeType, query]);

  if (slug && detailOffice) {
    const prov = provinces.find((p) => p.id === detailOffice.provinceId);
    const dist = districts.find((d) => d.id === detailOffice.districtId);

    return (
      <div className="bg-[#EEF2F7] min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <SeoHead
            title={t(detailOffice.nameEn, detailOffice.nameNe)}
            description={t(detailOffice.servicesOfferedEn, detailOffice.servicesOfferedNe)}
          />

          <div className="text-xs text-slate-600 mb-4">
            <Link to="/office-directory" className="font-bold text-[#0B2D6B] hover:text-[#2385D1]">
              {t('Office Directory', 'कार्यालय निर्देशिका')}
            </Link>{' '}
            / <span>{t(detailOffice.nameEn, detailOffice.nameNe)}</span>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-md">
            <div>
              <div className="text-xs font-extrabold text-[#EA580C] mb-1">
                {detailOffice.officeType} · {formatNepaliStatus(detailOffice.verificationStatus, lang)}
                {detailOffice.isSample
                  ? ` · ${t('Sample record awaiting local verification', 'स्थानीय प्रमाणीकरण प्रतीक्षारत नमूना')}`
                  : ''}
              </div>
              <h1 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B]">
                {t(detailOffice.nameEn, detailOffice.nameNe)}
              </h1>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-5 text-sm">
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Official Address', 'ठेगाना')}</dt>
                <dd className="font-semibold text-[#102A43] mt-0.5">
                  {t(detailOffice.addressEn, detailOffice.addressNe)}
                  {dist ? ` · ${t(dist.nameEn, dist.nameNe)}` : ''}
                  {prov ? `, ${t(prov.nameEn, prov.nameNe)}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Opening Hours', 'कार्यालय समय')}</dt>
                <dd className="text-[#102A43] font-medium mt-0.5">
                  {t(detailOffice.openingHoursEn, detailOffice.openingHoursNe)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Contact Number', 'सम्पर्क नम्बर')}</dt>
                <dd className="font-mono-tabular font-bold text-[#102A43] mt-0.5">{detailOffice.phone}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-slate-500">{t('Email', 'इमेल')}</dt>
                <dd className="text-[#102A43] mt-0.5">{detailOffice.email}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold text-slate-500">{t('Available Services', 'उपलब्ध सेवाहरू')}</dt>
                <dd className="text-[#102A43] mt-0.5">
                  {t(detailOffice.servicesOfferedEn, detailOffice.servicesOfferedNe)}
                </dd>
              </div>
            </dl>

            {detailOffice.website && (
              <div className="pt-2">
                <a
                  href={detailOffice.website}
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
        title={t('Nepal Province, District & Office Directory', 'नेपाल प्रदेश, जिल्ला तथा कार्यालय निर्देशिका')}
        description="Explore all 7 provinces, 77 districts, municipalities, rural municipalities, wards, ministries, departments, and local offices across Nepal."
      />

      <section className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-b-4 border-[#FACC15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15] mb-1.5">
            {t('All 7 Provinces · 77 Districts · 753 Local Levels', '७ प्रदेश · ७७ जिल्ला · ७५३ स्थानीय तह')}
          </div>
          <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
            {initialView === 'provinces'
              ? t('7 Provinces of Nepal', 'नेपालका ७ प्रदेशहरू')
              : initialView === 'districts'
              ? t('77 Districts of Nepal', 'नेपालका ७७ जिल्लाहरू')
              : initialView === 'municipalities'
              ? t('Municipalities, Rural Municipalities & Wards', 'नगरपालिका, गाउँपालिका र वडाहरू')
              : t('Nationwide Office & Administrative Directory', 'देशव्यापी कार्यालय तथा प्रशासनिक निर्देशिका')}
          </h1>
          <p className="text-sm sm:text-base text-white/90 mt-2 max-w-3xl">
            {t(
              'Filter step-by-step from Province → District → Municipality → Ward → Office. Sample local records are clearly labelled until verified.',
              'प्रदेश → जिल्ला → नगरपालिका/गाउँपालिका → वडा → कार्यालय अनुसार खोज्नुहोस्। प्रमाणीकरण बाँकी स्थानीय अभिलेखहरू स्पष्ट चिन्हित छन्।'
            )}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Cascading Geographic Explorer */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={selectedProvinceId}
              onChange={(e) => {
                setSelectedProvinceId(e.target.value);
                setSelectedDistrictId('');
                setSelectedMunicipalityId('');
                setSelectedWard('');
              }}
              aria-label="Province"
              className="bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg px-3 py-2.5 text-sm text-[#102A43]"
            >
              <option value="">{t('1. All 7 Provinces', '१. सबै ७ प्रदेश')}</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.nameEn, p.nameNe)}
                </option>
              ))}
            </select>

            <select
              value={selectedDistrictId}
              onChange={(e) => {
                setSelectedDistrictId(e.target.value);
                setSelectedMunicipalityId('');
                setSelectedWard('');
              }}
              aria-label="District"
              className="bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg px-3 py-2.5 text-sm text-[#102A43]"
            >
              <option value="">{t('2. All 77 Districts', '२. सबै ७७ जिल्ला')}</option>
              {availableDistricts.map((d) => (
                <option key={d.id} value={d.id}>
                  {t(d.nameEn, d.nameNe)}
                </option>
              ))}
            </select>

            <select
              value={selectedMunicipalityId}
              onChange={(e) => {
                setSelectedMunicipalityId(e.target.value);
                setSelectedWard('');
              }}
              aria-label="Municipality"
              className="bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg px-3 py-2.5 text-sm text-[#102A43]"
            >
              <option value="">{t('3. Municipality / Rural Muni', '३. स्थानीय तह')}</option>
              {availableMunicipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {t(m.nameEn, m.nameNe)}
                </option>
              ))}
            </select>

            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
              aria-label="Ward"
              className="bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg px-3 py-2.5 text-sm text-[#102A43]"
            >
              <option value="">{t('4. Ward No.', '४. वडा नं.')}</option>
              {selectedMuniObj &&
                Array.from({ length: selectedMuniObj.wardCount }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    {t(`Ward ${w}`, `वडा नं. ${w}`)}
                  </option>
                ))}
            </select>

            <select
              value={officeType}
              onChange={(e) => setOfficeType(e.target.value)}
              aria-label="Office Type"
              className="bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg px-3 py-2.5 text-sm text-[#102A43]"
            >
              <option value="">{t('5. All Office Types', '५. सबै कार्यालय प्रकार')}</option>
              <option value="Department">Department</option>
              <option value="Public Commission">Public Commission</option>
              <option value="Municipality">Municipality</option>
              <option value="Local Office">Local Office</option>
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search office name, address, or offered service...', 'कार्यालयको नाम, ठेगाना वा सेवा खोज्नुहोस्...')}
              className="w-full bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg pl-9 pr-3 py-2.5 text-sm text-[#102A43]"
            />
          </div>
        </div>

        {/* Districts Directory Preview when browsing provinces/districts */}
        {(initialView === 'provinces' || initialView === 'districts') && (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="font-display font-black text-xl text-[#0B2D6B] mb-4">
              {t('Districts', 'जिल्लाहरू')} ({availableDistricts.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {availableDistricts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDistrictId(String(d.id))}
                  className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                    selectedDistrictId === String(d.id)
                      ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                      : 'bg-[#F5F8FC] text-[#102A43] border-slate-200 hover:border-[#2385D1]'
                  }`}
                >
                  <div className="font-bold">{t(d.nameEn, d.nameNe)}</div>
                  <div className="opacity-75 text-[11px]">{t(d.headquartersEn, d.headquartersNe)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Offices Grid */}
        <div>
          <h2 className="font-display font-black text-xl text-[#0B2D6B] mb-4">
            {t('Public Offices & Institutions', 'सार्वजनिक कार्यालय र निकायहरू')} ({filteredOffices.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOffices.map((off) => (
              <Link
                key={off.id}
                to={`/office-directory/${off.slug}`}
                className="bg-white border-2 border-slate-200 hover:border-[#2385D1] rounded-2xl p-5 flex flex-col justify-between group shadow-sm hover:shadow-md transition-all"
              >
                <div>
                  <div className="text-xs font-extrabold text-[#EA580C] mb-1">
                    {off.officeType} · {formatNepaliStatus(off.verificationStatus, lang)}
                  </div>
                  <h3 className="font-display font-black text-lg text-[#0B2D6B] group-hover:text-[#159447] transition-colors">
                    {t(off.nameEn, off.nameNe)}
                  </h3>
                  <div className="text-xs text-slate-600 mt-1.5 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#159447] shrink-0" aria-hidden="true" />
                    <span>{t(off.addressEn, off.addressNe)}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                    {t(off.servicesOfferedEn, off.servicesOfferedNe)}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 text-xs font-extrabold text-[#0B2D6B] group-hover:text-[#EA580C] transition-colors">
                  {t('View Office Details →', 'कार्यालय विवरण हेर्नुहोस् →')}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
