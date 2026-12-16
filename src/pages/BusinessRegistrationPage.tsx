import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ExternalLink,
  LocateFixed,
  MapPin,
  Package,
  Phone,
  Plus,
  Store,
  Truck,
  Upload,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData, type LocalBusinessItem } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { getSafeUrl } from '../lib/media';

const SHOWCASE_BANNER_IMG = '/src/assets/images/service_booking_showcase_1797075521094.jpg';
const DEFAULT_BIZ_PHOTO = '/src/assets/images/biz_grocery_mart_nepal_1796644320189.jpg';
const DEFAULT_PRODUCT_PHOTO = '/src/assets/images/biz_hardware_auto_nepal_1796644321421.jpg';

const UNIT_QUICK_PICKS = [
  'Per Item',
  'Per Kg',
  'Per Litre',
  'Per Visit',
  'Per Hour',
  'Per Set',
];

const AVAILABILITY_QUICK_PICKS = [
  'In Stock',
  'Available Today',
  'Order Ahead',
];

export function BusinessRegistrationPage() {
  const { user, profile, loading: authLoading, authFetch } = useAuth();
  const { provinces, districts, businessCategories, refreshData } = useData();
  const { t, lang } = useLanguage();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('mode') === 'product' ? 'product' : 'business';
  const [activeMode, setActiveMode] = useState<'business' | 'product'>(initialMode);

  const [myBusinesses, setMyBusinesses] = useState<LocalBusinessItem[]>([]);
  const [loadingMyBiz, setLoadingMyBiz] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [createdBusinessSlug, setCreatedBusinessSlug] = useState('');
  const [productPublished, setProductPublished] = useState(false);

  const [uploadingField, setUploadingField] = useState<'cover' | 'product' | null>(null);
  const [detectingGeo, setDetectingGeo] = useState(false);
  const [savingBiz, setSavingBiz] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Essential Required Business Profile Fields Only
  const [bizForm, setBizForm] = useState({
    categorySlug: businessCategories[0]?.slug || 'grocery-supermart',
    businessNameEn: '',
    taglineEn: '',
    provinceId: '',
    districtId: '',
    streetAddress: '',
    latitude: '',
    longitude: '',
    phone: '',
    whatsapp: '',
    openingHours: 'Sun–Fri, 07:00–20:00',
    coverImageUrl: '',
    deliveryAvailable: true,
    homeServiceAvailable: false,
  });

  // Essential Required Product / Service Fields Only
  const [selectedBizId, setSelectedBizId] = useState<string>('');
  const [productForm, setProductForm] = useState({
    offeringType: 'product' as 'product' | 'service',
    titleEn: '',
    priceNpr: '',
    unitLabel: 'Per Item',
    stockOrAvailability: 'In Stock',
    descriptionEn: '',
    imageUrl: '',
  });

  useEffect(() => {
    if (profile) {
      setBizForm((prev) => ({
        ...prev,
        provinceId: prev.provinceId || (profile.provinceId ? String(profile.provinceId) : ''),
        districtId: prev.districtId || (profile.districtId ? String(profile.districtId) : ''),
        streetAddress: prev.streetAddress || profile.address || '',
        phone: prev.phone || profile.phone || '',
        whatsapp: prev.whatsapp || profile.phone || '',
      }));
    }
  }, [profile]);

  useEffect(() => {
    if (!bizForm.categorySlug && businessCategories.length > 0) {
      setBizForm((prev) => ({ ...prev, categorySlug: businessCategories[0].slug }));
    }
  }, [businessCategories, bizForm.categorySlug]);

  const loadMyBusinesses = useCallback(async () => {
    if (!user) return;
    setLoadingMyBiz(true);
    try {
      const res = await authFetch('/api/me/businesses');
      if (res.ok) {
        const data = await res.json();
        const list: LocalBusinessItem[] = data.businesses || [];
        setMyBusinesses(list);
        if (list.length > 0) {
          setSelectedBizId((prev) => prev || String(list[0].id));
        }
      }
    } catch {
      // ignore initial load error
    } finally {
      setLoadingMyBiz(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    loadMyBusinesses();
  }, [loadMyBusinesses]);

  const filteredDistricts = useMemo(() => {
    if (!bizForm.provinceId) return districts;
    const pid = Number(bizForm.provinceId);
    return districts.filter((d) => d.provinceId === pid);
  }, [districts, bizForm.provinceId]);

  const selectedBusinessObj = useMemo(
    () => myBusinesses.find((b) => String(b.id) === selectedBizId) || myBusinesses[0] || null,
    [myBusinesses, selectedBizId]
  );

  const handlePhotoUpload = async (file: File | undefined, target: 'cover' | 'product') => {
    if (!file) return;
    setErrorMsg('');
    setUploadingField(target);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/businesses/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Photo upload failed.');
      if (target === 'cover') {
        setBizForm((prev) => ({ ...prev, coverImageUrl: data.imageUrl }));
      } else {
        setProductForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('Unable to upload photo.', 'फोटो अपलोड गर्न सकिएन।'));
    } finally {
      setUploadingField(null);
    }
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg(t('GPS geolocation is unavailable in this browser.', 'यो ब्राउजरमा GPS उपलब्ध छैन।'));
      return;
    }
    setDetectingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBizForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setDetectingGeo(false);
      },
      () => {
        setDetectingGeo(false);
        setErrorMsg(t('Location access denied. Type your street address instead.', 'GPS अनुमति मिलेन। ठेगाना टाइप गर्नुहोस्।'));
      },
      { timeout: 10000 }
    );
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!bizForm.businessNameEn.trim() || !bizForm.phone.trim() || !bizForm.streetAddress.trim()) {
      setErrorMsg(
        t(
          'Please enter Business Name, Phone Number, and Shop Address.',
          'कृपया व्यवसायको नाम, फोन नम्बर र पूरा ठेगाना भर्नुहोस्।'
        )
      );
      return;
    }

    setSavingBiz(true);
    try {
      const nameClean = bizForm.businessNameEn.trim();
      const res = await authFetch('/api/businesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categorySlug: bizForm.categorySlug || 'grocery-supermart',
          businessNameEn: nameClean,
          businessNameNe: nameClean,
          taglineEn: bizForm.taglineEn.trim(),
          taglineNe: bizForm.taglineEn.trim(),
          descriptionEn: bizForm.taglineEn.trim(),
          descriptionNe: bizForm.taglineEn.trim(),
          provinceId: bizForm.provinceId ? Number(bizForm.provinceId) : null,
          districtId: bizForm.districtId ? Number(bizForm.districtId) : null,
          municipalityName: '',
          wardNo: '',
          streetAddress: bizForm.streetAddress.trim(),
          landmark: '',
          latitude: bizForm.latitude.trim(),
          longitude: bizForm.longitude.trim(),
          phone: bizForm.phone.trim(),
          whatsapp: (bizForm.whatsapp || bizForm.phone).trim(),
          email: profile?.email || '',
          website: '',
          openingHours: bizForm.openingHours.trim() || 'Sun–Fri, 07:00–20:00',
          logoUrl: '',
          coverImageUrl: bizForm.coverImageUrl,
          deliveryAvailable: bizForm.deliveryAvailable,
          homeServiceAvailable: bizForm.homeServiceAvailable,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save business profile.');

      const createdBiz: LocalBusinessItem | undefined = data.business;
      if (createdBiz) {
        setMyBusinesses((prev) => [createdBiz, ...prev]);
        setSelectedBizId(String(createdBiz.id));
        setCreatedBusinessSlug(createdBiz.slug);
      }
      await refreshData();
      setSuccessMsg(
        t(
          'Business profile registered! Now upload your product or service photos & prices below.',
          'तपाईंको व्यवसाय दर्ता भयो! अब तल आफ्ना सामान वा सेवाको फोटो र मूल्य राख्नुहोस्।'
        )
      );
      setActiveMode('product');
      setProductPublished(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register business.');
    } finally {
      setSavingBiz(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const targetBiz = selectedBusinessObj;
    if (!targetBiz) {
      setErrorMsg(t('Please register a business profile first.', 'पहिले व्यवसाय प्रोफाइल दर्ता गर्नुहोस्।'));
      setActiveMode('business');
      return;
    }

    const numericPrice = Number(productForm.priceNpr);
    if (!productForm.titleEn.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setErrorMsg(
        t(
          'Please enter Product / Service Name and a valid Price (NPR).',
          'कृपया सामान/सेवाको नाम र सही मूल्य (रु.) लेख्नुहोस्।'
        )
      );
      return;
    }

    setSavingProduct(true);
    try {
      const titleClean = productForm.titleEn.trim();
      const res = await authFetch(`/api/businesses/${targetBiz.id}/offerings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeringType: productForm.offeringType,
          categorySlug: targetBiz.categorySlug,
          titleEn: titleClean,
          titleNe: titleClean,
          descriptionEn: productForm.descriptionEn.trim(),
          descriptionNe: productForm.descriptionEn.trim(),
          priceNpr: Math.round(numericPrice),
          originalPriceNpr: 0,
          unitLabel: productForm.unitLabel.trim() || 'Per Item',
          stockOrAvailability: productForm.stockOrAvailability.trim() || 'In Stock',
          imageUrl: productForm.imageUrl,
          isFeatured: true,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish product.');

      await refreshData();
      setCreatedBusinessSlug(targetBiz.slug);
      setProductPublished(true);
      setSuccessMsg(
        t(
          `"${titleClean}" is now live on ${targetBiz.businessNameEn}!`,
          `"${titleClean}" तपाईंको पसल (${targetBiz.businessNameNe || targetBiz.businessNameEn}) मा प्रकाशित भयो!`
        )
      );
      setProductForm((prev) => ({
        ...prev,
        titleEn: '',
        priceNpr: '',
        descriptionEn: '',
        imageUrl: '',
      }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish product.');
    } finally {
      setSavingProduct(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF2F7] pb-16">
      <SeoHead
        title={t('Register Business & Upload Products · NagrikSewa', 'व्यवसाय र सामान दर्ता · नागरिक सेवा')}
        description="Register your local business profile and upload product or service photos and NPR prices cleanly on NagrikSewa."
      />

      {/* Top Colorful Pictorial Banner */}
      <section className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-b-4 border-[#FACC15]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <Link
            to="/business-near-me"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm mb-5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t('Back to Business Near Me', 'नजिकैको व्यवसायमा फर्कनुहोस्')}</span>
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-2.5">
              <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#FACC15]">
                {t('Storefront Builder · Essential Details Only', 'व्यवसाय र उत्पादन दर्ता केन्द्र · सरल र छिटो')}
              </div>
              <h1 className="font-display font-black text-2xl sm:text-4xl leading-tight">
                {t(
                  'Register Your Business & Upload Products',
                  'तपाईंको व्यवसाय र सामान / सेवा दर्ता गर्नुहोस्'
                )}
              </h1>
              <p className="text-sm sm:text-base font-medium text-slate-200 leading-relaxed">
                {t(
                  'Add your shop photo, location, phone, and upload products or services with clear pictures & NPR prices.',
                  'व्यवसायको फोटो, ठेगाना, फोन र आफ्ना सामान वा सेवाको फोटो तथा मूल्य सजिलै अपलोड गर्नुहोस्।'
                )}
              </p>
            </div>

            <div className="md:col-span-5">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border-2 border-[#FACC15]/80 shadow-2xl bg-[#0B2D6B]">
                <SafeImage
                  src={SHOWCASE_BANNER_IMG}
                  alt={t('Register Business Showcase', 'व्यवसाय दर्ता प्रदर्शनी')}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Registration Area — Strictly Shows Form Only, Nothing Below */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-5 relative z-10 space-y-5">
        {authLoading ? (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-10 text-center text-sm font-bold text-slate-600 shadow-md">
            {t('Checking your session...', 'प्रयोगकर्ता विवरण जाँच हुँदैछ...')}
          </div>
        ) : !user ? (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200">
              <SafeImage
                src={DEFAULT_PRODUCT_PHOTO}
                alt={t('Local Nepali Market Products', 'नेपाली स्थानीय बजार')}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 space-y-4">
              <div className="text-xs font-black uppercase tracking-wider text-[#EA580C]">
                {t('Sign In Required to Publish Storefront', 'दर्ता गर्न लगइन आवश्यक छ')}
              </div>
              <h2 className="font-display font-black text-2xl text-[#0B2D6B]">
                {t('Sign In or Create a Free Account', 'निःशुल्क खाता बनाउनुहोस् वा लगइन गर्नुहोस्')}
              </h2>
              <p className="text-sm font-medium text-slate-600">
                {t(
                  'Sign in once to publish your shop profile and upload unlimited product & service photos with NPR prices.',
                  'एक पटक लगइन गरी आफ्नो पसल र सामान वा सेवाको फोटो सहित मूल्य अपलोड गर्नुहोस्।'
                )}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm sm:text-base shadow-md transition-colors"
                >
                  <span>{t('Sign In Now', 'लगइन गर्नुहोस्')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-black text-sm sm:text-base shadow-md transition-colors"
                >
                  <span>{t('Create Free Account', 'नयाँ खाता खोल्नुहोस्')}</span>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 sm:p-8 shadow-2xl space-y-6">
            {/* Two Mode Switcher Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => {
                  setActiveMode('business');
                  setErrorMsg('');
                  setProductPublished(false);
                }}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3.5 ${
                  activeMode === 'business'
                    ? 'bg-[#0B2D6B] text-white border-[#0B2D6B] shadow-lg'
                    : 'bg-[#F5F8FC] hover:bg-slate-100 text-[#0B2D6B] border-slate-200'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    activeMode === 'business' ? 'bg-[#FACC15] text-[#111827]' : 'bg-[#EA580C] text-white'
                  }`}
                >
                  <Store className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <div className={`text-xs font-extrabold uppercase tracking-wider ${activeMode === 'business' ? 'text-[#FACC15]' : 'text-[#EA580C]'}`}>
                    {t('Step 1 · Store Profile', 'चरण १ · पसल दर्ता')}
                  </div>
                  <div className="font-display font-black text-base sm:text-lg leading-tight">
                    {t('Register Business Details', 'व्यवसाय विवरण दर्ता')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMode('product');
                  setErrorMsg('');
                }}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3.5 ${
                  activeMode === 'product'
                    ? 'bg-[#159447] text-white border-[#159447] shadow-lg'
                    : 'bg-[#F5F8FC] hover:bg-slate-100 text-[#0B2D6B] border-slate-200'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    activeMode === 'product' ? 'bg-white/20 text-white' : 'bg-[#159447] text-white'
                  }`}
                >
                  <Package className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <div className={`text-xs font-extrabold uppercase tracking-wider ${activeMode === 'product' ? 'text-emerald-100' : 'text-[#159447]'}`}>
                    {t('Step 2 · Catalog Item', 'चरण २ · सामान / सेवा')}
                  </div>
                  <div className="font-display font-black text-base sm:text-lg leading-tight">
                    {t('Upload Product / Service', 'सामान वा सेवा अपलोड')}
                  </div>
                </div>
              </button>
            </div>

            {errorMsg && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
                <div className="flex items-center gap-2 text-sm sm:text-base font-bold">
                  <CheckCircle2 className="w-5 h-5 text-[#159447] shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
                {productPublished && createdBusinessSlug && (
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProductPublished(false);
                        setSuccessMsg('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-xs sm:text-sm transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t('Upload Another Product', 'अर्को सामान थप्नुहोस्')}</span>
                    </button>
                    <Link
                      to={`/business-near-me/${createdBusinessSlug}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-black text-xs sm:text-sm transition-colors"
                    >
                      <span>{t('View My Live Storefront', 'मेरो पसल हेर्नुहोस्')}</span>
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/business-near-me"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 text-[#0B2D6B] font-bold text-xs sm:text-sm transition-colors"
                    >
                      <span>{t('Back to Business Near Me', 'निर्देशिकामा जानुहोस्')}</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* MODE 1: ESSENTIAL BUSINESS PROFILE REGISTRATION FORM ONLY */}
            {activeMode === 'business' && (
              <form onSubmit={handleSaveBusiness} className="space-y-6">
                {/* Large Pictorial Shop Photo Upload Card */}
                <div className="bg-gradient-to-r from-[#EEF2F7] to-[#E6F4EA] border-2 border-dashed border-[#2385D1] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 aspect-[16/10] rounded-xl overflow-hidden bg-white border-2 border-white shadow-md">
                    <SafeImage
                      src={getSafeUrl(bizForm.coverImageUrl) || DEFAULT_BIZ_PHOTO}
                      alt={t('Business Cover Preview', 'व्यवसाय फोटो पूर्वावलोकन')}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 space-y-2.5">
                    <div className="text-xs font-black uppercase tracking-wider text-[#0B2D6B]">
                      {t('Shop / Business Banner Photo', 'पसल वा व्यवसायको मुख्य फोटो')}
                    </div>
                    <p className="text-sm font-semibold text-slate-700">
                      {t(
                        'Upload a bright photo of your shopfront, signboard, or work so nearby customers spot you immediately.',
                        'ग्राहकले सजिलै चिन्न सक्ने गरी पसलको बाहिरी वा भित्री फोटो राख्नुहोस्।'
                      )}
                    </p>
                    <label className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-black text-sm cursor-pointer shadow-md transition-colors">
                      <Camera className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                      <span>
                        {uploadingField === 'cover'
                          ? t('Uploading Photo...', 'फोटो अपलोड हुँदैछ...')
                          : bizForm.coverImageUrl
                            ? t('Change Shop Photo', 'फोटो परिवर्तन गर्नुहोस्')
                            : t('Upload Shop Photo', 'पसलको फोटो अपलोड गर्नुहोस्')}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingField === 'cover'}
                        onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'cover')}
                      />
                    </label>
                  </div>
                </div>

                {/* Essential Required Business Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                      {t('Business / Shop Name *', 'व्यवसाय वा पसलको नाम *')}
                    </label>
                    <input
                      type="text"
                      value={bizForm.businessNameEn}
                      onChange={(e) => setBizForm((p) => ({ ...p, businessNameEn: e.target.value }))}
                      placeholder={t('e.g. Krishna Dairy Udhyog / Hamro Fresh Mart', 'उदा. कृष्ण डेरी उद्योग / हाम्रो मार्ट')}
                      className="w-full px-4 py-3 text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                      {t('Business Category *', 'व्यवसायको श्रेणी *')}
                    </label>
                    <select
                      value={bizForm.categorySlug}
                      onChange={(e) => setBizForm((p) => ({ ...p, categorySlug: e.target.value }))}
                      className="w-full px-4 py-3 text-sm sm:text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                    >
                      {businessCategories.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {lang === 'ne' ? cat.nameNe : cat.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                      {t('Phone / WhatsApp Number *', 'फोन / ह्वाट्सएप नम्बर *')}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#159447] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="tel"
                        value={bizForm.phone}
                        onChange={(e) => setBizForm((p) => ({ ...p, phone: e.target.value, whatsapp: e.target.value }))}
                        placeholder="98XXXXXXXX"
                        className="w-full pl-10 pr-4 py-3 text-base font-black bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none font-mono-tabular"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                      {t('Province', 'प्रदेश')}
                    </label>
                    <select
                      value={bizForm.provinceId}
                      onChange={(e) =>
                        setBizForm((p) => ({ ...p, provinceId: e.target.value, districtId: '' }))
                      }
                      className="w-full px-4 py-3 text-sm sm:text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                    >
                      <option value="">{t('Select Province', 'प्रदेश छान्नुहोस्')}</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.id}>
                          {t(p.nameEn, p.nameNe)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                      {t('District', 'जिल्ला')}
                    </label>
                    <select
                      value={bizForm.districtId}
                      onChange={(e) => setBizForm((p) => ({ ...p, districtId: e.target.value }))}
                      className="w-full px-4 py-3 text-sm sm:text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                    >
                      <option value="">{t('Select District', 'जिल्ला छान्नुहोस्')}</option>
                      {filteredDistricts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {t(d.nameEn, d.nameNe)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="text-sm font-black text-[#0B2D6B]">
                        {t('Full Shop Address / Chowk / Ward *', 'पूरा पसल ठेगाना / चोक / वडा *')}
                      </label>
                      <button
                        type="button"
                        onClick={handleDetectGps}
                        disabled={detectingGeo}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF3FF] hover:bg-[#DCE9FF] text-[#0B2D6B] font-black text-xs border border-[#2385D1]/30 transition-colors"
                      >
                        <LocateFixed className="w-3.5 h-3.5 text-[#2385D1]" aria-hidden="true" />
                        <span>
                          {detectingGeo
                            ? t('Detecting GPS...', 'पत्ता लगाउँदै...')
                            : bizForm.latitude
                              ? t('GPS Pin Saved ✓', 'GPS स्थान सुरक्षित ✓')
                              : t('Pin My GPS Location', 'GPS स्थान जोड्नुहोस्')}
                        </span>
                      </button>
                    </div>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#EA580C] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="text"
                        value={bizForm.streetAddress}
                        onChange={(e) => setBizForm((p) => ({ ...p, streetAddress: e.target.value }))}
                        placeholder={t('e.g. Malangwa-10, Near Bus Park, Sarlahi', 'उदा. मलंगवा-१०, बसपार्क नजिक, सर्लाही')}
                        className="w-full pl-10 pr-4 py-3 text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                      {t('Opening Hours (Optional)', 'खुल्ने समय (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={bizForm.openingHours}
                      onChange={(e) => setBizForm((p) => ({ ...p, openingHours: e.target.value }))}
                      placeholder="Sun–Fri, 07:00–20:00"
                      className="w-full px-4 py-3 text-sm sm:text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                      {t('Short Highlight / Specialty (Optional)', 'मुख्य विशेषता / के पाइन्छ (ऐच्छिक)')}
                    </label>
                    <input
                      type="text"
                      value={bizForm.taglineEn}
                      onChange={(e) => setBizForm((p) => ({ ...p, taglineEn: e.target.value }))}
                      placeholder={t('Fresh milk, paneer, curd, lassi & home sweets', 'ताजा दूध, पनिर, दही, लस्सी र मिठाइ')}
                      className="w-full px-4 py-3 text-sm sm:text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                    />
                  </div>
                </div>

                {/* Delivery & Home Service Quick Toggle Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setBizForm((p) => ({ ...p, deliveryAvailable: !p.deliveryAvailable }))}
                    className={`p-3.5 rounded-xl border-2 font-black text-sm flex items-center justify-between transition-all ${
                      bizForm.deliveryAvailable
                        ? 'bg-emerald-50 border-[#159447] text-[#159447]'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Truck className="w-4 h-4" />
                      <span>{t('Local Delivery Available', 'स्थानीय डेलिभरी उपलब्ध')}</span>
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-white border border-current">
                      {bizForm.deliveryAvailable ? t('YES', 'छ') : t('NO', 'छैन')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBizForm((p) => ({ ...p, homeServiceAvailable: !p.homeServiceAvailable }))}
                    className={`p-3.5 rounded-xl border-2 font-black text-sm flex items-center justify-between transition-all ${
                      bizForm.homeServiceAvailable
                        ? 'bg-blue-50 border-[#2385D1] text-[#0B2D6B]'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Wrench className="w-4 h-4" />
                      <span>{t('Home Service Visit', 'घरमै सेवा उपलब्ध')}</span>
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-white border border-current">
                      {bizForm.homeServiceAvailable ? t('YES', 'छ') : t('NO', 'छैन')}
                    </span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={savingBiz}
                  className="w-full py-4 px-6 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-black text-base sm:text-lg shadow-lg border-b-4 border-[#9A3412] flex items-center justify-center gap-2 transition-all active:translate-y-0.5"
                >
                  <span>
                    {savingBiz
                      ? t('Registering Business...', 'व्यवसाय दर्ता हुँदैछ...')
                      : t('Save Business & Upload Products', 'व्यवसाय सेभ गरी सामान अपलोडमा जानुहोस्')}
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            )}

            {/* MODE 2: ESSENTIAL PRODUCT / SERVICE UPLOAD FORM ONLY */}
            {activeMode === 'product' && (
              <>
                {loadingMyBiz ? (
                  <div className="p-8 text-center text-sm font-bold text-slate-600">
                    {t('Loading your registered businesses...', 'तपाईंका व्यवसायहरू लोड हुँदैछन्...')}
                  </div>
                ) : myBusinesses.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[#F5F8FC] border-2 border-[#2385D1]/30 text-center space-y-4">
                    <Store className="w-12 h-12 text-[#EA580C] mx-auto" />
                    <h3 className="font-display font-black text-xl text-[#0B2D6B]">
                      {t('Register Your Business Profile First', 'पहिले आफ्नो व्यवसाय प्रोफाइल दर्ता गर्नुहोस्')}
                    </h3>
                    <p className="text-sm font-semibold text-slate-600 max-w-md mx-auto">
                      {t(
                        'Once you add your shop name, phone, and address, you can immediately upload unlimited products and services with photos.',
                        'पसलको नाम, फोन र ठेगाना दर्ता गरेपछि तुरुन्त फोटो सहित सामान र सेवा अपलोड गर्न सक्नुहुन्छ।'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveMode('business')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm sm:text-base shadow-md transition-colors"
                    >
                      <span>{t('Register Business Profile Now', 'अहिले व्यवसाय दर्ता गर्नुहोस्')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSaveProduct} className="space-y-6">
                    {/* Selected Store Visual Pill */}
                    <div className="p-4 rounded-2xl bg-[#EEF2F7] border-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border-2 border-white shadow shrink-0">
                          <SafeImage
                            src={getSafeUrl(selectedBusinessObj?.coverImageUrl) || DEFAULT_BIZ_PHOTO}
                            alt={selectedBusinessObj?.businessNameEn || 'Business'}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black uppercase tracking-wider text-[#159447]">
                            {t('Publishing To Store', 'यो पसलमा प्रकाशित हुँदैछ')}
                          </div>
                          {myBusinesses.length === 1 ? (
                            <div className="font-display font-black text-base text-[#0B2D6B] truncate">
                              {t(selectedBusinessObj?.businessNameEn || '', selectedBusinessObj?.businessNameNe || '')}
                            </div>
                          ) : (
                            <select
                              value={selectedBizId}
                              onChange={(e) => setSelectedBizId(e.target.value)}
                              className="mt-0.5 px-3 py-1.5 rounded-lg border-2 border-slate-300 bg-white font-black text-sm text-[#0B2D6B]"
                            >
                              {myBusinesses.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {t(b.businessNameEn, b.businessNameNe)}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveMode('business')}
                        className="text-xs font-black text-[#EA580C] hover:underline shrink-0"
                      >
                        {t('+ Register Another Shop', '+ अर्को पसल थप्नुहोस्')}
                      </button>
                    </div>

                    {/* Large Product / Service Photo Upload Zone */}
                    <div className="bg-gradient-to-r from-[#E6F4EA] to-[#EEF2F7] border-2 border-dashed border-[#159447] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      <div className="sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-white border-2 border-white shadow-md">
                        <SafeImage
                          src={getSafeUrl(productForm.imageUrl) || DEFAULT_PRODUCT_PHOTO}
                          alt={t('Product Preview', 'सामानको फोटो पूर्वावलोकन')}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="sm:col-span-7 space-y-2.5">
                        <div className="text-xs font-black uppercase tracking-wider text-[#159447]">
                          {t('Product or Service Photo', 'सामान वा सेवाको स्पष्ट फोटो')}
                        </div>
                        <p className="text-sm font-semibold text-slate-700">
                          {t(
                            'Upload a clear photo of your product or service so customers can browse visually and order fast.',
                            'ग्राहकले फोटो हेरेरै मन पराउन सक्ने गरी सामान वा सेवाको स्पष्ट फोटो अपलोड गर्नुहोस्।'
                          )}
                        </p>
                        <label className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-sm cursor-pointer shadow-md transition-colors">
                          <Upload className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                          <span>
                            {uploadingField === 'product'
                              ? t('Uploading Photo...', 'फोटो अपलोड हुँदैछ...')
                              : productForm.imageUrl
                                ? t('Change Product Photo', 'फोटो परिवर्तन गर्नुहोस्')
                                : t('Upload Product Photo', 'सामानको फोटो अपलोड गर्नुहोस्')}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingField === 'product'}
                            onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'product')}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Product vs Service Big Selector */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setProductForm((p) => ({ ...p, offeringType: 'product', unitLabel: 'Per Item' }))}
                        className={`p-3.5 rounded-xl border-2 font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${
                          productForm.offeringType === 'product'
                            ? 'bg-[#0B2D6B] text-white border-[#0B2D6B] shadow-md'
                            : 'bg-[#F5F8FC] text-[#102A43] border-slate-200 hover:border-[#2385D1]'
                        }`}
                      >
                        <Package className="w-5 h-5" />
                        <span>{t('Product (Item / Good)', 'सामान (उत्पादन)')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setProductForm((p) => ({ ...p, offeringType: 'service', unitLabel: 'Per Visit' }))}
                        className={`p-3.5 rounded-xl border-2 font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${
                          productForm.offeringType === 'service'
                            ? 'bg-[#EA580C] text-white border-[#C2410C] shadow-md'
                            : 'bg-[#F5F8FC] text-[#102A43] border-slate-200 hover:border-[#EA580C]'
                        }`}
                      >
                        <Wrench className="w-5 h-5" />
                        <span>{t('Service (Skill / Work)', 'सेवा / मर्मत')}</span>
                      </button>
                    </div>

                    {/* Essential Product Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                          {t('Product / Service Name *', 'सामान वा सेवाको नाम *')}
                        </label>
                        <input
                          type="text"
                          value={productForm.titleEn}
                          onChange={(e) => setProductForm((p) => ({ ...p, titleEn: e.target.value }))}
                          placeholder={t('e.g. Pure Buffalo Paneer 1 Kg / AC Servicing', 'उदा. ताजा पनिर १ केजी / एसी मर्मत')}
                          className="w-full px-4 py-3 text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                          {t('Price (NPR) *', 'मूल्य (रु.) *')}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={productForm.priceNpr}
                          onChange={(e) => setProductForm((p) => ({ ...p, priceNpr: e.target.value }))}
                          placeholder="e.g. 950"
                          className="w-full px-4 py-3 text-lg font-black text-[#EA580C] bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none font-mono-tabular"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                          {t('Unit *', 'इकाइ *')}
                        </label>
                        <input
                          type="text"
                          value={productForm.unitLabel}
                          onChange={(e) => setProductForm((p) => ({ ...p, unitLabel: e.target.value }))}
                          placeholder="Per Item / Per Kg / Per Visit"
                          className="w-full px-4 py-3 text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                          required
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {UNIT_QUICK_PICKS.map((u) => (
                            <button
                              key={u}
                              type="button"
                              onClick={() => setProductForm((p) => ({ ...p, unitLabel: u }))}
                              className={`px-2.5 py-1 rounded-lg text-xs font-black border ${
                                productForm.unitLabel === u
                                  ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                                  : 'bg-white text-slate-600 border-slate-300 hover:border-[#2385D1]'
                              }`}
                            >
                              {u}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                          {t('Availability', 'उपलब्धता')}
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {AVAILABILITY_QUICK_PICKS.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setProductForm((p) => ({ ...p, stockOrAvailability: st }))}
                              className={`px-3.5 py-2 rounded-xl text-xs font-black border-2 transition-colors ${
                                productForm.stockOrAvailability === st
                                  ? 'bg-[#159447] text-white border-[#159447]'
                                  : 'bg-[#F5F8FC] text-slate-700 border-slate-200 hover:border-[#159447]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-black text-[#0B2D6B] mb-1.5">
                          {t('Short Note / Spec (Optional)', 'छोटो विवरण (ऐच्छिक)')}
                        </label>
                        <input
                          type="text"
                          value={productForm.descriptionEn}
                          onChange={(e) => setProductForm((p) => ({ ...p, descriptionEn: e.target.value }))}
                          placeholder={t('e.g. Same-day delivery · Warranty included', 'आजै डेलिभरी उपलब्ध')}
                          className="w-full px-4 py-3 text-sm sm:text-base font-bold bg-[#F5F8FC] border-2 border-slate-200 focus:border-[#2385D1] focus:bg-white rounded-xl outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="w-full py-4 px-6 rounded-2xl bg-[#159447] hover:bg-[#117A3B] text-white font-display font-black text-base sm:text-lg shadow-lg border-b-4 border-[#0E6832] flex items-center justify-center gap-2 transition-all active:translate-y-0.5"
                    >
                      <span>
                        {savingProduct
                          ? t('Publishing...', 'प्रकाशित हुँदैछ...')
                          : t('Publish Product / Service Now', 'सामान वा सेवा तुरुन्त प्रकाशित गर्नुहोस्')}
                      </span>
                      <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
