import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  CalendarCheck,
  Clock,
  ExternalLink,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Package,
  Phone,
  Search,
  Send,
  ShoppingBag,
  Store,
  Wrench,
} from 'lucide-react';
import {
  useData,
  type BusinessOfferingItem,
  type LocalBusinessItem,
} from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getSafeUrl } from '../../lib/media';
import { SafeImage } from '../SafeImage';
import { HomeOnePageModal } from './HomeOnePageModal';

const SAVED_PRODUCTS_KEY = 'ns_saved_products_v1';

function readSavedOfferingIds(): number[] {
  try {
    const raw = localStorage.getItem(SAVED_PRODUCTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

function calcHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface HomeNearMeSectionProps {
  externalShopSlug?: string | null;
  onClearExternalShop?: () => void;
}

export function HomeNearMeSection({
  externalShopSlug,
  onClearExternalShop,
}: HomeNearMeSectionProps) {
  const {
    provinces,
    districts,
    businessCategories,
    localBusinesses,
    businessOfferings,
    siteSettings,
  } = useData();
  const { user, profile, authFetch } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  // Shared Location & Filters (strictly opt-in GPS)
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [priceRange, setPriceRange] = useState<'all' | 'under500' | '500to2000' | 'over2000'>('all');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');

  // Products state
  const [savedProductIds, setSavedProductIds] = useState<number[]>(() => readSavedOfferingIds());
  const [selectedProduct, setSelectedProduct] = useState<BusinessOfferingItem | null>(null);

  // Shops state (List / Map toggle)
  const [shopsView, setShopsView] = useState<'list' | 'map'>('list');
  const [internalShop, setInternalShop] = useState<LocalBusinessItem | null>(null);
  const [focusedMapShopId, setFocusedMapShopId] = useState<number | null>(null);
  const [followedBizIds, setFollowedBizIds] = useState<Record<number, boolean>>({});

  // Inquiry form state inside Product / Shop modal
  const [inqName, setInqName] = useState(profile?.fullName || '');
  const [inqPhone, setInqPhone] = useState(profile?.phone || '');
  const [inqQty, setInqQty] = useState('1');
  const [inqMessage, setInqMessage] = useState('');
  const [inqSending, setInqSending] = useState(false);
  const [inqConfirm, setInqConfirm] = useState('');
  const [inqError, setInqError] = useState('');

  const externalShop = useMemo(
    () => (externalShopSlug ? localBusinesses.find((b) => b.slug === externalShopSlug) || null : null),
    [externalShopSlug, localBusinesses]
  );
  const activeShop = externalShop || internalShop;

  const districtOptions = useMemo(() => {
    if (!provinceFilter) return districts;
    const pid = Number(provinceFilter);
    return districts.filter((d) => d.provinceId === pid);
  }, [districts, provinceFilter]);

  const bizMap = useMemo(() => {
    const map = new Map<number, LocalBusinessItem>();
    localBusinesses.forEach((b) => map.set(b.id, b));
    return map;
  }, [localBusinesses]);

  const getDistrictName = (id: number | null) => {
    if (!id) return '';
    const d = districts.find((x) => x.id === id);
    return d ? t(d.nameEn, d.nameNe) : '';
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice(
        t('GPS is unavailable on this browser. Please select your district manually.', 'यो ब्राउजरमा GPS उपलब्ध छैन। कृपया जिल्ला छान्नुहोस्।')
      );
      return;
    }
    setLocating(true);
    setLocationNotice('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        setLocationNotice(
          t('Location active! Shops and products are sorted by nearest distance.', 'तपाईंको स्थान सक्रिय भयो! नजिकका पसल र सामान क्रमबद्ध गरिएको छ।')
        );
      },
      () => {
        setLocating(false);
        setLocationNotice(
          t('Location permission declined. Use Province or District filter instead.', 'स्थान अनुमति अस्वीकार गरियो। कृपया प्रदेश वा जिल्ला छान्नुहोस्।')
        );
      },
      { timeout: 10000 }
    );
  };

  const toggleSaveProduct = (id: number) => {
    setSavedProductIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_PRODUCTS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleFollowShop = async (bizId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await authFetch(`/api/businesses/${bizId}/follow`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setFollowedBizIds((prev) => ({ ...prev, [bizId]: Boolean(data.following) }));
    }
  };

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = localBusinesses
      .filter((b) => {
        if (categoryFilter !== 'all' && b.categorySlug !== categoryFilter) return false;
        if (provinceFilter && b.provinceId !== Number(provinceFilter)) return false;
        if (districtFilter && b.districtId !== Number(districtFilter)) return false;
        if (q) {
          const hay = `${b.businessNameEn} ${b.businessNameNe} ${b.streetAddress} ${b.municipalityName} ${b.landmark} ${b.taglineEn}`.toLowerCase();
          const hasProd = businessOfferings.some(
            (o) => o.businessId === b.id && `${o.titleEn} ${o.titleNe}`.toLowerCase().includes(q)
          );
          if (!hay.includes(q) && !hasProd) return false;
        }
        return true;
      })
      .map((biz) => {
        const lat = parseFloat(biz.latitude);
        const lng = parseFloat(biz.longitude);
        const distanceKm =
          userCoords && Number.isFinite(lat) && Number.isFinite(lng)
            ? calcHaversineKm(userCoords.lat, userCoords.lng, lat, lng)
            : null;
        return { biz, distanceKm };
      });

    if (userCoords) {
      list.sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
        return 0;
      });
    }
    return list;
  }, [
    localBusinesses,
    businessOfferings,
    categoryFilter,
    provinceFilter,
    districtFilter,
    searchQuery,
    userCoords,
  ]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visibleShopIds = new Set(filteredShops.map((s) => s.biz.id));
    const distanceMap = new Map(filteredShops.map((s) => [s.biz.id, s.distanceKm]));

    return businessOfferings
      .filter((o) => {
        if (!visibleShopIds.has(o.businessId)) return false;
        if (priceRange === 'under500' && o.priceNpr >= 500) return false;
        if (priceRange === '500to2000' && (o.priceNpr < 500 || o.priceNpr > 2000)) return false;
        if (priceRange === 'over2000' && o.priceNpr <= 2000) return false;
        if (q) {
          const b = bizMap.get(o.businessId);
          const hay = `${o.titleEn} ${o.titleNe} ${o.descriptionEn} ${b?.businessNameEn || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((offering) => ({
        offering,
        biz: bizMap.get(offering.businessId) || null,
        distanceKm: distanceMap.get(offering.businessId) ?? null,
      }));
  }, [filteredShops, businessOfferings, priceRange, searchQuery, bizMap]);

  const filteredProductItems = useMemo(() => {
    const onlyProds = filteredProducts.filter((x) => x.offering.offeringType !== 'service');
    return onlyProds.length > 0 ? onlyProds : filteredProducts;
  }, [filteredProducts]);

  const filteredServiceItems = useMemo(
    () => filteredProducts.filter((x) => x.offering.offeringType === 'service'),
    [filteredProducts]
  );

  const focusedMapShop = useMemo(() => {
    if (focusedMapShopId) {
      const hit = filteredShops.find((s) => s.biz.id === focusedMapShopId);
      if (hit) return hit.biz;
    }
    return filteredShops.find((s) => s.biz.latitude && s.biz.longitude)?.biz || filteredShops[0]?.biz || null;
  }, [filteredShops, focusedMapShopId]);

  const submitProductInquiry = async (e: React.FormEvent, bizId: number, offeringId: number | null) => {
    e.preventDefault();
    setInqError('');
    setInqConfirm('');
    if (!inqName.trim() || !inqPhone.trim()) {
      setInqError(t('Name and phone number are required.', 'नाम र फोन नम्बर अनिवार्य छ।'));
      return;
    }
    setInqSending(true);
    try {
      const res = await authFetch(`/api/businesses/${bizId}/inquire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeringId,
          customerName: inqName.trim(),
          customerPhone: inqPhone.trim(),
          customerEmail: profile?.email || '',
          customerAddress: profile?.address || '',
          quantity: Number(inqQty) || 1,
          message: inqMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed.');
      setInqConfirm(
        t(
          `Request sent! Reference: ${data.inquiry?.referenceNo || 'CONFIRMED'}`,
          `अनुरोध पठाइयो! सन्दर्भ नं: ${data.inquiry?.referenceNo || 'CONFIRMED'}`
        )
      );
      setInqMessage('');
    } catch (err: unknown) {
      setInqError(err instanceof Error ? err.message : t('Unable to send inquiry.', 'पठाउन सकिएन।'));
    } finally {
      setInqSending(false);
    }
  };

  const buildDirectionsUrl = (biz: LocalBusinessItem) => {
    const lat = parseFloat(biz.latitude);
    const lng = parseFloat(biz.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
    const queryLoc = encodeURIComponent(
      `${biz.businessNameEn} ${biz.streetAddress} ${biz.municipalityName} Nepal`
    );
    return `https://www.google.com/maps/search/?api=1&query=${queryLoc}`;
  };

  return (
    <section
      id="near-me-discovery"
      className="bg-[#F0F2F5] border-b border-[#CED0D4] py-10 sm:py-12"
      aria-label={t('Products and Shops Near Me', 'मेरो नजिकका सामान र पसलहरू')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Shared Opt-In Location & Filter Bar */}
        <div className="bg-white border border-[#CED0D4] rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#1877F2]">
                <MapPin className="w-5 h-5" aria-hidden="true" />
                <span>{t('Local Market & Business Near Me', 'स्थानीय बजार र नजिकैको व्यवसाय')}</span>
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-[#050505] mt-1 leading-tight">
                {t('Products & Trusted Shops Near You', 'तपाईंको नजिकका सामान तथा विश्वसनीय पसलहरू')}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className={`min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm sm:text-[15px] font-extrabold transition-colors shadow-sm ${
                  userCoords
                    ? 'bg-[#42B72A] hover:bg-[#36A420] text-white'
                    : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
                }`}
              >
                <LocateFixed className="w-5 h-5" aria-hidden="true" />
                <span>
                  {locating
                    ? t('Detecting...', 'स्थान खोजिँदैछ...')
                    : userCoords
                    ? t('Near Me Active', 'नजिकको स्थान सक्रिय')
                    : t('Use My Location', 'मेरो स्थान प्रयोग गर्नुहोस्')}
                </span>
              </button>

              <Link
                to="/bookings"
                className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm sm:text-[15px] font-bold shadow-sm transition-colors"
              >
                <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                <span>{t('Local Services', 'स्थानीय सेवाहरू')}</span>
              </Link>

              <Link
                to="/business-near-me/register"
                className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-sm sm:text-[15px] font-bold shadow-sm transition-colors"
              >
                <Store className="w-5 h-5" aria-hidden="true" />
                <span>{t('Register Your Shop', 'पसल दर्ता गर्नुहोस्')}</span>
              </Link>
            </div>
          </div>

          {locationNotice && (
            <div className="p-3.5 rounded-xl bg-[#E7F3FF] border border-[#1877F2]/30 text-sm sm:text-[15px] font-bold text-[#1877F2]">
              {locationNotice}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-5 h-5 text-[#65676B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search product, shop, or street...', 'सामान, पसल वा ठाउँ खोज्नुहोस्...')}
                className="w-full min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl pl-11 pr-3.5 py-2.5 text-[15px] text-[#050505] placeholder:text-[#65676B]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label={t('Filter by category', 'वर्ग छान्नुहोस्')}
              className="min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-bold text-[#050505]"
            >
              <option value="all">{t('All Categories', 'सबै वर्ग')}</option>
              {businessCategories.map((c) => (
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
              className="min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-bold text-[#050505]"
            >
              <option value="">{t('All Provinces', 'सबै प्रदेश')}</option>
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
              className="min-h-[48px] bg-[#F0F2F5] border border-[#CED0D4] rounded-xl px-3.5 py-2.5 text-sm sm:text-[15px] font-bold text-[#050505]"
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

        {/* SECTION F: PRODUCTS NEAR ME */}
        <div id="products-near-me" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#050505] flex items-center gap-2.5">
                <ShoppingBag className="w-6 h-6 text-[#1877F2]" aria-hidden="true" />
                <span>{t('Products Near Me', 'मेरो नजिकका सामानहरू')}</span>
              </h3>
              <p className="text-sm sm:text-base text-[#65676B] mt-1">
                {t('Compare transparent local shop prices and contact sellers directly.', 'स्थानीय पसलहरूको वास्तविक मूल्य हेर्नुहोस् र प्रत्यक्ष सम्पर्क गर्नुहोस्।')}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {[
                { key: 'all' as const, ne: 'सबै मूल्य', en: 'All Prices' },
                { key: 'under500' as const, ne: 'रु. ५०० मुनि', en: 'Under Rs. 500' },
                { key: '500to2000' as const, ne: 'रु. ५००–२,०००', en: 'Rs. 500–2,000' },
                { key: 'over2000' as const, ne: 'रु. २,०००+', en: 'Rs. 2,000+' },
              ].map((pr) => (
                <button
                  key={pr.key}
                  type="button"
                  onClick={() => setPriceRange(pr.key)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-extrabold border transition-colors ${
                    priceRange === pr.key
                      ? 'bg-[#1877F2] text-white border-[#1877F2]'
                      : 'bg-white text-[#050505] border-[#CED0D4] hover:bg-[#E4E6EB]'
                  }`}
                >
                  {lang === 'ne' ? pr.ne : pr.en}
                </button>
              ))}
            </div>
          </div>

          {filteredProductItems.length === 0 ? (
            <div className="bg-white border border-[#CED0D4] rounded-2xl p-10 text-center text-base font-medium text-[#65676B]">
              {t('No products matched your selected area or price filter.', 'छानिएको स्थान वा मूल्य अनुसार कुनै सामान भेटिएन।')}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredProductItems.slice(0, 8).map(({ offering, biz, distanceKm }) => {
                const isSaved = savedProductIds.includes(offering.id);
                const prodTitle = lang === 'ne' ? offering.titleNe || offering.titleEn : offering.titleEn;
                const shopName = biz
                  ? lang === 'ne'
                    ? biz.businessNameNe || biz.businessNameEn
                    : biz.businessNameEn
                  : '';

                return (
                  <article
                    key={offering.id}
                    className="bg-white border border-[#CED0D4] hover:border-[#1877F2] rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm transition-colors"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(offering);
                          setInqConfirm('');
                          setInqError('');
                        }}
                        className="w-full block aspect-[4/3] bg-[#F0F2F5] border-b border-[#E4E6EB] overflow-hidden"
                      >
                        {getSafeUrl(offering.imageUrl) ? (
                          <SafeImage
                            src={getSafeUrl(offering.imageUrl)}
                            alt={prodTitle}
                            fallbackTitle={prodTitle}
                            className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="w-12 h-12 text-[#65676B]" aria-hidden="true" />
                          </div>
                        )}
                      </button>

                      <div className="p-4 sm:p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular font-extrabold text-lg sm:text-xl text-[#42B72A]">
                            {offering.priceNpr > 0 ? `NPR ${offering.priceNpr.toLocaleString()}` : t('Contact for Price', 'सम्पर्क मूल्य')}
                          </span>
                          {distanceKm !== null && (
                            <span className="text-xs sm:text-sm font-extrabold text-[#1877F2] tabular-nums">
                              {distanceKm.toFixed(1)} km
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProduct(offering);
                            setInqConfirm('');
                            setInqError('');
                          }}
                          className="text-left block w-full font-display font-extrabold text-base text-[#050505] hover:text-[#1877F2] line-clamp-2 leading-snug"
                        >
                          {prodTitle}
                        </button>

                        <div className="text-sm text-[#65676B] truncate font-medium">
                          {shopName}
                          {biz ? ` · ${getDistrictName(biz.districtId) || biz.municipalityName}` : ''}
                        </div>
                        <div className="text-xs font-bold text-[#65676B]">
                          {offering.stockOrAvailability} · {offering.unitLabel}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3.5 border-t border-[#E4E6EB] bg-[#F0F2F5]/60 flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(offering);
                          setInqConfirm('');
                          setInqError('');
                        }}
                        className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-extrabold transition-colors"
                      >
                        {t('View Details', 'विवरण हेर्नुहोस्')}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSaveProduct(offering.id)}
                        aria-label={isSaved ? t('Remove saved product', 'हटाउनुहोस्') : t('Save product', 'सामान सेभ गर्नुहोस्')}
                        className={`min-w-[46px] min-h-[46px] inline-flex items-center justify-center rounded-xl border transition-colors ${
                          isSaved
                            ? 'bg-[#42B72A] border-[#42B72A] text-white'
                            : 'bg-[#E4E6EB] hover:bg-[#D8DADF] border-[#CED0D4] text-[#050505]'
                        }`}
                      >
                        {isSaved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* SECTION F2: SERVICES PROVIDED NEAR ME (SAME CARD GRID AS PRODUCTS NEAR ME) */}
        <div id="services-near-me" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#050505] flex items-center gap-2.5">
                <Wrench className="w-6 h-6 text-[#1877F2]" aria-hidden="true" />
                <span>{t('Services Near Me · Book Local Services', 'मेरो नजिकका सेवाहरू · सेवा बुकिङ')}</span>
              </h3>
              <p className="text-sm sm:text-base text-[#65676B] mt-1">
                {t(
                  'Verified repair, installation, transport, consulting, and home services listed by local businesses.',
                  'स्थानीय व्यवसायहरूले प्रदान गर्ने मर्मत, जडान, यातायात र सेवाहरू तुरुन्त बुक गर्नुहोस्।'
                )}
              </p>
            </div>
            <Link
              to="/service-booking/register"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold shadow-xs transition-colors"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t('Register Your Service', 'तपाईंको सेवा दर्ता गर्नुहोस्')}</span>
            </Link>
          </div>

          {filteredServiceItems.length === 0 ? (
            <div className="bg-white border border-[#CED0D4] rounded-2xl p-8 flex flex-wrap items-center justify-between gap-4">
              <div className="text-base font-medium text-[#65676B]">
                {t(
                  'Looking for a Cameraman, Scorpio, EV Gadi, Electrician, Plumber, or repair service? Explore Local Services or call directly.',
                  'क्यामेराम्यान, स्कॉर्पियो, EV गाडी, इलेक्ट्रिसियन वा प्लम्बर चाहियो? स्थानीय सेवा हेर्नुहोस् वा सिधै फोन गर्नुहोस्।'
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/bookings"
                  className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold"
                >
                  <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Browse Local Services', 'स्थानीय सेवाहरू हेर्नुहोस्')}</span>
                </Link>
                <a
                  href={`tel:${(siteSettings.phone || '+977-01-5970000').replace(/[^\d+]/g, '')}`}
                  className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-sm font-bold"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{t('Call Now', 'फोन गर्नुहोस्')}</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredServiceItems.slice(0, 8).map(({ offering, biz, distanceKm }) => {
                const svcTitle = lang === 'ne' ? offering.titleNe || offering.titleEn : offering.titleEn;
                const shopName = biz
                  ? lang === 'ne'
                    ? biz.businessNameNe || biz.businessNameEn
                    : biz.businessNameEn
                  : '';
                const callPhone = (biz?.phone || siteSettings.phone || '+977-01-5970000').replace(/[^\d+]/g, '');

                return (
                  <article
                    key={offering.id}
                    className="bg-white border border-[#CED0D4] hover:border-[#1877F2] rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm transition-colors"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(offering);
                          setInqConfirm('');
                          setInqError('');
                        }}
                        className="w-full block aspect-[4/3] bg-[#F0F2F5] border-b border-[#E4E6EB] overflow-hidden relative"
                      >
                        {getSafeUrl(offering.imageUrl || biz?.coverImageUrl || '') ? (
                          <SafeImage
                            src={getSafeUrl(offering.imageUrl || biz?.coverImageUrl || '')}
                            alt={svcTitle}
                            fallbackTitle={svcTitle}
                            className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Wrench className="w-12 h-12 text-[#1877F2]" aria-hidden="true" />
                          </div>
                        )}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#1877F2] text-white text-[11px] font-bold">
                          {t('Service Provided', 'उपलब्ध सेवा')}
                        </span>
                      </button>

                      <div className="p-4 sm:p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular font-extrabold text-lg sm:text-xl text-[#42B72A]">
                            {offering.priceNpr > 0 ? `NPR ${offering.priceNpr.toLocaleString()}` : t('Book for Quote', 'दर बुकिङ')}
                          </span>
                          {distanceKm !== null && (
                            <span className="text-xs sm:text-sm font-extrabold text-[#1877F2] tabular-nums">
                              {distanceKm.toFixed(1)} km
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProduct(offering);
                            setInqConfirm('');
                            setInqError('');
                          }}
                          className="text-left block w-full font-display font-extrabold text-base text-[#050505] hover:text-[#1877F2] line-clamp-2 leading-snug"
                        >
                          {svcTitle}
                        </button>

                        <div className="text-sm text-[#65676B] truncate font-medium">
                          {shopName}
                          {biz ? ` · ${getDistrictName(biz.districtId) || biz.municipalityName}` : ''}
                        </div>
                        <div className="text-xs font-bold text-[#65676B]">
                          {offering.stockOrAvailability} · {offering.unitLabel}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3.5 border-t border-[#E4E6EB] bg-[#F0F2F5]/60 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(offering);
                          setInqConfirm('');
                          setInqError('');
                        }}
                        className="flex-1 min-h-[46px] px-3 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold transition-colors"
                      >
                        {t('Book Now Service', 'सेवा बुक गर्नुहोस्')}
                      </button>
                      <a
                        href={`tel:${callPhone}`}
                        className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-sm font-bold transition-colors"
                      >
                        <Phone className="w-4 h-4" aria-hidden="true" />
                        <span>{t('Call Now', 'फोन')}</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* SECTION G: SHOPS NEAR ME (LIST & MAP VIEW) */}
        <div id="shops-near-me" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[#050505] flex items-center gap-2.5">
                <Store className="w-6 h-6 text-[#1877F2]" aria-hidden="true" />
                <span>{t('Shops & Services Near Me', 'मेरो नजिकका पसल तथा सेवाहरू')}</span>
              </h3>
              <p className="text-sm sm:text-base text-[#65676B] mt-1">
                {t('Explore local storefronts in List or Map view, check hours, get directions, or browse products.', 'सूची वा नक्सामा स्थानीय पसलहरू हेर्नुहोस्, ठेगाना र समय जाँच गर्नुहोस् वा सामान किन्नुहोस्।')}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[#CED0D4] bg-white p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => setShopsView('list')}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-extrabold transition-colors ${
                  shopsView === 'list' ? 'bg-[#1877F2] text-white' : 'text-[#050505] hover:bg-[#F0F2F5]'
                }`}
              >
                <List className="w-4 h-4" aria-hidden="true" />
                <span>{t('List View', 'सूची')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShopsView('map')}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-extrabold transition-colors ${
                  shopsView === 'map' ? 'bg-[#1877F2] text-white' : 'text-[#050505] hover:bg-[#F0F2F5]'
                }`}
              >
                <MapIcon className="w-4 h-4" aria-hidden="true" />
                <span>{t('Map View', 'नक्सा')}</span>
              </button>
            </div>
          </div>

          {filteredShops.length === 0 ? (
            <div className="bg-white border border-[#CED0D4] rounded-2xl p-10 text-center text-base font-medium text-[#65676B]">
              {t('No verified local shops matched this location filter.', 'यस स्थानमा हाल कुनै स्थानीय पसल भेटिएन।')}
            </div>
          ) : shopsView === 'map' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-white border border-[#CED0D4] rounded-2xl p-5 shadow-sm">
              <div className="lg:col-span-5 space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {filteredShops.slice(0, 12).map(({ biz, distanceKm }) => {
                  const selected = focusedMapShop?.id === biz.id;
                  return (
                    <button
                      key={biz.id}
                      type="button"
                      onClick={() => setFocusedMapShopId(biz.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                        selected
                          ? 'bg-[#1877F2] border-[#1877F2] text-white'
                          : 'bg-[#F0F2F5] border-[#CED0D4] text-[#050505] hover:border-[#1877F2]'
                      }`}
                    >
                      <div className="font-display font-extrabold text-[15px] flex items-center justify-between gap-2">
                        <span className="truncate">
                          {lang === 'ne' ? biz.businessNameNe || biz.businessNameEn : biz.businessNameEn}
                        </span>
                        {distanceKm !== null && (
                          <span className="text-xs sm:text-sm font-mono-tabular shrink-0">{distanceKm.toFixed(1)} km</span>
                        )}
                      </div>
                      <div className={`text-xs sm:text-sm truncate mt-1 ${selected ? 'text-blue-100' : 'text-[#65676B]'}`}>
                        {[biz.streetAddress, biz.municipalityName].filter(Boolean).join(', ')}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between gap-3">
                {focusedMapShop && (() => {
                  const lat = parseFloat(focusedMapShop.latitude) || 27.7172;
                  const lng = parseFloat(focusedMapShop.longitude) || 85.324;
                  const bbox = `${(lng - 0.025).toFixed(4)}%2C${(lat - 0.02).toFixed(4)}%2C${(lng + 0.025).toFixed(4)}%2C${(lat + 0.02).toFixed(4)}`;
                  return (
                    <>
                      <div className="w-full h-80 sm:h-96 rounded-xl overflow-hidden border border-[#CED0D4] bg-[#F0F2F5]">
                        <iframe
                          title={focusedMapShop.businessNameEn}
                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`}
                          className="w-full h-full border-0"
                          loading="lazy"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#F0F2F5] border border-[#CED0D4]">
                        <div>
                          <div className="font-extrabold text-base text-[#050505]">
                            {lang === 'ne'
                              ? focusedMapShop.businessNameNe || focusedMapShop.businessNameEn
                              : focusedMapShop.businessNameEn}
                          </div>
                          <div className="text-sm text-[#65676B]">
                            {focusedMapShop.streetAddress} · {focusedMapShop.phone}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <a
                            href={buildDirectionsUrl(focusedMapShop)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] text-sm font-extrabold"
                          >
                            <Navigation className="w-4 h-4 text-[#1877F2]" aria-hidden="true" />
                            <span>{t('Directions', 'बाटो')}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => setInternalShop(focusedMapShop)}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-extrabold"
                          >
                            {t('View Products', 'सामान हेर्नुहोस्')}
                          </button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredShops.slice(0, 6).map(({ biz, distanceKm }) => {
                const isFollowing = Boolean(followedBizIds[biz.id]);
                const shopOfferingsCount = businessOfferings.filter((o) => o.businessId === biz.id).length;

                return (
                  <article
                    key={biz.id}
                    className="bg-white border border-[#CED0D4] hover:border-[#1877F2] rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm transition-colors"
                  >
                    <div>
                      <div className="relative h-48 bg-[#1877F2] overflow-hidden">
                        {getSafeUrl(biz.coverImageUrl || biz.logoUrl) ? (
                          <SafeImage
                            src={getSafeUrl(biz.coverImageUrl || biz.logoUrl)}
                            alt={biz.businessNameEn}
                            fallbackTitle={biz.businessNameEn}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white/90">
                            <Store className="w-12 h-12" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <div className="p-5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setInternalShop(biz)}
                            className="font-display font-extrabold text-lg text-[#050505] hover:text-[#1877F2] text-left flex items-center gap-1.5"
                          >
                            <span>
                              {lang === 'ne' ? biz.businessNameNe || biz.businessNameEn : biz.businessNameEn}
                            </span>
                            {biz.isVerified && (
                              <BadgeCheck className="w-5 h-5 text-[#1877F2] shrink-0" aria-hidden="true" />
                            )}
                          </button>
                          {distanceKm !== null && (
                            <span className="text-xs sm:text-sm font-extrabold text-[#1877F2] tabular-nums shrink-0">
                              {distanceKm.toFixed(1)} km
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-[#65676B] flex items-center gap-2 font-medium">
                          <MapPin className="w-4 h-4 shrink-0 text-[#1877F2]" aria-hidden="true" />
                          <span className="truncate">
                            {[biz.streetAddress, biz.municipalityName, getDistrictName(biz.districtId)]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        </div>

                        {biz.openingHours && (
                          <div className="text-sm text-[#65676B] flex items-center gap-2">
                            <Clock className="w-4 h-4 shrink-0 text-[#42B72A]" aria-hidden="true" />
                            <span>{biz.openingHours}</span>
                          </div>
                        )}

                        <div className="text-sm font-bold text-[#050505] tabular-nums">
                          {shopOfferingsCount} {t('Products & Services', 'सामान तथा सेवा')}
                          {biz.deliveryAvailable ? ` · ${t('Delivery', 'डेलिभरी उपलब्ध')}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3.5 border-t border-[#E4E6EB] bg-[#F0F2F5]/60 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInternalShop(biz)}
                        className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-extrabold whitespace-nowrap transition-colors"
                      >
                        {t('View Products', 'सामान हेर्नुहोस्')}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFollowShop(biz.id)}
                        className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-extrabold transition-colors ${
                          isFollowing
                            ? 'bg-[#42B72A] text-white hover:bg-[#36A420]'
                            : 'bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505]'
                        }`}
                      >
                        {isFollowing ? t('Following', 'फलो गर्नुभयो') : t('Follow', 'फलो')}
                      </button>

                      <a
                        href={buildDirectionsUrl(biz)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('Directions', 'बाटो हेर्नुहोस्')}
                        className="min-w-[46px] min-h-[46px] inline-flex items-center justify-center rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#1877F2]"
                      >
                        <Navigation className="w-5 h-5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="flex justify-center pt-2">
            <Link
              to="/business-near-me"
              className="min-h-[50px] inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-base font-extrabold shadow-sm transition-colors"
            >
              <span>{t('Explore All Local Shops & Categories', 'सबै स्थानीय पसल र वर्गहरू हेर्नुहोस्')}</span>
              <ExternalLink className="w-5 h-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Product Detail & Contact Seller Modal */}
      <HomeOnePageModal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={
          selectedProduct
            ? lang === 'ne'
              ? selectedProduct.titleNe || selectedProduct.titleEn
              : selectedProduct.titleEn
            : ''
        }
        subtitle={
          selectedProduct && bizMap.get(selectedProduct.businessId)
            ? bizMap.get(selectedProduct.businessId)!.businessNameEn
            : ''
        }
        size="lg"
      >
        {selectedProduct && (() => {
          const seller = bizMap.get(selectedProduct.businessId);
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#CED0D4] bg-[#F0F2F5]">
                  {getSafeUrl(selectedProduct.imageUrl) ? (
                    <SafeImage
                      src={getSafeUrl(selectedProduct.imageUrl)}
                      alt={selectedProduct.titleEn}
                      fallbackTitle={selectedProduct.titleEn}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-12 h-12 text-[#65676B]" />
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="font-mono-tabular font-extrabold text-2xl sm:text-3xl text-[#42B72A]">
                    {selectedProduct.priceNpr > 0
                      ? `NPR ${selectedProduct.priceNpr.toLocaleString()}`
                      : t('Contact Seller for Price', 'मूल्यको लागि सम्पर्क गर्नुहोस्')}
                  </div>
                  <div className="text-sm font-bold text-[#65676B]">
                    {selectedProduct.stockOrAvailability} · {selectedProduct.unitLabel}
                  </div>
                  <p className="text-[15px] text-[#050505] leading-relaxed">
                    {lang === 'ne'
                      ? selectedProduct.descriptionNe || selectedProduct.descriptionEn
                      : selectedProduct.descriptionEn}
                  </p>
                  {seller && (
                    <div className="p-4 rounded-xl bg-[#F0F2F5] border border-[#CED0D4] text-sm space-y-1">
                      <div className="font-extrabold text-[#050505]">{seller.businessNameEn}</div>
                      <div className="text-[#65676B]">{seller.streetAddress}</div>
                      <a href={`tel:${seller.phone}`} className="inline-flex items-center gap-1.5 font-extrabold text-[#1877F2]">
                        <Phone className="w-4 h-4" aria-hidden="true" />
                        <span>{seller.phone}</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {seller && (
                <form
                  onSubmit={(e) => submitProductInquiry(e, seller.id, selectedProduct.id)}
                  className="p-5 rounded-2xl bg-[#F0F2F5] border border-[#CED0D4] space-y-3"
                >
                  <div className="font-display font-extrabold text-base text-[#050505]">
                    {t('Send Order / Inquiry to Seller', 'पसलेलाई सिधा अर्डर वा सोधपुछ पठाउनुहोस्')}
                  </div>
                  {inqError && <div className="text-sm font-bold text-red-700">{inqError}</div>}
                  {inqConfirm && <div className="text-sm font-bold text-[#42B72A]">{inqConfirm}</div>}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      required
                      placeholder={t('Your Name *', 'तपाईंको नाम *')}
                      value={inqName}
                      onChange={(e) => setInqName(e.target.value)}
                      className="min-h-[46px] bg-white border border-[#CED0D4] rounded-xl px-3.5 py-2 text-sm text-[#050505]"
                    />
                    <input
                      required
                      placeholder={t('Phone Number *', 'फोन नम्बर *')}
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      className="min-h-[46px] bg-white border border-[#CED0D4] rounded-xl px-3.5 py-2 text-sm text-[#050505]"
                    />
                    <input
                      type="number"
                      min={1}
                      value={inqQty}
                      onChange={(e) => setInqQty(e.target.value)}
                      placeholder={t('Qty', 'संख्या')}
                      className="min-h-[46px] bg-white border border-[#CED0D4] rounded-xl px-3.5 py-2 text-sm text-[#050505]"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder={t('Delivery note or question (optional)', 'डेलिभरी ठेगाना वा प्रश्न (ऐच्छिक)')}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    className="w-full bg-white border border-[#CED0D4] rounded-xl px-3.5 py-2.5 text-sm text-[#050505]"
                  />
                  <button
                    type="submit"
                    disabled={inqSending}
                    className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm sm:text-base font-extrabold"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{inqSending ? t('Sending...', 'पठाउँदैछ...') : t('Send Inquiry', 'सोधपुछ पठाउनुहोस्')}</span>
                  </button>
                </form>
              )}
            </div>
          );
        })()}
      </HomeOnePageModal>

      {/* Shop Detail & Store Products Modal */}
      <HomeOnePageModal
        open={Boolean(activeShop)}
        onClose={() => {
          setInternalShop(null);
          if (externalShopSlug && onClearExternalShop) onClearExternalShop();
        }}
        title={
          activeShop
            ? lang === 'ne'
              ? activeShop.businessNameNe || activeShop.businessNameEn
              : activeShop.businessNameEn
            : ''
        }
        subtitle={activeShop ? [activeShop.streetAddress, activeShop.municipalityName].filter(Boolean).join(', ') : ''}
        size="xl"
      >
        {activeShop && (() => {
          const shopItems = businessOfferings.filter((o) => o.businessId === activeShop.id);
          return (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F0F2F5] border border-[#CED0D4] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 text-sm">
                  <div className="font-extrabold text-[#050505]">
                    {activeShop.openingHours || t('Standard Business Hours', 'नियमित व्यापार समय')}
                  </div>
                  <div className="text-[#65676B]">{activeShop.descriptionNe || activeShop.descriptionEn}</div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={`tel:${activeShop.phone}`}
                    className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#42B72A] hover:bg-[#36A420] text-white text-sm font-extrabold"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{activeShop.phone}</span>
                  </a>
                  <a
                    href={buildDirectionsUrl(activeShop)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] text-sm font-extrabold"
                  >
                    <Navigation className="w-4 h-4 text-[#1877F2]" aria-hidden="true" />
                    <span>{t('Directions', 'बाटो')}</span>
                  </a>
                  <Link
                    to={`/business-near-me/${activeShop.slug}`}
                    className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-extrabold"
                  >
                    <span>{t('Full Storefront', 'पूर्ण पसल पृष्ठ')} →</span>
                  </Link>
                </div>
              </div>

              <div>
                <h4 className="font-display font-extrabold text-lg text-[#050505] mb-3">
                  {t(`Products & Services (${shopItems.length})`, `सामान तथा सेवाहरू (${shopItems.length})`)}
                </h4>
                {shopItems.length === 0 ? (
                  <p className="text-sm text-[#65676B]">
                    {t('No products listed yet by this shop.', 'यस पसलमा हालसम्म कुनै सामान सूचीबद्ध गरिएको छैन।')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {shopItems.map((item) => (
                      <div
                        key={item.id}
                        className="border border-[#CED0D4] rounded-xl p-4 flex flex-col justify-between gap-3 bg-white"
                      >
                        <div>
                          <div className="font-extrabold text-base text-[#050505]">
                            {lang === 'ne' ? item.titleNe || item.titleEn : item.titleEn}
                          </div>
                          <div className="font-mono-tabular font-extrabold text-base text-[#42B72A] mt-1">
                            {item.priceNpr > 0 ? `NPR ${item.priceNpr.toLocaleString()}` : t('Contact Price', 'सम्पर्क मूल्य')}
                          </div>
                          <p className="text-sm text-[#65676B] line-clamp-2 mt-1">{item.descriptionEn}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setInternalShop(null);
                            if (externalShopSlug && onClearExternalShop) onClearExternalShop();
                            setSelectedProduct(item);
                          }}
                          className="min-h-[44px] w-full rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold"
                        >
                          {item.offeringType === 'service'
                            ? t('Book Now Service', 'सेवा बुक गर्नुहोस्')
                            : t('View / Order', 'हेर्नुहोस् / अर्डर')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </HomeOnePageModal>
    </section>
  );
}
