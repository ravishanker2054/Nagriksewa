import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Globe,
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
  const { profile, authFetch } = useAuth();
  const { t, lang } = useLanguage();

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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        </div>
      );
    }

    if (!detailBusiness) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
          <Store className="w-12 h-12 text-[#EA580C] mx-auto" />
          <h1 className="font-display font-bold text-2xl text-[#102A43]">
            {t('Business Storefront Not Found', 'व्यवसाय भेटिएन')}
          </h1>
          <Link
            to="/business-near-me"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#102A43] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('Back to Business Near Me', 'निर्देशिकामा फर्कनुहोस्')}</span>
          </Link>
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
      <div className="bg-[#F5F8FC] min-h-screen pb-16">
        <SeoHead
          title={`${t(detailBusiness.businessNameEn, detailBusiness.businessNameNe)} · Business Near Me`}
          description={detailBusiness.taglineEn || detailBusiness.descriptionEn}
        />

        {/* Breadcrumb Strip */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <Link to="/business-near-me" className="hover:text-[#EA580C] font-semibold inline-flex items-center gap-1">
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
              <span className="font-semibold text-[#102A43] truncate">
                {t(detailBusiness.businessNameEn, detailBusiness.businessNameNe)}
              </span>
            </div>
            <Link
              to="/business-near-me?create=1"
              className="inline-flex items-center gap-1 text-[#EA580C] font-bold hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('List Your Business', 'आफ्नो व्यवसाय थप्नुहोस्')}</span>
            </Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
          {/* Storefront Hero Card */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[300px] bg-slate-100 relative">
                <SafeImage
                  src={getSafeUrl(detailBusiness.coverImageUrl || detailBusiness.logoUrl) || DEFAULT_STORE_IMG}
                  alt={detailBusiness.businessNameEn}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold">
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

                  <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#102A43] leading-tight">
                    {t(detailBusiness.businessNameEn, detailBusiness.businessNameNe)}
                  </h1>

                  {(detailBusiness.taglineEn || detailBusiness.taglineNe) && (
                    <p className="text-sm sm:text-base font-medium text-[#2385D1]">
                      {t(detailBusiness.taglineEn, detailBusiness.taglineNe)}
                    </p>
                  )}

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {t(detailBusiness.descriptionEn, detailBusiness.descriptionNe)}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-100 text-xs text-slate-700">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-[#102A43]">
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
                      <div className="font-semibold text-[#102A43]">{detailBusiness.openingHours}</div>
                      <div className="text-slate-500">
                        {detailBusiness.deliveryAvailable ? t('Local Delivery Available', 'डेलिभरी उपलब्ध') : t('Store Pickup', 'पसलमै सेवा')}
                        {detailBusiness.homeServiceAvailable ? ` · ${t('Home Service Available', 'घरमै सेवा उपलब्ध')}` : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <a
                    href={`tel:${detailBusiness.phone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs sm:text-sm font-bold"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{detailBusiness.phone}</span>
                  </a>
                  {detailBusiness.whatsapp && (
                    <a
                      href={`https://wa.me/${detailBusiness.whatsapp.replace(/[^\d]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs sm:text-sm font-semibold"
                    >
                      <MessageCircle className="w-4 h-4 text-[#68D391]" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {detailBusiness.email && (
                    <a
                      href={`mailto:${detailBusiness.email}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#F5F8FC] border border-slate-200 text-[#102A43] text-xs font-semibold"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#2385D1]" />
                      <span>{detailBusiness.email}</span>
                    </a>
                  )}
                  {getSafeUrl(detailBusiness.website) && (
                    <a
                      href={getSafeUrl(detailBusiness.website)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#F5F8FC] border border-slate-200 text-[#102A43] text-xs font-semibold"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#EA580C]" />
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
                  <h2 className="font-display font-bold text-xl text-[#102A43]">
                    {t('Products & Services Price Catalog', 'उत्पादन तथा सेवाको मूल्य सूची')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {detailOfferings.length} {t('items offered directly by this business', 'वटा सेवा र सामान उपलब्ध छन्')}
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold">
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
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        detailTab === tb.key ? 'bg-[#102A43] text-white' : 'text-slate-600 hover:text-[#102A43]'
                      }`}
                    >
                      {tb.label}
                    </button>
                  ))}
                </div>
              </div>

              {visibleOfferings.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                  {t('No products or services found under this filter.', 'यस फिल्टरमा कुनै वस्तु वा सेवा भेटिएन।')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {visibleOfferings.map((item) => {
                    const isSelected = selectedOfferingForInquiry?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-all ${
                          isSelected ? 'border-[#EA580C] ring-2 ring-[#EA580C]/20' : 'border-slate-200 hover:border-[#EA580C]'
                        }`}
                      >
                        <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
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
                            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                              {item.offeringType === 'service' ? (
                                <Wrench className="w-3.5 h-3.5 text-[#2385D1]" />
                              ) : (
                                <Package className="w-3.5 h-3.5 text-[#159447]" />
                              )}
                              <span className="uppercase tracking-wide">{item.offeringType}</span>
                              <span>·</span>
                              <span className="text-[#159447]">{item.stockOrAvailability}</span>
                            </div>
                            <h3 className="font-display font-bold text-base text-[#102A43] mt-1">
                              {t(item.titleEn, item.titleNe)}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                              {t(item.descriptionEn, item.descriptionNe)}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                            <div>
                              <div className="font-mono-tabular font-bold text-base text-[#EA580C]">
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
                              className="px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-bold transition-colors"
                            >
                              {t('Book / Inquire', 'अर्डर / सोधपुछ')}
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
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
              <div>
                <h3 className="font-display font-bold text-lg text-[#102A43]">
                  {t('Send Order or Service Inquiry', 'अर्डर वा सेवा अनुरोध पठाउनुहोस्')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Your Full Name *', 'तपाईंको नाम *')}
                  </label>
                  <input
                    type="text"
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Phone Number *', 'फोन नम्बर *')}
                    </label>
                    <input
                      type="text"
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t('Quantity', 'परिमाण')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={inqQty}
                      onChange={(e) => setInqQty(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono-tabular"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Delivery / Service Address', 'डेलिभरी वा सेवा ठेगाना')}
                  </label>
                  <input
                    type="text"
                    value={inqAddress}
                    onChange={(e) => setInqAddress(e.target.value)}
                    placeholder="Tole, Municipality, District"
                    className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Message / Requirement Details', 'सन्देश / आवश्यकता विवरण')}
                  </label>
                  <textarea
                    rows={3}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Preferred time, product notes, or question..."
                    className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingInq}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-sm font-bold shadow-sm transition-colors"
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

  // ==================== DIRECTORY & MARKETPLACE VIEW ====================
  const activeCategoryObj = categorySlug ? getCategoryObj(categorySlug) : null;

  return (
    <div className="bg-[#F5F8FC] min-h-screen pb-16">
      <SeoHead
        title={
          activeCategoryObj
            ? `${t(activeCategoryObj.nameEn, activeCategoryObj.nameNe)} · Business Near Me`
            : t('Business Near Me · Local Businesses, Services & Products Across Nepal', 'नजिकैको व्यवसाय निर्देशिका')
        }
        description="Find local shops, workshops, clinics, cafes, service providers, and prices near you across all 77 districts of Nepal or create your own free business storefront."
      />

      {/* Commercial Top Banner */}
      <section className="bg-gradient-to-br from-[#102A43] via-[#1B3B5A] to-[#0F2942] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Store className="w-4 h-4" aria-hidden="true" />
                <span>
                  {t(
                    'Business Near Me · 14+ Categories · All 77 Districts',
                    'नजिकैको व्यवसाय · १४+ श्रेणी · ७७ जिल्लाभरि'
                  )}
                </span>
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-4xl tracking-tight leading-tight">
                {activeCategoryObj
                  ? t(activeCategoryObj.nameEn, activeCategoryObj.nameNe)
                  : t(
                      'Find Trusted Local Businesses, Products & Prices Near You',
                      'तपाईंको नजिकैका विश्वसनीय व्यवसाय, सामान र सेवाको मूल्य खोज्नुहोस्'
                    )}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {activeCategoryObj
                  ? t(activeCategoryObj.descriptionEn, activeCategoryObj.descriptionNe)
                  : t(
                      'Compare real local shop prices, book nearby repair technicians, order groceries, or create your own free business storefront and start selling to nearby customers.',
                      'स्थानीय पसलको मूल्य तुलना गर्नुहोस्, नजिकैको मर्मत वा सेवा बुक गर्नुहोस्, वा निःशुल्क आफ्नो व्यवसाय प्रोफाइल बनाएर ग्राहकसम्म पुग्नुहोस्।'
                    )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowBuilder((prev) => !prev)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#c2410c] text-white text-sm font-bold shadow-md transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {showBuilder
                    ? t('Close Business Studio', 'व्यवसाय स्टुडियो बन्द गर्नुहोस्')
                    : t('Create / Manage My Business', 'आफ्नो व्यवसाय प्रोफाइल बनाउनुहोस्')}
                </span>
              </button>

              <button
                type="button"
                onClick={handleUseGps}
                disabled={locatingGps}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors"
              >
                <LocateFixed className="w-4 h-4 text-amber-300" />
                <span>
                  {locatingGps
                    ? t('Finding GPS...', 'खोज्दै...')
                    : t('Sort Near Me (GPS)', 'नजिकैको क्रम (GPS)')}
                </span>
              </button>
            </div>
          </div>

          {gpsMessage && (
            <div className="mt-4 text-xs text-amber-200 font-medium">{gpsMessage}</div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Inline Business Builder / Studio Drawer */}
        {showBuilder && (
          <div className="scroll-mt-24">
            <MyBusinessManager startWithCreateForm={true} />
          </div>
        )}

        {/* Categories Strip */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#102A43]">
              {t('Browse by Business Category', 'व्यवसाय श्रेणी अनुसार छान्नुहोस्')}
            </h2>
            {categorySlug && (
              <Link
                to="/business-near-me"
                className="text-xs font-semibold text-[#EA580C] hover:underline"
              >
                {t('Show All Categories', 'सबै श्रेणी देखाउनुहोस्')}
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
            <button
              type="button"
              onClick={() => navigate('/business-near-me')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                !categorySlug
                  ? 'bg-[#102A43] text-white border-[#102A43]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#EA580C]'
              }`}
            >
              {t(`All Categories (${localBusinesses.length})`, `सबै श्रेणी (${localBusinesses.length})`)}
            </button>
            {businessCategories.map((cat) => {
              const count = localBusinesses.filter((b) => b.categorySlug === cat.slug).length;
              const active = categorySlug === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => navigate(`/business-near-me/category/${cat.slug}`)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                    active
                      ? 'bg-[#EA580C] text-white border-[#EA580C]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#EA580C]'
                  }`}
                >
                  {t(cat.nameEn, cat.nameNe)} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Location Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 shadow-xs">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                'Search shop name, product, service (e.g. SSD, Marsi rice, CCTV)...',
                'पसल, सामान वा सेवा खोज्नुहोस्...'
              )}
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedProvinceId}
              onChange={(e) => {
                setSelectedProvinceId(e.target.value);
                setSelectedDistrictId('');
              }}
              className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
            >
              <option value="">{t('All 7 Provinces', 'सबै ७ प्रदेश')}</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.nameEn, p.nameNe)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedDistrictId}
              onChange={(e) => setSelectedDistrictId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
            >
              <option value="">{t('All Districts', 'सबै जिल्ला')}</option>
              {activeDistrictChoices.map((d) => (
                <option key={d.id} value={d.id}>
                  {t(d.nameEn, d.nameNe)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value as 'all' | 'delivery' | 'home')}
              className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 rounded-lg"
            >
              <option value="all">{t('Any Service Mode', 'सबै सेवा')}</option>
              <option value="delivery">{t('Delivery Available', 'डेलिभरी उपलब्ध')}</option>
              <option value="home">{t('Home Service Visit', 'घरमै सेवा')}</option>
            </select>
          </div>
        </div>

        {/* Storefronts Grid */}
        {loading && localBusinesses.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : enrichedBusinesses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <Store className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="font-display font-bold text-lg text-[#102A43]">
              {t('No matching businesses found in this area yet.', 'यस क्षेत्र वा खोजमा कुनै व्यवसाय भेटिएन।')}
            </div>
            <p className="text-sm text-slate-600">
              {t(
                'Be the first business owner in this category or district to list your products & services.',
                'यस श्रेणी वा जिल्लामा पहिलो व्यवसाय प्रोफाइल बनाउनुहोस्।'
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowBuilder(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>{t('Add Your Business Now', 'अहिले व्यवसाय थप्नुहोस्')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {enrichedBusinesses.map(({ biz, distanceKm }) => {
              const cat = getCategoryObj(biz.categorySlug);
              const distName = getDistrictLabel(biz.districtId);
              const bizItems = businessOfferings.filter((o) => o.businessId === biz.id);
              const previewItems = bizItems.slice(0, 3);

              return (
                <div
                  key={biz.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#EA580C] hover:shadow-md transition-all"
                >
                  <div>
                    <Link
                      to={`/business-near-me/${biz.slug}`}
                      className="block aspect-[16/9] bg-slate-100 overflow-hidden relative"
                    >
                      <SafeImage
                        src={getSafeUrl(biz.coverImageUrl || biz.logoUrl) || DEFAULT_STORE_IMG}
                        alt={biz.businessNameEn}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                      />
                    </Link>

                    <div className="p-5 space-y-3">
                      <div className="text-xs font-semibold flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-[#EA580C]">
                          {cat ? t(cat.nameEn, cat.nameNe) : biz.categorySlug}
                        </span>
                        {distName && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600">{distName}</span>
                          </>
                        )}
                        {biz.isVerified && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="inline-flex items-center gap-1 text-[#159447]">
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>{t('Verified', 'प्रमाणित')}</span>
                            </span>
                          </>
                        )}
                        {distanceKm !== null && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="font-mono-tabular text-[#2385D1]">
                              {distanceKm.toFixed(1)} km away
                            </span>
                          </>
                        )}
                      </div>

                      <div>
                        <Link
                          to={`/business-near-me/${biz.slug}`}
                          className="font-display font-bold text-lg text-[#102A43] hover:text-[#EA580C] leading-snug block"
                        >
                          {t(biz.businessNameEn, biz.businessNameNe)}
                        </Link>
                        {(biz.taglineEn || biz.taglineNe) && (
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                            {t(biz.taglineEn, biz.taglineNe)}
                          </p>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 space-y-1">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                          <span className="line-clamp-1">
                            {biz.streetAddress}
                            {biz.municipalityName ? `, ${biz.municipalityName}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500">
                          {biz.deliveryAvailable && (
                            <span className="inline-flex items-center gap-1 text-[#159447] font-medium">
                              <Truck className="w-3 h-3" />
                              {t('Delivery', 'डेलिभरी')}
                            </span>
                          )}
                          {biz.homeServiceAvailable && (
                            <span className="inline-flex items-center gap-1 text-[#2385D1] font-medium">
                              <Wrench className="w-3 h-3" />
                              {t('Home Service', 'घरमै सेवा')}
                            </span>
                          )}
                          <span>{biz.openingHours}</span>
                        </div>
                      </div>

                      {/* Preview of Products & Services Inside Business Card */}
                      {previewItems.length > 0 && (
                        <div className="pt-3 border-t border-slate-100 space-y-1.5">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            {t('Popular Services & Products', 'लोकप्रिय सामान र सेवा')}
                          </div>
                          {previewItems.map((it) => (
                            <div
                              key={it.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="text-slate-700 truncate">
                                {t(it.titleEn, it.titleNe)}
                              </span>
                              <span className="font-mono-tabular font-bold text-[#102A43] shrink-0">
                                NPR {it.priceNpr.toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={`tel:${biz.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#159447] hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{biz.phone}</span>
                    </a>
                    <Link
                      to={`/business-near-me/${biz.slug}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#102A43] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors"
                    >
                      <span>
                        {t(
                          `View ${bizItems.length} Items & Prices`,
                          `${bizItems.length} सेवा र मूल्य हेर्नुहोस्`
                        )}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Direct Products & Services Comparison Strip */}
        {matchingOfferings.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div>
              <h2 className="font-display font-bold text-xl text-[#102A43]">
                {t(
                  'Featured Products & Services Available Near You',
                  'तपाईंको नजिकै उपलब्ध सेवा तथा उत्पादन मूल्यहरू'
                )}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {t(
                  'Direct prices posted by local Nepali businesses — click any item to visit the shop or book.',
                  'स्थानीय व्यवसायहरूले राखेका प्रत्यक्ष मूल्य — अर्डर वा बुकिङ गर्न पसल खोल्नुहोस्।'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {matchingOfferings.slice(0, 12).map((item) => {
                const parentBiz = localBusinesses.find((b) => b.id === item.businessId);
                if (!parentBiz) return null;
                return (
                  <Link
                    key={item.id}
                    to={`/business-near-me/${parentBiz.slug}`}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#EA580C] hover:shadow-sm transition-all"
                  >
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                      <SafeImage
                        src={getSafeUrl(item.imageUrl || parentBiz.coverImageUrl) || DEFAULT_STORE_IMG}
                        alt={item.titleEn}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {t(parentBiz.businessNameEn, parentBiz.businessNameNe)} · {item.offeringType}
                        </div>
                        <div className="font-display font-bold text-sm text-[#102A43] line-clamp-2 mt-0.5">
                          {t(item.titleEn, item.titleNe)}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between gap-2">
                        <span className="font-mono-tabular font-bold text-sm text-[#EA580C]">
                          NPR {item.priceNpr.toLocaleString()}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">{item.unitLabel}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
