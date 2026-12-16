import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Globe,
  Landmark,
  LayoutGrid,
  LocateFixed,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Search,
  Send,
  Store,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import {
  useData,
  type BusinessOfferingItem,
  type LocalBusinessItem,
} from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { MyBusinessManager } from '../components/MyBusinessManager';
import { getSafeUrl } from '../lib/media';

const DEFAULT_STORE_IMG = '/src/assets/images/biz_grocery_mart_nepal_1796644320189.jpg';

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
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function BusinessNearMePage() {
  const { categorySlug, slug } = useParams<{ categorySlug?: string; slug?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { provinces, districts, businessCategories, localBusinesses, businessOfferings, loading } =
    useData();
  const { user, profile, authFetch } = useAuth();
  const { t, lang } = useLanguage();

  const [myOwnedBusinesses, setMyOwnedBusinesses] = useState<LocalBusinessItem[]>([]);
  const [showBuilder, setShowBuilder] = useState(searchParams.get('create') === '1');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedProvinceId, setSelectedProvinceId] = useState(searchParams.get('province') || '');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [serviceFilter, setServiceFilter] = useState<'all' | 'delivery' | 'home'>('all');

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsMessage, setGpsMessage] = useState('');

  // Storefront Detail State
  const [detailBusiness, setDetailBusiness] = useState<LocalBusinessItem | null>(null);
  const [detailOfferings, setDetailOfferings] = useState<BusinessOfferingItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'all' | 'product' | 'service'>('all');

  // Inquiry Form State
  const [selectedOfferingForInquiry, setSelectedOfferingForInquiry] =
    useState<BusinessOfferingItem | null>(null);
  const [inqName, setInqName] = useState(profile?.fullName || '');
  const [inqPhone, setInqPhone] = useState(profile?.phone || '');
  const [inqEmail, setInqEmail] = useState(profile?.email || '');
  const [inqAddress, setInqAddress] = useState(profile?.address || '');
  const [inqQty, setInqQty] = useState('1');
  const [inqMessage, setInqMessage] = useState('');
  const [submittingInq, setSubmittingInq] = useState(false);
  const [inqError, setInqError] = useState('');
  const [confirmedRef, setConfirmedRef] = useState('');

  useEffect(() => {
    if (profile) {
      setInqName((prev) => prev || profile.fullName || '');
      setInqPhone((prev) => prev || profile.phone || '');
      setInqEmail((prev) => prev || profile.email || '');
      setInqAddress((prev) => prev || profile.address || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setMyOwnedBusinesses([]);
      return;
    }
    let cancelled = false;
    authFetch('/api/me/businesses')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.businesses)) {
          setMyOwnedBusinesses(data.businesses);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, authFetch]);

  const registeredUserBusinesses = useMemo(() => {
    if (myOwnedBusinesses.length > 0) return myOwnedBusinesses;
    if (!profile?.uid) return [];
    return localBusinesses.filter((b) => b.ownerUid === profile.uid);
  }, [myOwnedBusinesses, localBusinesses, profile?.uid]);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setShowBuilder(true);
    }
  }, [searchParams]);

  // Load Storefront detail when slug is present
  useEffect(() => {
    if (!slug) {
      setDetailBusiness(null);
      setDetailOfferings([]);
      return;
    }
    const cachedBiz = localBusinesses.find((b) => b.slug === slug) || null;
    if (cachedBiz) {
      setDetailBusiness(cachedBiz);
      setDetailOfferings(businessOfferings.filter((o) => o.businessId === cachedBiz.id));
    }
    let cancelled = false;
    setDetailLoading(!cachedBiz);
    fetch(`/api/businesses/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Not found'))))
      .then((data) => {
        if (!cancelled && data.business) {
          setDetailBusiness(data.business);
          setDetailOfferings(data.offerings || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, localBusinesses, businessOfferings]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsMessage(
        t('GPS geolocation is unavailable in this browser.', 'यो ब्राउजरमा GPS उपलब्ध छैन।')
      );
      return;
    }
    setLocatingGps(true);
    setGpsMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocatingGps(false);
        setGpsMessage(
          t(
            'Sorted nearest verified businesses to your current GPS location.',
            'तपाईंको हालको स्थानबाट नजिकका व्यवसायहरू क्रमबद्ध गरियो।'
          )
        );
      },
      () => {
        setLocatingGps(false);
        setGpsMessage(
          t(
            'Location permission denied. Filter by Province or District instead.',
            'लोकेशन अनुमति मिलेन। प्रदेश वा जिल्लाबाट छान्नुहोस्।'
          )
        );
      },
      { timeout: 10000 }
    );
  };

  const getDistrictLabel = (distId: number | null) => {
    if (!distId) return '';
    const d = districts.find((x) => x.id === distId);
    return d ? t(d.nameEn, d.nameNe) : '';
  };

  const getProvinceLabel = (provId: number | null) => {
    if (!provId) return '';
    const p = provinces.find((x) => x.id === provId);
    return p ? t(p.nameEn, p.nameNe) : '';
  };

  const getCategoryObj = (cSlug: string) => businessCategories.find((c) => c.slug === cSlug);

  const activeDistrictChoices = useMemo(() => {
    if (!selectedProvinceId) return districts;
    const pid = Number(selectedProvinceId);
    return districts.filter((d) => d.provinceId === pid);
  }, [districts, selectedProvinceId]);

  const enrichedBusinesses = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = localBusinesses.filter((b) => {
      if (categorySlug && b.categorySlug !== categorySlug) return false;
      if (selectedProvinceId && b.provinceId !== Number(selectedProvinceId)) return false;
      if (selectedDistrictId && b.districtId !== Number(selectedDistrictId)) return false;
      if (serviceFilter === 'delivery' && !b.deliveryAvailable) return false;
      if (serviceFilter === 'home' && !b.homeServiceAvailable) return false;
      if (q) {
        const hasItemMatch = businessOfferings.some(
          (o) =>
            o.businessId === b.id &&
            `${o.titleEn} ${o.titleNe} ${o.descriptionEn}`.toLowerCase().includes(q)
        );
        const cat = getCategoryObj(b.categorySlug);
        const hay = `${b.businessNameEn} ${b.businessNameNe} ${b.taglineEn} ${b.streetAddress} ${b.municipalityName} ${b.landmark} ${cat?.nameEn || ''} ${cat?.nameNe || ''}`.toLowerCase();
        if (!hay.includes(q) && !hasItemMatch) return false;
      }
      return true;
    });

    const withDistance = filtered.map((b) => {
      const lat = parseFloat(b.latitude);
      const lng = parseFloat(b.longitude);
      const distanceKm =
        userCoords && Number.isFinite(lat) && Number.isFinite(lng)
          ? calcHaversineKm(userCoords.lat, userCoords.lng, lat, lng)
          : null;
      return { biz: b, distanceKm };
    });

    if (userCoords) {
      withDistance.sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
        return 0;
      });
    }
    return withDistance;
  }, [
    localBusinesses,
    businessOfferings,
    categorySlug,
    selectedProvinceId,
    selectedDistrictId,
    serviceFilter,
    query,
    userCoords,
  ]);

  const matchingOfferings = useMemo(() => {
    const visibleBizIds = new Set(enrichedBusinesses.map((x) => x.biz.id));
    const q = query.trim().toLowerCase();
    return businessOfferings.filter((o) => {
      if (!visibleBizIds.has(o.businessId)) return false;
      if (q) {
        return `${o.titleEn} ${o.titleNe} ${o.descriptionEn}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [enrichedBusinesses, businessOfferings, query]);

  const handleInquirySubmit = async (e: React.FormEvent, bizId: number) => {
    e.preventDefault();
    setInqError('');
    setConfirmedRef('');
    if (!inqName.trim() || !inqPhone.trim()) {
      setInqError(t('Your name and phone number are required.', 'तपाईंको नाम र फोन नम्बर अनिवार्य छ।'));
      return;
    }
    setSubmittingInq(true);
    try {
      const res = await authFetch(`/api/businesses/${bizId}/inquire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeringId: selectedOfferingForInquiry?.id || null,
          customerName: inqName.trim(),
          customerPhone: inqPhone.trim(),
          customerEmail: inqEmail.trim(),
          customerAddress: inqAddress.trim(),
          quantity: Number(inqQty) || 1,
          message: inqMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit request.');
      setConfirmedRef(data.inquiry?.referenceNo || 'NS-BIZ-SUBMITTED');
      setInqMessage('');
      setSelectedOfferingForInquiry(null);
    } catch (err: unknown) {
      setInqError(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      setSubmittingInq(false);
    }
  };

  // ==================== STOREFRONT DETAIL VIEW ====================
  if (slug) {
    if (detailLoading && !detailBusiness) {
      return (
        <div className="bg-[#EEF2F7] min-h-screen py-12 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto bg-white border-2 border-slate-200 rounded-2xl p-10 text-center text-sm font-bold text-slate-600">
            {t('Loading business storefront...', 'व्यवसाय विवरण लोड हुँदैछ...')}
          </div>
        </div>
      );
    }

    if (!detailBusiness) {
      return (
        <div className="bg-[#EEF2F7] min-h-screen py-16 px-4">
          <div className="max-w-3xl mx-auto bg-white border-2 border-slate-200 rounded-2xl p-10 text-center space-y-4 shadow-sm">
            <Store className="w-12 h-12 text-[#EA580C] mx-auto" />
            <h1 className="font-display font-black text-2xl text-[#0B2D6B]">
              {t('Business Storefront Not Found', 'व्यवसाय भेटिएन')}
            </h1>
            <Link
              to="/business-near-me"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-black text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('Back to Business Near Me', 'निर्देशिकामा फर्कनुहोस्')}</span>
            </Link>
          </div>
        </div>
      );
    }

    const catObj = getCategoryObj(detailBusiness.categorySlug);
    const distLabel = getDistrictLabel(detailBusiness.districtId);
    const provLabel = getProvinceLabel(detailBusiness.provinceId);
    const visibleOfferings = detailOfferings.filter((o) =>
      detailTab === 'all' ? true : o.offeringType === detailTab
    );

    return (
      <div className="bg-[#EEF2F7] min-h-screen pb-16">
        <SeoHead
          title={`${t(detailBusiness.businessNameEn, detailBusiness.businessNameNe)} · Business Near Me`}
          description={detailBusiness.taglineEn || detailBusiness.descriptionEn}
        />

        {/* Breadcrumb Strip */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-600 font-semibold">
              <Link to="/business-near-me" className="hover:text-[#EA580C] font-extrabold inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('Business Near Me', 'नजिकैको व्यवसाय')}</span>
              </Link>
              <span>/</span>
              {catObj && (
                <>
                  <Link to={`/business-near-me/category/${catObj.slug}`} className="hover:text-[#EA580C]">
                    {t(catObj.nameEn, catObj.nameNe)}
                  </Link>
                  <span>/</span>
                </>
              )}
              <span className="font-extrabold text-[#0B2D6B] truncate">
                {t(detailBusiness.businessNameEn, detailBusiness.businessNameNe)}
              </span>
            </div>
            <Link
              to="/business-near-me/register"
              className="inline-flex items-center gap-1 text-[#EA580C] font-black hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('List Your Business', 'आफ्नो व्यवसाय थप्नुहोस्')}</span>
            </Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
          {/* Storefront Hero Card */}
          <div className="bg-white border-2 border-slate-200 rounded-2xl shadow-md overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[300px] bg-[#0B2D6B] relative">
                <SafeImage
                  src={getSafeUrl(detailBusiness.coverImageUrl || detailBusiness.logoUrl) || DEFAULT_STORE_IMG}
                  alt={detailBusiness.businessNameEn}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-extrabold">
                    <span className="text-[#EA580C]">
                      {catObj ? t(catObj.nameEn, catObj.nameNe) : detailBusiness.categorySlug}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-600">
                      {[distLabel, provLabel].filter(Boolean).join(', ') || 'Nepal'}
                    </span>
                    {detailBusiness.isVerified && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="inline-flex items-center gap-1 text-[#159447]">
                          <BadgeCheck className="w-3.5 h-3.5" />
                          <span>{t('Verified Local Business', 'प्रमाणित व्यवसाय')}</span>
                        </span>
                      </>
                    )}
                  </div>

                  <h1 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B] leading-tight">
                    {t(detailBusiness.businessNameEn, detailBusiness.businessNameNe)}
                  </h1>

                  {(detailBusiness.taglineEn || detailBusiness.taglineNe) && (
                    <p className="text-sm sm:text-base font-bold text-[#159447]">
                      {t(detailBusiness.taglineEn, detailBusiness.taglineNe)}
                    </p>
                  )}

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {t(detailBusiness.descriptionEn, detailBusiness.descriptionNe)}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-[#0B2D6B]">
                        {detailBusiness.streetAddress}
                        {detailBusiness.wardNo ? `, Ward ${detailBusiness.wardNo}` : ''}
                      </div>
                      <div className="text-slate-500">
                        {[detailBusiness.municipalityName, detailBusiness.landmark].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#159447] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-[#0B2D6B]">{detailBusiness.openingHours}</div>
                      <div className="text-slate-500">
                        {detailBusiness.deliveryAvailable ? t('Local Delivery Available', 'डेलिभरी उपलब्ध') : t('Store Pickup', 'पसलमै सेवा')}
                        {detailBusiness.homeServiceAvailable ? ` · ${t('Home Service Available', 'घरमै सेवा उपलब्ध')}` : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-2 min-w-0">
                  <a
                    href={`tel:${detailBusiness.phone.replace(/[^\d+]/g, '')}`}
                    className="flex-1 min-w-[125px] min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#159447] to-[#0D9488] hover:from-[#117A3B] hover:to-[#0F766E] text-white font-black text-sm sm:text-base shadow-md transition-all"
                  >
                    <Phone className="w-5 h-5 shrink-0" />
                    <span className="font-mono-tabular truncate">{detailBusiness.phone}</span>
                  </a>
                  {detailBusiness.whatsapp && (
                    <a
                      href={`https://wa.me/${detailBusiness.whatsapp.replace(/[^\d]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[120px] min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] hover:from-[#082252] hover:to-[#1E40AF] text-white font-black text-sm sm:text-base shadow-md transition-all"
                    >
                      <MessageCircle className="w-5 h-5 text-[#FACC15] shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {profile?.uid === detailBusiness.ownerUid && (
                    <Link
                      to="/dashboard/business"
                      className="flex-1 min-w-[140px] min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#0B2D6B] font-black text-sm sm:text-base shadow-md transition-all"
                    >
                      <Store className="w-5 h-5 shrink-0" />
                      <span className="truncate">{t('Manage Store', 'पसल व्यवस्थापन')}</span>
                    </Link>
                  )}
                  {detailBusiness.email && (
                    <a
                      href={`mailto:${detailBusiness.email}`}
                      className="min-h-[48px] max-w-full min-w-0 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-[#0B2D6B] font-extrabold text-sm transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#2385D1] shrink-0" />
                      <span className="truncate">{detailBusiness.email}</span>
                    </a>
                  )}
                  {getSafeUrl(detailBusiness.website) && (
                    <a
                      href={getSafeUrl(detailBusiness.website)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-[#0B2D6B] font-extrabold text-sm transition-colors"
                    >
                      <Globe className="w-4 h-4 text-[#EA580C] shrink-0" />
                      <span>Website</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Offerings Catalog + Direct Order / Inquiry Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-black text-xl text-[#0B2D6B]">
                    {t('Products & Services Price Catalog', 'उत्पादन तथा सेवाको मूल्य सूची')}
                  </h2>
                  <p className="text-xs font-semibold text-slate-600">
                    {detailOfferings.length} {t('items offered directly by this business', 'वटा सेवा र सामान उपलब्ध छन्')}
                  </p>
                </div>

                <div className="inline-flex rounded-xl border-2 border-slate-200 bg-white p-1 text-xs font-bold">
                  {(
                    [
                      { key: 'all', label: t('All', 'सबै') },
                      { key: 'product', label: t('Products', 'सामान') },
                      { key: 'service', label: t('Services', 'सेवा') },
                    ] as const
                  ).map((tb) => (
                    <button
                      key={tb.key}
                      type="button"
                      onClick={() => setDetailTab(tb.key)}
                      className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap font-extrabold ${
                        detailTab === tb.key ? 'bg-[#0B2D6B] text-[#FACC15]' : 'text-slate-600 hover:text-[#0B2D6B]'
                      }`}
                    >
                      {tb.label}
                    </button>
                  ))}
                </div>
              </div>

              {visibleOfferings.length === 0 ? (
                <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                  {t('No products or services found under this filter.', 'यस फिल्टरमा कुनै वस्तु वा सेवा भेटिएन।')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {visibleOfferings.map((item) => {
                    const isSelected = selectedOfferingForInquiry?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`bg-white border-2 rounded-2xl shadow-md hover:shadow-xl transition-all overflow-hidden flex flex-col justify-between ${
                          isSelected ? 'border-[#EA580C] ring-2 ring-[#EA580C]/30' : 'border-slate-200 hover:border-[#2385D1]'
                        }`}
                      >
                        <div className="aspect-[16/10] bg-[#0B2D6B] overflow-hidden">
                          <SafeImage
                            src={
                              getSafeUrl(item.imageUrl || detailBusiness.coverImageUrl) || DEFAULT_STORE_IMG
                            }
                            alt={item.titleEn}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-extrabold text-slate-600 flex items-center gap-1.5">
                              {item.offeringType === 'service' ? (
                                <Wrench className="w-3.5 h-3.5 text-[#EA580C]" />
                              ) : (
                                <Package className="w-3.5 h-3.5 text-[#159447]" />
                              )}
                              <span className="uppercase tracking-wide">{item.offeringType}</span>
                              <span>·</span>
                              <span className="text-[#159447]">{item.stockOrAvailability}</span>
                            </div>
                            <h3 className="font-display font-black text-base text-[#0B2D6B] mt-1">
                              {t(item.titleEn, item.titleNe)}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                              {t(item.descriptionEn, item.descriptionNe)}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                            <div>
                              <div className="font-mono-tabular font-black text-base text-[#EA580C]">
                                NPR {item.priceNpr.toLocaleString()}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {item.unitLabel}
                                {item.originalPriceNpr > item.priceNpr && (
                                  <span className="ml-1.5 line-through text-slate-400">
                                    NPR {item.originalPriceNpr.toLocaleString()}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOfferingForInquiry(item);
                                setConfirmedRef('');
                              }}
                              className="px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-xs shadow-sm transition-colors"
                            >
                              {item.offeringType === 'service'
                                ? t('Book Now Service', 'सेवा बुक गर्नुहोस्')
                                : t('Order / Inquire', 'अर्डर / सोधपुछ')}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Direct Order / Inquiry Sidebar Form */}
            <div className="lg:col-span-4 bg-white border-2 border-slate-200 rounded-2xl shadow-md p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
              <div>
                <h3 className="font-display font-black text-lg text-[#0B2D6B]">
                  {t('Send Order or Service Inquiry', 'अर्डर वा सेवा अनुरोध पठाउनुहोस्')}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t(
                    'Connect directly with the business owner — instant confirmation reference.',
                    'व्यवसाय धनीसँग सिधै सम्पर्क गरी अर्डर वा सेवा बुक गर्नुहोस्।'
                  )}
                </p>
              </div>

              {selectedOfferingForInquiry && (
                <div className="p-3 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-start justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#9A3412]">
                      {t(selectedOfferingForInquiry.titleEn, selectedOfferingForInquiry.titleNe)}
                    </div>
                    <div className="text-[#EA580C] font-mono-tabular font-semibold">
                      NPR {selectedOfferingForInquiry.priceNpr.toLocaleString()} / {selectedOfferingForInquiry.unitLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOfferingForInquiry(null)}
                    className="text-slate-500 hover:text-slate-800"
                    aria-label="Clear selected item"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {confirmedRef && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
                  <div className="font-bold inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#159447]" />
                    <span>{t('Inquiry Sent Successfully!', 'अनुरोध सफलतापूर्वक पठाइयो!')}</span>
                  </div>
                  <div>
                    Reference No: <strong className="font-mono-tabular">{confirmedRef}</strong>
                  </div>
                </div>
              )}

              {inqError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {inqError}
                </div>
              )}

              <form onSubmit={(e) => handleInquirySubmit(e, detailBusiness.id)} className="space-y-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Your Full Name *', 'तपाईंको नाम *')}
                  </label>
                  <input
                    type="text"
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Phone Number *', 'फोन नम्बर *')}
                    </label>
                    <input
                      type="text"
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                      {t('Quantity', 'परिमाण')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={inqQty}
                      onChange={(e) => setInqQty(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg font-mono-tabular"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Delivery / Service Address', 'डेलिभरी वा सेवा ठेगाना')}
                  </label>
                  <input
                    type="text"
                    value={inqAddress}
                    onChange={(e) => setInqAddress(e.target.value)}
                    placeholder="Tole, Municipality, District"
                    className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#0B2D6B] mb-1">
                    {t('Message / Requirement Details', 'सन्देश / आवश्यकता विवरण')}
                  </label>
                  <textarea
                    rows={3}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Preferred time, product notes, or question..."
                    className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingInq}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm shadow-md transition-colors disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submittingInq
                      ? t('Sending...', 'पठाइँदै...')
                      : t('Submit Request to Business', 'व्यवसायमा अनुरोध पठाउनुहोस्')}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== DIRECTORY & MARKETPLACE VIEW (BLINKIT-INSPIRED HYPERLOCAL APP DESIGN) ====================
  const activeCategoryObj = categorySlug ? getCategoryObj(categorySlug) : null;
  const primaryOwnedBusiness = registeredUserBusinesses[0] || null;

  return (
    <div className="bg-[#F2F7FF] min-h-screen pb-16 text-[#0B224B]">
      <SeoHead
        title={
          activeCategoryObj
            ? `${t(activeCategoryObj.nameEn, activeCategoryObj.nameNe)} · Business Near Me`
            : t('Business Near Me · Shops, Products & Instant Prices Across Nepal', 'नजिकैको व्यवसाय र पसल निर्देशिका')
        }
        description="Browse nearby shops, instant product prices, and verified services across all 77 districts of Nepal."
      />

      {/* Atmospheric Sky Backdrop + High-Contrast Glossy Gradient Action Buttons & Clean White Filter Card */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#BFE4FF] via-[#E5F3FF] to-[#F2F7FF] border-b border-[#D2E6FA]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/45 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
          {/* Large Glossy Pill-Rounded Gradient Buttons (Responsive 1-col mobile, multi-col desktop) */}
          <div
            className={`grid grid-cols-1 gap-3.5 ${
              primaryOwnedBusiness ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
            }`}
          >
            {primaryOwnedBusiness && (
              <Link
                to={`/business-near-me/${primaryOwnedBusiness.slug}`}
                className="min-h-[60px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0088FF] via-[#0070F3] to-[#0055D4] hover:brightness-105 text-white font-extrabold text-base sm:text-lg shadow-[0_8px_22px_rgba(0,102,255,0.28)] border-2 border-white/70 transition-all"
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5 text-white" aria-hidden="true" />
                  </span>
                  <span className="truncate">{t('Your Business Profile', 'तपाईंको व्यवसाय प्रोफाइल')}</span>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </Link>
            )}

            <Link
              to="/bookings"
              className="min-h-[60px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0057E7] via-[#0A74FF] to-[#1D8FFF] hover:brightness-105 text-white font-extrabold text-base sm:text-lg shadow-[0_8px_22px_rgba(0,102,255,0.3)] border-2 border-white/70 transition-all"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-5 h-5 text-white" aria-hidden="true" />
                </span>
                <span className="truncate">{t('Local Services', 'स्थानीय सेवाहरू')}</span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </Link>

            <Link
              to="/business-near-me/register"
              className="min-h-[60px] inline-flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-[#18C934] via-[#13B32B] to-[#0C9621] hover:brightness-105 text-white font-extrabold text-base sm:text-lg shadow-[0_8px_22px_rgba(21,184,46,0.3)] border-2 border-white/70 transition-all"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
                  <Plus className="w-5 h-5 text-white" aria-hidden="true" />
                </span>
                <span className="truncate">{t('Register Business & Products', 'व्यवसाय र सामान दर्ता')}</span>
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
                    ? t('Finding GPS...', 'खोज्दै...')
                    : t('Sort Near Me (GPS)', 'नजिकैको क्रम (GPS)')}
                </span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {gpsMessage && (
            <div className="px-4 py-2.5 rounded-2xl bg-[#0B2D6B] text-sm text-white font-bold shadow-sm">
              {gpsMessage}
            </div>
          )}

          {/* Crisp White Search & Filter Card */}
          <div className="bg-white/95 rounded-3xl shadow-[0_12px_32px_rgba(11,45,107,0.09)] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 text-[#0B224B] border border-[#D4E6FA]">
            <div className="md:col-span-5 relative flex items-center">
              <Search className="w-5 h-5 text-[#0B224B] absolute left-4 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  'Search groceries, electronics, repairs...',
                  'पसल, सामान, सेवा वा मूल्य खोज्नुहोस्...'
                )}
                className="w-full min-h-[52px] pl-12 pr-4 py-3 text-base bg-[#F7FAFF] border border-[#DCE9F9] focus:border-[#0066FF] focus:bg-white focus:outline-none rounded-2xl font-semibold text-[#0B224B] placeholder:text-[#5B708B]"
              />
            </div>

            <div className="md:col-span-3 relative flex items-center">
              <Landmark className="w-5 h-5 text-[#0B224B] absolute left-4 pointer-events-none" aria-hidden="true" />
              <select
                value={selectedProvinceId}
                onChange={(e) => {
                  setSelectedProvinceId(e.target.value);
                  setSelectedDistrictId('');
                }}
                className="w-full min-h-[52px] pl-12 pr-4 py-3 text-base bg-[#F7FAFF] border border-[#DCE9F9] focus:border-[#0066FF] focus:bg-white focus:outline-none rounded-2xl font-bold text-[#0B224B]"
              >
                <option value="">{t('All 7 Provinces', 'सबै ७ प्रदेश')}</option>
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {t(p.nameEn, p.nameNe)}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 relative flex items-center">
              <MapPin className="w-5 h-5 text-[#0B224B] absolute left-3.5 pointer-events-none" aria-hidden="true" />
              <select
                value={selectedDistrictId}
                onChange={(e) => setSelectedDistrictId(e.target.value)}
                className="w-full min-h-[52px] pl-10 pr-3 py-3 text-base bg-[#F7FAFF] border border-[#DCE9F9] focus:border-[#0066FF] focus:bg-white focus:outline-none rounded-2xl font-bold text-[#0B224B]"
              >
                <option value="">{t('All Districts', 'सबै जिल्ला')}</option>
                {activeDistrictChoices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {t(d.nameEn, d.nameNe)}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 relative flex items-center">
              <LayoutGrid className="w-5 h-5 text-[#0B224B] absolute left-3.5 pointer-events-none" aria-hidden="true" />
              <select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value as 'all' | 'delivery' | 'home')}
                className="w-full min-h-[52px] pl-10 pr-3 py-3 text-base bg-[#F7FAFF] border border-[#DCE9F9] focus:border-[#0066FF] focus:bg-white focus:outline-none rounded-2xl font-bold text-[#0B224B]"
              >
                <option value="all">{t('Any Service', 'सबै सेवा')}</option>
                <option value="delivery">{t('Delivery', 'डेलिभरी')}</option>
                <option value="home">{t('Home Visit', 'घरमै सेवा')}</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 space-y-9">
        {showBuilder && (
          <div className="scroll-mt-24">
            <MyBusinessManager startWithCreateForm={true} />
          </div>
        )}

        {/* Blinkit-Style Visual Category Tiles Strip */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B] tracking-tight">
              {activeCategoryObj
                ? t(activeCategoryObj.nameEn, activeCategoryObj.nameNe)
                : t('Shop & Book by Category', 'श्रेणी अनुसार सामान र सेवा छान्नुहोस्')}
            </h1>
            {categorySlug && (
              <Link
                to="/business-near-me"
                className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm sm:text-base font-black shadow-sm transition-colors"
              >
                {t('All Categories', 'सबै श्रेणी')}
              </Link>
            )}
          </div>

          <div className="flex items-stretch gap-3 overflow-x-auto pb-3 [scrollbar-width:thin]">
            <button
              type="button"
              onClick={() => navigate('/business-near-me')}
              className={`w-36 sm:w-40 shrink-0 rounded-2xl border-2 overflow-hidden flex flex-col justify-between text-left shadow-sm transition-all ${
                !categorySlug
                  ? 'border-[#0B2D6B] bg-[#0B2D6B] text-[#FACC15] shadow-md scale-[1.01]'
                  : 'border-slate-200 bg-white text-[#0B2D6B] hover:border-[#2385D1]'
              }`}
            >
              <div className="h-24 w-full bg-gradient-to-br from-[#134E9B] to-[#159447] flex items-center justify-center">
                <Store className="w-10 h-10 text-[#FACC15]" aria-hidden="true" />
              </div>
              <div className="p-3">
                <div className="font-display font-black text-sm sm:text-base leading-tight">
                  {t('All Shops', 'सबै पसल')}
                </div>
                <div className="text-xs font-bold opacity-85 mt-0.5">
                  {localBusinesses.length} {t('listed', 'दर्ता')}
                </div>
              </div>
            </button>

            {businessCategories.map((cat) => {
              const count = localBusinesses.filter((b) => b.categorySlug === cat.slug).length;
              const active = categorySlug === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => navigate(`/business-near-me/category/${cat.slug}`)}
                  className={`w-36 sm:w-40 shrink-0 rounded-2xl border-2 overflow-hidden flex flex-col justify-between text-left shadow-sm transition-all ${
                    active
                      ? 'border-[#EA580C] bg-[#EA580C] text-white shadow-md scale-[1.01]'
                      : 'border-slate-200 bg-white text-[#0B2D6B] hover:border-[#2385D1]'
                  }`}
                >
                  <div className="h-24 w-full bg-[#0B2D6B] overflow-hidden">
                    <SafeImage
                      src={getSafeUrl(cat.imageUrl) || DEFAULT_STORE_IMG}
                      alt={t(cat.nameEn, cat.nameNe)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <div className="font-display font-black text-sm sm:text-base leading-tight line-clamp-2">
                      {t(cat.nameEn, cat.nameNe)}
                    </div>
                    <div className="text-xs font-bold opacity-85 mt-0.5">
                      {count} {t('shops', 'पसल')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Blinkit-Style Instant Products & Prices Showcase */}
        {matchingOfferings.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B]">
                {t('Featured Products & Instant Prices', 'तुरुन्त अर्डर र प्रत्यक्ष मूल्य सूची')}
              </h2>
              <span className="px-3.5 py-1.5 rounded-xl bg-[#E8F5EE] border border-[#159447]/30 text-sm font-black text-[#159447]">
                {matchingOfferings.length} {t('items available', 'सामान उपलब्ध')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {matchingOfferings.slice(0, 12).map((item) => {
                const parentBiz = localBusinesses.find((b) => b.id === item.businessId);
                if (!parentBiz) return null;
                return (
                  <div
                    key={item.id}
                    className="bg-white border-2 border-slate-200 hover:border-[#159447] rounded-3xl shadow-md hover:shadow-xl transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <Link to={`/business-near-me/${parentBiz.slug}`} className="block">
                      <div className="h-52 sm:h-56 bg-[#0B2D6B] overflow-hidden relative">
                        <SafeImage
                          src={getSafeUrl(item.imageUrl || parentBiz.coverImageUrl) || DEFAULT_STORE_IMG}
                          alt={item.titleEn}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                        {parentBiz.deliveryAvailable && (
                          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#159447] text-white text-xs font-black shadow-md">
                            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Fast Delivery', 'छिटो डेलिभरी')}</span>
                          </span>
                        )}
                      </div>
                      <div className="p-4 space-y-1.5">
                        <div className="text-xs sm:text-sm font-bold text-[#159447] truncate">
                          {t(parentBiz.businessNameEn, parentBiz.businessNameNe)}
                        </div>
                        <h3 className="font-display font-black text-lg sm:text-xl text-[#0B2D6B] line-clamp-2 leading-snug">
                          {t(item.titleEn, item.titleNe)}
                        </h3>
                        <div className="text-xs sm:text-sm font-semibold text-slate-500">
                          {item.unitLabel}
                        </div>
                      </div>
                    </Link>

                    <div className="px-4 py-3.5 bg-[#F8FAFC] border-t border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono-tabular font-black text-lg sm:text-xl text-[#EA580C]">
                          NPR {item.priceNpr.toLocaleString()}
                        </div>
                        {item.originalPriceNpr > item.priceNpr && (
                          <div className="font-mono-tabular text-xs line-through text-slate-400">
                            NPR {item.originalPriceNpr.toLocaleString()}
                          </div>
                        )}
                      </div>
                      <Link
                        to={`/business-near-me/${parentBiz.slug}`}
                        className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-sm sm:text-base shadow-sm transition-all"
                      >
                        <span>
                          {item.offeringType === 'service'
                            ? t('Book Now Service', 'सेवा बुक')
                            : t('Order', 'अर्डर')}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Storefronts Grid with Enlarged Photos, Larger Typography & Justified Colorful Buttons */}
        <section className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-black text-2xl sm:text-3xl text-[#0B2D6B]">
              {t('Local Shops & Service Centers', 'नजिकैका पसल तथा सेवा केन्द्रहरू')}
            </h2>
            <span className="px-3.5 py-1.5 rounded-xl bg-[#0B2D6B] text-[#FACC15] text-sm font-black">
              {enrichedBusinesses.length} {t('Businesses', 'व्यवसाय')}
            </span>
          </div>

          {loading && localBusinesses.length === 0 ? (
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-10 text-center text-base font-bold text-slate-600">
              {t('Loading verified businesses across Nepal...', 'नेपालभरका प्रमाणित व्यवसायहरू लोड हुँदैछन्...')}
            </div>
          ) : enrichedBusinesses.length === 0 ? (
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-10 text-center space-y-4 shadow-sm">
              <Store className="w-12 h-12 text-[#EA580C] mx-auto" />
              <div className="font-display font-black text-xl sm:text-2xl text-[#0B2D6B]">
                {t('No matching businesses found in this area yet.', 'यस क्षेत्र वा खोजमा कुनै व्यवसाय भेटिएन।')}
              </div>
              <Link
                to="/business-near-me/register"
                className="inline-flex items-center gap-2 min-h-[52px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#D97706] text-white font-black text-base shadow-lg transition-all"
              >
                <Plus className="w-5 h-5" />
                <span>{t('Add Your Business Now', 'अहिले व्यवसाय थप्नुहोस्')}</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrichedBusinesses.map(({ biz, distanceKm }) => {
                const cat = getCategoryObj(biz.categorySlug);
                const distName = getDistrictLabel(biz.districtId);
                const bizItems = businessOfferings.filter((o) => o.businessId === biz.id);
                const previewItems = bizItems.slice(0, 3);

                return (
                  <div
                    key={biz.id}
                    className="bg-white border-2 border-slate-200 hover:border-[#2385D1] rounded-3xl shadow-md hover:shadow-2xl transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <Link
                        to={`/business-near-me/${biz.slug}`}
                        className="block h-60 sm:h-64 bg-[#0B2D6B] overflow-hidden relative"
                      >
                        <SafeImage
                          src={getSafeUrl(biz.coverImageUrl || biz.logoUrl) || DEFAULT_STORE_IMG}
                          alt={biz.businessNameEn}
                          className="w-full h-full object-cover hover:scale-[1.04] transition-transform duration-300"
                        />
                        {biz.isVerified && (
                          <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#159447] text-white text-xs sm:text-sm font-black shadow-md">
                            <BadgeCheck className="w-4 h-4" />
                            <span>{t('Verified', 'प्रमाणित')}</span>
                          </span>
                        )}
                      </Link>

                      <div className="p-5 space-y-3">
                        <div className="text-xs sm:text-sm font-black flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-[#EA580C]">
                            {cat ? t(cat.nameEn, cat.nameNe) : biz.categorySlug}
                          </span>
                          {distName && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="text-slate-700">{distName}</span>
                            </>
                          )}
                          {distanceKm !== null && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="font-mono-tabular text-[#2385D1]">
                                {distanceKm.toFixed(1)} km
                              </span>
                            </>
                          )}
                        </div>

                        <div>
                          <Link
                            to={`/business-near-me/${biz.slug}`}
                            className="font-display font-black text-xl sm:text-2xl text-[#0B2D6B] hover:text-[#EA580C] leading-snug block"
                          >
                            {t(biz.businessNameEn, biz.businessNameNe)}
                          </Link>
                          {(biz.taglineEn || biz.taglineNe) && (
                            <p className="text-sm sm:text-base text-slate-600 mt-1 line-clamp-2">
                              {t(biz.taglineEn, biz.taglineNe)}
                            </p>
                          )}
                        </div>

                        <div className="text-sm text-slate-600 space-y-1.5">
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                            <span className="line-clamp-1 font-semibold">
                              {biz.streetAddress}
                              {biz.municipalityName ? `, ${biz.municipalityName}` : ''}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-600">
                            {biz.deliveryAvailable && (
                              <span className="inline-flex items-center gap-1 text-[#159447] font-black">
                                <Truck className="w-4 h-4" />
                                {t('Delivery', 'डेलिभरी')}
                              </span>
                            )}
                            {biz.homeServiceAvailable && (
                              <span className="inline-flex items-center gap-1 text-[#2385D1] font-black">
                                <Wrench className="w-4 h-4" />
                                {t('Home Service', 'घरमै सेवा')}
                              </span>
                            )}
                            <span className="font-semibold">{biz.openingHours}</span>
                          </div>
                        </div>

                        {previewItems.length > 0 && (
                          <div className="pt-3 border-t border-slate-200 space-y-2">
                            <div className="text-xs font-black uppercase tracking-wider text-[#EA580C]">
                              {t('Top Prices Inside', 'उपलब्ध मुख्य मूल्यहरू')}
                            </div>
                            {previewItems.map((it) => (
                              <div
                                key={it.id}
                                className="flex items-center justify-between gap-2 text-sm"
                              >
                                <span className="text-[#102A43] font-bold truncate">
                                  {t(it.titleEn, it.titleNe)}
                                </span>
                                <span className="font-mono-tabular font-black text-[#0B2D6B] shrink-0">
                                  NPR {it.priceNpr.toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Justified Dual Action Buttons */}
                    <div className="p-4 bg-[#F8FAFC] border-t border-slate-200 grid grid-cols-2 gap-3">
                      <a
                        href={`tel:${biz.phone.replace(/[^\d+]/g, '')}`}
                        className="min-h-[48px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl bg-gradient-to-r from-[#159447] to-[#0D9488] hover:from-[#117A3B] hover:to-[#0F766E] text-white font-black text-sm sm:text-base shadow-md transition-all"
                      >
                        <Phone className="w-4 h-4 shrink-0" />
                        <span>{t('Call Shop', 'फोन')}</span>
                      </a>
                      <Link
                        to={`/business-near-me/${biz.slug}`}
                        className="min-h-[48px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl bg-gradient-to-r from-[#0B2D6B] to-[#1D4ED8] hover:from-[#082252] hover:to-[#1E40AF] text-[#FACC15] font-black text-sm sm:text-base shadow-md transition-all"
                      >
                        <span className="truncate">
                          {t(`View (${bizItems.length})`, `हेर्नुहोस् (${bizItems.length})`)}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
