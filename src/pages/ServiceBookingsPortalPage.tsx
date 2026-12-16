import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Car,
  CheckCircle2,
  Droplets,
  LocateFixed,
  MapPin,
  MessageSquare,
  Paintbrush,
  Phone,
  Plus,
  Search,
  Shield,
  Sparkles,
  Store,
  Truck,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { getSafeUrl } from '../lib/media';

export interface LocalServiceCategoryItem {
  id: number;
  slug: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  icon: string;
  accentColor: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface LocalServiceListingItem {
  id: number;
  slug: string;
  ownerUid: string;
  providerName: string;
  categorySlug: string;
  titleEn: string;
  titleNe: string;
  taglineEn: string;
  taglineNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceNpr: number;
  unitLabel: string;
  availabilityLabel: string;
  provinceId: number | null;
  districtId: number | null;
  municipalityName: string;
  streetAddress: string;
  phone: string;
  whatsapp: string;
  imageUrl: string;
  latitude: string;
  longitude: string;
  isVerified: boolean;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

const FALLBACK_SERVICE_PHOTO = '/src/assets/images/biz_hardware_auto_nepal_1796644321421.jpg';

function getCategoryIcon(iconName: string): React.ComponentType<{ className?: string }> {
  const key = (iconName || '').toLowerCase();
  if (key.includes('camera')) return Camera;
  if (key.includes('car')) return Car;
  if (key.includes('zap') || key.includes('ev') || key.includes('electric')) return Zap;
  if (key.includes('drop') || key.includes('plumb')) return Droplets;
  if (key.includes('wind') || key.includes('ac')) return Wind;
  if (key.includes('paint') || key.includes('carpenter')) return Paintbrush;
  if (key.includes('truck') || key.includes('cargo')) return Truck;
  if (key.includes('shield') || key.includes('cctv')) return Shield;
  if (key.includes('sparkle') || key.includes('salon')) return Sparkles;
  return Wrench;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function ServiceBookingsPortalPage({
  initialCategory,
}: {
  initialCategory?: string;
}) {
  const { t, lang } = useLanguage();
  const { user, authFetch } = useAuth();
  const { provinces, districts } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<LocalServiceCategoryItem[]>([]);
  const [services, setServices] = useState<LocalServiceListingItem[]>([]);
  const [myServicesCount, setMyServicesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || initialCategory || 'all'
  );
  const [provinceFilter, setProvinceFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');

  const [detailService, setDetailService] = useState<LocalServiceListingItem | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/local-services');
      const data = await res.json();
      if (res.ok) {
        setCategories(data.categories || []);
        setServices(data.services || []);
      }
    } catch {
      // keep empty fallback cleanly
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    if (!user) {
      setMyServicesCount(0);
      return;
    }
    authFetch('/api/me/local-services')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.services)) {
          setMyServicesCount(d.services.length);
        }
      })
      .catch(() => {});
  }, [user, authFetch]);

  const districtOptions = useMemo(() => {
    if (!provinceFilter) return districts;
    const pid = Number(provinceFilter);
    return districts.filter((d) => d.provinceId === pid);
  }, [districts, provinceFilter]);

  const getDistrictName = useCallback(
    (districtId: number | null) => {
      if (!districtId) return '';
      const d = districts.find((x) => x.id === districtId);
      return d ? (lang === 'ne' ? d.nameNe : d.nameEn) : '';
    },
    [districts, lang]
  );

  const getCategoryObj = useCallback(
    (slug: string) => categories.find((c) => c.slug === slug) || null,
    [categories]
  );

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(t('GPS is unavailable in this browser.', 'यो ब्राउजरमा GPS उपलब्ध छैन।'));
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus(t('Sorted by nearest distance to your location.', 'तपाईंको स्थान अनुसार नजिकको सेवा देखाइएको छ।'));
        setLocatingGps(false);
      },
      () => {
        setGpsStatus(t('Location access denied. Filter by Province & District instead.', 'GPS अनुमति मिलेन। प्रदेश र जिल्ला छान्नुहोस्।'));
        setLocatingGps(false);
      },
      { timeout: 10000 }
    );
  };

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next, { replace: true });
  };

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = services
      .filter((s) => {
        if (selectedCategory !== 'all' && s.categorySlug !== selectedCategory) return false;
        if (provinceFilter && s.provinceId !== Number(provinceFilter)) return false;
        if (districtFilter && s.districtId !== Number(districtFilter)) return false;
        if (q) {
          const hay =
            `${s.titleEn} ${s.titleNe} ${s.providerName} ${s.taglineEn} ${s.taglineNe} ${s.descriptionEn} ${s.streetAddress} ${s.municipalityName} ${s.categorySlug}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((s) => {
        const lat = Number(s.latitude);
        const lng = Number(s.longitude);
        const distanceKm =
          userCoords && Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0
            ? haversineKm(userCoords.lat, userCoords.lng, lat, lng)
            : null;
        return { service: s, distanceKm };
      });

    if (userCoords) {
      list.sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
        return a.service.sortOrder - b.service.sortOrder;
      });
    }
    return list;
  }, [services, selectedCategory, provinceFilter, districtFilter, query, userCoords]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of services) {
      counts.set(s.categorySlug, (counts.get(s.categorySlug) || 0) + 1);
    }
    return counts;
  }, [services]);

  return (
    <div className="bg-[#F2F7FF] min-h-screen pb-16 text-[#0B224B]">
      <SeoHead
        title={t(
          'Local Services Directory · Cameraman, Scorpio, EV Gadi, Electrician, Plumber · NagrikSewa',
          'स्थानीय सेवा निर्देशिका · क्यामेराम्यान, स्कॉर्पियो, EV गाडी, इलेक्ट्रिसियन र प्लम्बर'
        )}
        description="Register your service or call local Nepal technicians & vehicle providers directly — Cameraman, Scorpio, EV Gadi, Electrician, Plumber, AC Repair, Carpenter, Cargo & more."
      />

      {/* Top Hero Header & Action Pills (Matching Business Near Me) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#BFE4FF] via-[#E5F3FF] to-[#F2F7FF] border-b border-[#D2E6FA]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/45 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#0057E7] mb-1">
                <Wrench className="w-4 h-4" aria-hidden="true" />
                <span>{t('Local Services & Skilled Providers Across Nepal', 'नेपालभरका स्थानीय सेवा र दक्ष प्रदायकहरू')}</span>
              </div>
              <h1 className="font-display font-black text-2xl sm:text-4xl text-[#0B224B] leading-tight">
                {t(
                  'Find Services & Register Your Service',
                  'स्थानीय सेवा खोज्नुहोस् र आफ्नो सेवा दर्ता गर्नुहोस्'
                )}
              </h1>
              <p className="text-sm sm:text-base text-[#364E6E] mt-1 max-w-3xl">
                {t(
                  'Cameraman, Scorpio, EV Gadi, Electrician, Plumber, AC Repair, Carpenter, Cargo & more — call verified service providers directly.',
                  'क्यामेराम्यान, स्कॉर्पियो, EV गाडी, इलेक्ट्रिसियन, प्लम्बर, एसी मर्मत, सिकर्मी तथा ढुवानी सेवा प्रदायकलाई सिधै फोन गर्नुहोस्।'
                )}
              </p>
            </div>
          </div>

          {/* Glossy Action Buttons Matching Register Your Business */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <Link
              to="/service-booking/register"
              className="min-h-[60px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#18C934] via-[#13B32B] to-[#0C9621] hover:brightness-105 text-white font-extrabold text-base sm:text-lg shadow-[0_8px_22px_rgba(21,184,46,0.3)] border-2 border-white/70 transition-all"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
                  <Plus className="w-5 h-5 text-white" aria-hidden="true" />
                </span>
                <span className="truncate">
                  {myServicesCount > 0
                    ? t(`Register / Manage Service (${myServicesCount})`, `सेवा दर्ता / व्यवस्थापन (${myServicesCount})`)
                    : t('Register Your Service', 'तपाईंको सेवा दर्ता गर्नुहोस्')}
                </span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={handleUseGps}
              disabled={locatingGps}
              className="min-h-[60px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#8C2BE2] via-[#7A21D6] to-[#5B18B8] hover:brightness-105 text-white font-extrabold text-base sm:text-lg shadow-[0_8px_22px_rgba(122,33,214,0.3)] border-2 border-white/70 transition-all text-left"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
                  <LocateFixed className="w-5 h-5 text-white" aria-hidden="true" />
                </span>
                <span className="truncate">
                  {locatingGps
                    ? t('Finding GPS...', 'स्थान खोजिँदै...')
                    : t('Sort Near Me (GPS)', 'नजिकैको सेवा (GPS)')}
                </span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>

            <Link
              to="/business-near-me"
              className="min-h-[60px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0057E7] via-[#0A74FF] to-[#1D8FFF] hover:brightness-105 text-white font-extrabold text-base sm:text-lg shadow-[0_8px_22px_rgba(0,102,255,0.3)] border-2 border-white/70 transition-all"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5 text-white" aria-hidden="true" />
                </span>
                <span className="truncate">{t('Business Near Me', 'नजिकैको व्यवसाय')}</span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {gpsStatus && (
            <div className="p-3 rounded-xl bg-white border border-[#1877F2]/30 text-xs sm:text-sm font-bold text-[#1877F2]">
              {gpsStatus}
            </div>
          )}

          {/* Clean White Filter Card */}
          <div className="bg-white border border-[#D4E6FA] rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  'Search cameraman, scorpio, ev gadi, electrician, plumber...',
                  'क्यामेराम्यान, स्कॉर्पियो, EV गाडी, इलेक्ट्रिसियन, प्लम्बर खोज्नुहोस्...'
                )}
                className="w-full min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl pl-11 pr-3.5 py-2 text-sm text-[#0B224B] focus:outline-none focus:border-[#1877F2]"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => handleSelectCategory(e.target.value)}
              aria-label={t('Select service category', 'सेवा वर्ग छान्नुहोस्')}
              className="min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold text-[#0B224B]"
            >
              <option value="all">{t('All Service Categories', 'सबै सेवा वर्ग')}</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {lang === 'ne' ? c.nameNe || c.nameEn : c.nameEn}
                </option>
              ))}
            </select>

            <select
              value={provinceFilter}
              onChange={(e) => {
                setProvinceFilter(e.target.value);
                setDistrictFilter('');
              }}
              aria-label={t('Select province', 'प्रदेश छान्नुहोस्')}
              className="min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold text-[#0B224B]"
            >
              <option value="">{t('All 7 Provinces', 'सबै ७ प्रदेश')}</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.nameEn, p.nameNe)}
                </option>
              ))}
            </select>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              aria-label={t('Select district', 'जिल्ला छान्नुहोस्')}
              className="min-h-[46px] bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold text-[#0B224B]"
            >
              <option value="">{t('All Districts', 'सबै जिल्ला')}</option>
              {districtOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  {t(d.nameEn, d.nameNe)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-10">
        {/* Service Categories Grid (Cameraman, Scorpio, EV Gadi, Electrician, Plumber, etc.) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-black text-xl sm:text-2xl text-[#0B224B]">
                {t('Browse Services by Category', 'वर्ग अनुसार सेवा छान्नुहोस्')}
              </h2>
              <p className="text-xs sm:text-sm text-[#4B607F]">
                {t(
                  'Tap any category to view verified service providers near you.',
                  'आवश्यक सेवा वर्गमा क्लिक गरी दक्ष प्रदायकहरूलाई सिधै फोन गर्नुहोस्।'
                )}
              </p>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => handleSelectCategory('all')}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-[#0B224B] hover:bg-slate-50"
              >
                {t('Show All Categories', 'सबै वर्ग देखाउनुहोस्')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {categories.map((cat) => {
              const Icon = getCategoryIcon(cat.icon);
              const isSelected = selectedCategory === cat.slug;
              const count = categoryCounts.get(cat.slug) || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(isSelected ? 'all' : cat.slug)}
                  className={`group text-left rounded-2xl p-3.5 border-2 transition-all flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-[#1877F2] text-white border-[#1877F2] shadow-lg'
                      : 'bg-white hover:border-[#1877F2] text-[#0B224B] border-[#D4E6FA] shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : `${cat.accentColor}18`,
                        color: isSelected ? '#FFFFFF' : cat.accentColor,
                      }}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span
                      className={`text-xs font-mono-tabular font-black px-2 py-0.5 rounded-lg ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-[#F0F2F5] text-[#4B607F]'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-sm leading-snug line-clamp-2">
                      {lang === 'ne' ? cat.nameNe || cat.nameEn : cat.nameEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* All Registered Local Service Providers Grid with Call Now (instead of Order) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-black text-xl sm:text-2xl text-[#0B224B]">
                {t('Available Local Services & Providers', 'उपलब्ध स्थानीय सेवा र प्रदायकहरू')} (
                {filteredServices.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#4B607F]">
                {t(
                  'Tap Call Now to speak directly with the service provider.',
                  'सेवा प्रदायकसँग सिधै कुरा गर्न "फोन गर्नुहोस्" बटन थिच्नुहोस्।'
                )}
              </p>
            </div>
            <Link
              to="/service-booking/register"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white text-xs sm:text-sm font-black shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t('Register Your Service', 'तपाईंको सेवा दर्ता गर्नुहोस्')}</span>
            </Link>
          </div>

          {loading ? (
            <div className="bg-white border border-[#D4E6FA] rounded-2xl p-10 text-center text-sm font-bold text-[#4B607F]">
              {t('Loading local services...', 'स्थानीय सेवाहरू लोड हुँदैछन्...')}
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-[#CBD5E1] rounded-2xl p-10 text-center space-y-3">
              <div className="font-display font-bold text-lg text-[#0B224B]">
                {t('No services matched your selected filters.', 'छानिएको विवरण अनुसार सेवा भेटिएन।')}
              </div>
              <p className="text-sm text-[#4B607F]">
                {t(
                  'Try clearing filters or be the first to register this service in your district!',
                  'फिल्टर हटाउनुहोस् वा तपाईंको जिल्लामा यो सेवा दर्ता गर्नुहोस्!'
                )}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('all');
                    setProvinceFilter('');
                    setDistrictFilter('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#E4E6EB] text-[#050505] text-sm font-bold"
                >
                  {t('Reset Filters', 'फिल्टर हटाउनुहोस्')}
                </button>
                <Link
                  to="/service-booking/register"
                  className="px-5 py-2 rounded-xl bg-[#1877F2] text-white text-sm font-bold"
                >
                  {t('Register Your Service', 'तपाईंको सेवा दर्ता गर्नुहोस्')}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredServices.map(({ service: svc, distanceKm }) => {
                const cat = getCategoryObj(svc.categorySlug);
                const cleanPhone = (svc.phone || '').replace(/[^\d+]/g, '');
                const photo = getSafeUrl(svc.imageUrl) || getSafeUrl(cat?.imageUrl || '') || FALLBACK_SERVICE_PHOTO;
                const titleText = lang === 'ne' ? svc.titleNe || svc.titleEn : svc.titleEn;
                const taglineText = lang === 'ne' ? svc.taglineNe || svc.taglineEn : svc.taglineEn;
                const distLabel = getDistrictName(svc.districtId);

                return (
                  <article
                    key={svc.id}
                    className="bg-white border border-[#CED0D4] hover:border-[#1877F2] rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm transition-all"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setDetailService(svc)}
                        className="w-full block relative aspect-[16/10] bg-[#F0F2F5] border-b border-[#E4E6EB] overflow-hidden"
                      >
                        <SafeImage
                          src={photo}
                          alt={titleText}
                          fallbackTitle={titleText}
                          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                        />
                        {cat && (
                          <span
                            className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-black text-white shadow"
                            style={{ backgroundColor: cat.accentColor || '#1877F2' }}
                          >
                            {lang === 'ne' ? cat.nameNe || cat.nameEn : cat.nameEn}
                          </span>
                        )}
                        {svc.isVerified && (
                          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#159447] text-white text-[11px] font-black shadow">
                            <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Verified', 'प्रमाणित')}</span>
                          </span>
                        )}
                      </button>

                      <div className="p-4 sm:p-5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular font-black text-lg text-[#159447]">
                            {svc.priceNpr > 0
                              ? `NPR ${svc.priceNpr.toLocaleString()}`
                              : t('Negotiable Rate', 'आपसी सहमति दर')}
                            {svc.unitLabel ? (
                              <span className="text-xs font-bold text-[#4B607F]"> · {svc.unitLabel}</span>
                            ) : null}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#E7F3FF] text-[#1877F2] text-xs font-extrabold">
                            {svc.availabilityLabel || t('Available', 'उपलब्ध')}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setDetailService(svc)}
                          className="text-left block w-full font-display font-extrabold text-base sm:text-lg text-[#0B224B] hover:text-[#1877F2] leading-snug line-clamp-2"
                        >
                          {titleText}
                        </button>

                        {taglineText && (
                          <p className="text-xs sm:text-sm text-[#4B607F] line-clamp-2">{taglineText}</p>
                        )}

                        <div className="pt-1 space-y-1 text-xs text-[#4B607F] font-semibold">
                          <div className="truncate text-[#0B224B]">
                            {svc.providerName || t('Verified Service Provider', 'प्रमाणित सेवा प्रदायक')}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {svc.streetAddress}
                                {distLabel ? `, ${distLabel}` : ''}
                              </span>
                            </span>
                            {distanceKm !== null && (
                              <span className="font-mono-tabular font-extrabold text-[#1877F2] shrink-0">
                                {distanceKm.toFixed(1)} km
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3.5 border-t border-[#E4E6EB] bg-[#F8FAFC] flex items-center gap-2.5">
                      <a
                        href={`tel:${cleanPhone}`}
                        className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-black shadow-sm transition-colors"
                      >
                        <Phone className="w-4 h-4" aria-hidden="true" />
                        <span>{t('Call Now', 'फोन गर्नुहोस्')}</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => setDetailService(svc)}
                        className="min-h-[46px] px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-extrabold transition-colors"
                      >
                        {t('Details', 'विवरण')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Service Detail Modal (Call Now + Message + Location — NO Order Button) */}
      {detailService && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailService(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#D4E6FA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-[#F0F2F5]">
              <SafeImage
                src={
                  getSafeUrl(detailService.imageUrl) ||
                  getSafeUrl(getCategoryObj(detailService.categorySlug)?.imageUrl || '') ||
                  FALLBACK_SERVICE_PHOTO
                }
                alt={detailService.titleEn}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setDetailService(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-lg bg-[#E7F3FF] text-[#1877F2] text-xs font-black">
                  {(() => {
                    const c = getCategoryObj(detailService.categorySlug);
                    return c ? (lang === 'ne' ? c.nameNe || c.nameEn : c.nameEn) : detailService.categorySlug;
                  })()}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#159447]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{detailService.availabilityLabel}</span>
                </span>
              </div>

              <h2 className="font-display font-black text-xl sm:text-2xl text-[#0B224B]">
                {lang === 'ne' ? detailService.titleNe || detailService.titleEn : detailService.titleEn}
              </h2>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F2F7FF] border border-[#D4E6FA]">
                <div>
                  <div className="text-xs font-bold text-[#4B607F]">{t('Service Charge', 'सेवा शुल्क')}</div>
                  <div className="font-mono-tabular font-black text-2xl text-[#159447]">
                    {detailService.priceNpr > 0
                      ? `NPR ${detailService.priceNpr.toLocaleString()}`
                      : t('Call for Rate', 'दरका लागि फोन गर्नुहोस्')}
                    {detailService.unitLabel ? (
                      <span className="text-sm font-bold text-[#4B607F]"> / {detailService.unitLabel}</span>
                    ) : null}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-[#4B607F]">{t('Provider', 'सेवा प्रदायक')}</div>
                  <div className="text-sm font-extrabold text-[#0B224B]">{detailService.providerName}</div>
                </div>
              </div>

              {(detailService.descriptionEn || detailService.descriptionNe) && (
                <p className="text-sm text-[#364E6E] leading-relaxed whitespace-pre-line">
                  {lang === 'ne'
                    ? detailService.descriptionNe || detailService.descriptionEn
                    : detailService.descriptionEn}
                </p>
              )}

              <div className="space-y-1.5 text-sm text-[#0B224B] bg-[#F8FAFC] p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 font-semibold">
                  <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span>
                    {detailService.streetAddress}
                    {detailService.municipalityName ? `, ${detailService.municipalityName}` : ''}
                    {getDistrictName(detailService.districtId)
                      ? `, ${getDistrictName(detailService.districtId)}`
                      : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono-tabular font-bold text-[#159447]">
                  <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{detailService.phone}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`tel:${(detailService.phone || '').replace(/[^\d+]/g, '')}`}
                  className="flex-1 min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-base shadow-md transition-colors"
                >
                  <Phone className="w-5 h-5" aria-hidden="true" />
                  <span>{t(`Call Now · ${detailService.phone}`, `फोन गर्नुहोस् · ${detailService.phone}`)}</span>
                </a>

                {detailService.ownerUid && !detailService.ownerUid.startsWith('seed:') && (
                  <Link
                    to={`/messages?to=${encodeURIComponent(detailService.ownerUid)}&name=${encodeURIComponent(
                      detailService.providerName || detailService.titleEn
                    )}`}
                    className="min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-black text-sm shadow-md transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" aria-hidden="true" />
                    <span>{t('Message', 'सन्देश पठाउनुहोस्')}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
