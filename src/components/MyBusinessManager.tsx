import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Image as ImageIcon,
  Inbox,
  LocateFixed,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  Store,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  useData,
  type BusinessInquiryItem,
  type BusinessOfferingItem,
  type LocalBusinessItem,
} from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from './SafeImage';
import { getSafeUrl } from '../lib/media';

interface MyBusinessManagerProps {
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
  startWithCreateForm?: boolean;
  compact?: boolean;
}

interface BizFormState {
  categorySlug: string;
  businessNameEn: string;
  businessNameNe: string;
  taglineEn: string;
  taglineNe: string;
  descriptionEn: string;
  descriptionNe: string;
  provinceId: string;
  districtId: string;
  municipalityName: string;
  wardNo: string;
  streetAddress: string;
  landmark: string;
  latitude: string;
  longitude: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  openingHours: string;
  logoUrl: string;
  coverImageUrl: string;
  deliveryAvailable: boolean;
  homeServiceAvailable: boolean;
  isActive: boolean;
}

interface OfferingFormState {
  offeringType: 'product' | 'service';
  categorySlug: string;
  titleEn: string;
  titleNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceNpr: string;
  originalPriceNpr: string;
  unitLabel: string;
  stockOrAvailability: string;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
}

const DEFAULT_BIZ_COVER = '/src/assets/images/biz_grocery_mart_nepal_1796644320189.jpg';

export function MyBusinessManager({
  onSuccess,
  onError,
  startWithCreateForm = false,
  compact = false,
}: MyBusinessManagerProps) {
  const { user, profile, authFetch } = useAuth();
  const { provinces, districts, businessCategories, refreshData } = useData();
  const { t, lang } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState<LocalBusinessItem[]>([]);
  const [offerings, setOfferings] = useState<BusinessOfferingItem[]>([]);
  const [inquiries, setInquiries] = useState<BusinessInquiryItem[]>([]);
  const [localError, setLocalError] = useState('');
  const [localSuccess, setLocalSuccess] = useState('');

  const [showBizForm, setShowBizForm] = useState(startWithCreateForm);
  const [editingBizId, setEditingBizId] = useState<number | null>(null);
  const [savingBiz, setSavingBiz] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [detectingGeo, setDetectingGeo] = useState(false);
  const [confirmDeleteBizId, setConfirmDeleteBizId] = useState<number | null>(null);

  const [activeOfferingBizId, setActiveOfferingBizId] = useState<number | null>(null);
  const [editingOfferingId, setEditingOfferingId] = useState<number | null>(null);
  const [savingOffering, setSavingOffering] = useState(false);
  const [confirmDeleteOfferingId, setConfirmDeleteOfferingId] = useState<number | null>(null);

  const [inquiryNotesDraft, setInquiryNotesDraft] = useState<Record<number, string>>({});
  const [savingInquiryId, setSavingInquiryId] = useState<number | null>(null);

  const emptyBizForm = useMemo<BizFormState>(
    () => ({
      categorySlug: businessCategories[0]?.slug || 'grocery-supermart',
      businessNameEn: '',
      businessNameNe: '',
      taglineEn: '',
      taglineNe: '',
      descriptionEn: '',
      descriptionNe: '',
      provinceId: profile?.provinceId ? String(profile.provinceId) : '',
      districtId: profile?.districtId ? String(profile.districtId) : '',
      municipalityName: '',
      wardNo: '',
      streetAddress: profile?.address || '',
      landmark: '',
      latitude: '',
      longitude: '',
      phone: profile?.phone || '',
      whatsapp: profile?.phone || '',
      email: profile?.email || '',
      website: '',
      openingHours: 'Sun–Fri, 07:00–20:00',
      logoUrl: '',
      coverImageUrl: '',
      deliveryAvailable: true,
      homeServiceAvailable: false,
      isActive: true,
    }),
    [businessCategories, profile]
  );

  const [bizForm, setBizForm] = useState<BizFormState>(emptyBizForm);

  const emptyOfferingForm = (catSlug: string): OfferingFormState => ({
    offeringType: 'product',
    categorySlug: catSlug || businessCategories[0]?.slug || 'grocery-supermart',
    titleEn: '',
    titleNe: '',
    descriptionEn: '',
    descriptionNe: '',
    priceNpr: '500',
    originalPriceNpr: '0',
    unitLabel: 'Per Item',
    stockOrAvailability: 'In Stock',
    imageUrl: '',
    isFeatured: false,
    isActive: true,
  });

  const [offeringForm, setOfferingForm] = useState<OfferingFormState>(() =>
    emptyOfferingForm(businessCategories[0]?.slug || 'grocery-supermart')
  );

  const notifySuccess = (msg: string) => {
    setLocalError('');
    setLocalSuccess(msg);
    onSuccess?.(msg);
  };

  const notifyError = (msg: string) => {
    setLocalSuccess('');
    setLocalError(msg);
    onError?.(msg);
  };

  const loadMyBusinesses = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch('/api/me/businesses');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load your businesses.');
      const list: LocalBusinessItem[] = data.businesses || [];
      setBusinesses(list);
      setOfferings(data.offerings || []);
      const inqs: BusinessInquiryItem[] = data.inquiries || [];
      setInquiries(inqs);
      const notesMap: Record<number, string> = {};
      inqs.forEach((inq) => {
        notesMap[inq.id] = inq.ownerNotes || '';
      });
      setInquiryNotesDraft(notesMap);
      if (list.length > 0 && activeOfferingBizId === null) {
        setActiveOfferingBizId(list[0].id);
        setOfferingForm(emptyOfferingForm(list[0].categorySlug));
      }
    } catch (err: unknown) {
      notifyError(err instanceof Error ? err.message : 'Unable to load your business studio.');
    } finally {
      setLoading(false);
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

  const handleImageUpload = async (
    file: File | undefined,
    target: 'logo' | 'cover' | 'offering'
  ) => {
    if (!file) return;
    setUploadingField(target);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/businesses/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image upload failed.');
      if (target === 'logo') {
        setBizForm((prev) => ({ ...prev, logoUrl: data.imageUrl }));
      } else if (target === 'cover') {
        setBizForm((prev) => ({ ...prev, coverImageUrl: data.imageUrl }));
      } else {
        setOfferingForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      }
      notifySuccess(t('Photo uploaded successfully.', 'फोटो सफलतापूर्वक अपलोड भयो।'));
    } catch (err: unknown) {
      notifyError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      notifyError(t('Geolocation is not supported on this browser.', 'तपाईंको ब्राउजरले लोकेशन पत्ता लगाउने सुविधा समर्थन गर्दैन।'));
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
        notifySuccess(t('GPS coordinates captured for nearby search.', 'नजिकैको खोजका लागि GPS स्थान सुरक्षित गरियो।'));
      },
      () => {
        setDetectingGeo(false);
        notifyError(t('Unable to read GPS location. Please allow location access or enter coordinates manually.', 'GPS स्थान प्राप्त गर्न सकिएन।'));
      },
      { timeout: 10000 }
    );
  };

  const openCreateBiz = () => {
    setEditingBizId(null);
    setBizForm(emptyBizForm);
    setShowBizForm(true);
  };

  const openEditBiz = (biz: LocalBusinessItem) => {
    setEditingBizId(biz.id);
    setBizForm({
      categorySlug: biz.categorySlug,
      businessNameEn: biz.businessNameEn,
      businessNameNe: biz.businessNameNe,
      taglineEn: biz.taglineEn,
      taglineNe: biz.taglineNe,
      descriptionEn: biz.descriptionEn,
      descriptionNe: biz.descriptionNe,
      provinceId: biz.provinceId ? String(biz.provinceId) : '',
      districtId: biz.districtId ? String(biz.districtId) : '',
      municipalityName: biz.municipalityName,
      wardNo: biz.wardNo,
      streetAddress: biz.streetAddress,
      landmark: biz.landmark,
      latitude: biz.latitude,
      longitude: biz.longitude,
      phone: biz.phone,
      whatsapp: biz.whatsapp,
      email: biz.email,
      website: biz.website,
      openingHours: biz.openingHours,
      logoUrl: biz.logoUrl,
      coverImageUrl: biz.coverImageUrl,
      deliveryAvailable: biz.deliveryAvailable,
      homeServiceAvailable: biz.homeServiceAvailable,
      isActive: biz.isActive,
    });
    setShowBizForm(true);
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bizForm.businessNameEn.trim() || !bizForm.streetAddress.trim() || !bizForm.phone.trim()) {
      notifyError(
        t(
          'Business Name, Street Address, and Phone Number are required.',
          'व्यवसायको नाम, ठेगाना र फोन नम्बर अनिवार्य छ।'
        )
      );
      return;
    }
    setSavingBiz(true);
    try {
      const endpoint = editingBizId ? `/api/businesses/${editingBizId}` : '/api/businesses';
      const method = editingBizId ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...bizForm,
          provinceId: bizForm.provinceId ? Number(bizForm.provinceId) : null,
          districtId: bizForm.districtId ? Number(bizForm.districtId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save business profile.');
      setShowBizForm(false);
      setEditingBizId(null);
      if (data.business?.id) {
        setActiveOfferingBizId(data.business.id);
        setOfferingForm(emptyOfferingForm(data.business.categorySlug));
      }
      await Promise.all([loadMyBusinesses(), refreshData()]);
      notifySuccess(
        editingBizId
          ? t('Business profile updated.', 'व्यवसाय प्रोफाइल अद्यावधिक भयो।')
          : t(
              'Business profile created! Now add the products & services you sell below.',
              'व्यवसाय प्रोफाइल सिर्जना भयो! अब तल आफ्ना उत्पादन र सेवाहरू थप्नुहोस्।'
            )
      );
    } catch (err: unknown) {
      notifyError(err instanceof Error ? err.message : 'Unable to save business.');
    } finally {
      setSavingBiz(false);
    }
  };

  const handleDeleteBusiness = async (bizId: number) => {
    try {
      const res = await authFetch(`/api/businesses/${bizId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to delete business.');
      setConfirmDeleteBizId(null);
      if (activeOfferingBizId === bizId) setActiveOfferingBizId(null);
      await Promise.all([loadMyBusinesses(), refreshData()]);
      notifySuccess(t('Business deleted.', 'व्यवसाय हटाइयो।'));
    } catch (err: unknown) {
      notifyError(err instanceof Error ? err.message : 'Unable to delete business.');
    }
  };

  const handleSaveOffering = async (e: React.FormEvent, bizId: number) => {
    e.preventDefault();
    if (!offeringForm.titleEn.trim()) {
      notifyError(t('Product or service title is required.', 'उत्पादन वा सेवाको नाम अनिवार्य छ।'));
      return;
    }
    setSavingOffering(true);
    try {
      const endpoint = editingOfferingId
        ? `/api/business-offerings/${editingOfferingId}`
        : `/api/businesses/${bizId}/offerings`;
      const method = editingOfferingId ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...offeringForm,
          priceNpr: Number(offeringForm.priceNpr) || 0,
          originalPriceNpr: Number(offeringForm.originalPriceNpr) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save item.');
      const parentBiz = businesses.find((b) => b.id === bizId);
      setEditingOfferingId(null);
      setOfferingForm(emptyOfferingForm(parentBiz?.categorySlug || 'grocery-supermart'));
      await Promise.all([loadMyBusinesses(), refreshData()]);
      notifySuccess(
        editingOfferingId
          ? t('Product/Service price & details updated.', 'उत्पादन/सेवाको मूल्य र विवरण अद्यावधिक भयो।')
          : t('Product/Service published to your storefront.', 'नयाँ उत्पादन/सेवा तपाईंको पसलमा प्रकाशित भयो।')
      );
    } catch (err: unknown) {
      notifyError(err instanceof Error ? err.message : 'Unable to save item.');
    } finally {
      setSavingOffering(false);
    }
  };

  const startEditOffering = (item: BusinessOfferingItem) => {
    setActiveOfferingBizId(item.businessId);
    setEditingOfferingId(item.id);
    setOfferingForm({
      offeringType: item.offeringType === 'service' ? 'service' : 'product',
      categorySlug: item.categorySlug,
      titleEn: item.titleEn,
      titleNe: item.titleNe,
      descriptionEn: item.descriptionEn,
      descriptionNe: item.descriptionNe,
      priceNpr: String(item.priceNpr),
      originalPriceNpr: String(item.originalPriceNpr || 0),
      unitLabel: item.unitLabel || 'Per Item',
      stockOrAvailability: item.stockOrAvailability || 'In Stock',
      imageUrl: item.imageUrl || '',
      isFeatured: item.isFeatured,
      isActive: item.isActive,
    });
  };

  const handleDeleteOffering = async (id: number) => {
    try {
      const res = await authFetch(`/api/business-offerings/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to delete item.');
      setConfirmDeleteOfferingId(null);
      await Promise.all([loadMyBusinesses(), refreshData()]);
      notifySuccess(t('Product/Service removed.', 'उत्पादन/सेवा हटाइयो।'));
    } catch (err: unknown) {
      notifyError(err instanceof Error ? err.message : 'Unable to delete item.');
    }
  };

  const handleUpdateInquiry = async (inqId: number, status: string) => {
    setSavingInquiryId(inqId);
    try {
      const res = await authFetch(`/api/business-inquiries/${inqId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          ownerNotes: inquiryNotesDraft[inqId] || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update inquiry.');
      await loadMyBusinesses();
      notifySuccess(t('Customer inquiry updated.', 'ग्राहक अनुरोध अद्यावधिक गरियो।'));
    } catch (err: unknown) {
      notifyError(err instanceof Error ? err.message : 'Unable to update inquiry.');
    } finally {
      setSavingInquiryId(null);
    }
  };

  if (!user || !profile) {
    return (
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-md">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#EA580C]">
            <Store className="w-4 h-4" aria-hidden="true" />
            <span>{t('Free Business Listing Across Nepal', 'नेपालभर निःशुल्क व्यवसाय सूचीकरण')}</span>
          </div>
          <h3 className="font-display font-black text-xl text-[#0B2D6B]">
            {t(
              'List Your Shop, Workshop, Clinic, Hotel, or Service Near Customers',
              'तपाईंको पसल, वर्कशप, क्लिनिक, होटल वा स्थानीय सेवा नजिकका ग्राहकसम्म पुर्‍याउनुहोस्'
            )}
          </h3>
          <p className="text-sm font-medium text-slate-600">
            {t(
              'Sign in or register in seconds to create your Business Near Me storefront, upload photos, set NPR prices for products & services, and receive direct customer inquiries.',
              'आफ्नो व्यवसाय प्रोफाइल बनाउन, फोटो अपलोड गर्न, सेवा र उत्पादनको मूल्य (NPR) राख्न र ग्राहकबाट सिधै अर्डर/सोधपुछ पाउन लगइन वा दर्ता गर्नुहोस्।'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/login" className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm shadow transition-colors">
            {t('Sign In to Create Business', 'व्यवसाय थप्न लगइन गर्नुहोस्')}
          </Link>
          <Link to="/register" className="px-5 py-2.5 rounded-xl bg-[#EEF2F7] hover:bg-slate-200 border border-slate-300 text-[#0B2D6B] font-bold text-sm transition-colors">
            {t('Create Free Account', 'नयाँ खाता खोल्नुहोस्')}
          </Link>
        </div>
      </div>
    );
  }

  const getCategoryName = (slug: string) => {
    const cat = businessCategories.find((c) => c.slug === slug);
    return cat ? t(cat.nameEn, cat.nameNe) : slug;
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="text-xs font-black uppercase tracking-wider text-[#EA580C] inline-flex items-center gap-1.5">
            <Store className="w-4 h-4" aria-hidden="true" />
            <span>{t('Business Near Me · Merchant & Service Studio', 'मेरो व्यवसाय · पसल तथा सेवा स्टुडियो')}</span>
          </div>
          <h2 className="font-display font-black text-xl sm:text-2xl text-[#0B2D6B] mt-0.5">
            {t('Manage Your Business Profile, Products & Prices', 'आफ्नो व्यवसाय, उत्पादन र मूल्य व्यवस्थापन गर्नुहोस्')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {t(
              'Create one or multiple business storefronts by category, add everything you sell with NPR pricing, and manage customer requests.',
              'श्रेणी अनुसार आफ्नो व्यवसाय सिर्जना गर्नुहोस्, बेच्ने सबै सामान वा सेवाहरूको मूल्य थप्नुहोस् र ग्राहक अनुरोध हेर्नुहोस्।'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCreateBiz}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-xs sm:text-sm shadow transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t('Add New Business Profile', 'नयाँ व्यवसाय थप्नुहोस्')}</span>
          </button>
          <Link to="/business-near-me" className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F5F8FC] hover:bg-[#EBF3FF] border border-slate-300 text-[#0B2D6B] font-bold text-xs transition-colors">
            <Compass className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
            <span>{t('Public Directory', 'सार्वजनिक निर्देशिका')}</span>
          </Link>
        </div>
      </div>

      {/* Inline Feedback Banners */}
      {localError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm flex items-center justify-between gap-3">
          <span>{localError}</span>
          <button type="button" onClick={() => setLocalError('')} className="text-xs font-bold">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {localSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex items-center justify-between gap-3">
          <span>{localSuccess}</span>
          <button type="button" onClick={() => setLocalSuccess('')} className="text-xs font-bold">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Summary Stats */}
      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-bold text-slate-500">{t('My Business Profiles', 'मेरा व्यवसाय प्रोफाइल')}</div>
            <div className="font-mono-tabular font-black text-2xl text-[#EA580C] mt-1">{businesses.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-bold text-slate-500">{t('Listed Products & Services', 'सूचीबद्ध सेवा र उत्पादन')}</div>
            <div className="font-mono-tabular font-black text-2xl text-[#159447] mt-1">{offerings.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs font-bold text-slate-500">{t('Customer Inquiries Received', 'प्राप्त ग्राहक अनुरोध')}</div>
            <div className="font-mono-tabular font-black text-2xl text-[#0B2D6B] mt-1">{inquiries.length}</div>
          </div>
        </div>
      )}

      {/* Create / Edit Business Form */}
      {showBizForm && (
        <form
          onSubmit={handleSaveBusiness}
          className="bg-white border-2 border-[#2385D1] rounded-2xl p-5 sm:p-6 space-y-5 shadow-md"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-display font-black text-lg text-[#0B2D6B]">
              {editingBizId
                ? t('Edit Business Profile', 'व्यवसाय प्रोफाइल सम्पादन गर्नुहोस्')
                : t('Create Your Business Profile', 'नयाँ व्यवसाय प्रोफाइल बनाउनुहोस्')}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowBizForm(false);
                setEditingBizId(null);
              }}
              className="text-xs font-bold text-slate-500 hover:text-[#0B2D6B] inline-flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              <span>{t('Close', 'बन्द')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">
                {t('Business Category *', 'व्यवसाय श्रेणी *')}
              </label>
              <select
                value={bizForm.categorySlug}
                onChange={(e) => setBizForm({ ...bizForm, categorySlug: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                required
              >
                {businessCategories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {lang === 'ne' ? c.nameNe : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">
                {t('Business Name (English) *', 'व्यवसायको नाम (English) *')}
              </label>
              <input
                type="text"
                value={bizForm.businessNameEn}
                onChange={(e) => setBizForm({ ...bizForm, businessNameEn: e.target.value })}
                placeholder="e.g. Everest Digital Printers & Stationery"
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">
                {t('Business Name (Nepali)', 'व्यवसायको नाम (नेपाली)')}
              </label>
              <input
                type="text"
                value={bizForm.businessNameNe}
                onChange={(e) => setBizForm({ ...bizForm, businessNameNe: e.target.value })}
                placeholder="जस्तै: सगरमाथा डिजिटल प्रिन्टर्स"
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">
                {t('Short Tagline (English)', 'छोटो परिचय (English)')}
              </label>
              <input
                type="text"
                value={bizForm.taglineEn}
                onChange={(e) => setBizForm({ ...bizForm, taglineEn: e.target.value })}
                placeholder="e.g. Fast delivery across Lalitpur & Kathmandu Valley"
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">
                {t('Opening Hours', 'खुल्ने समय')}
              </label>
              <input
                type="text"
                value={bizForm.openingHours}
                onChange={(e) => setBizForm({ ...bizForm, openingHours: e.target.value })}
                placeholder="Sun–Fri, 07:00–20:00"
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#102A43] mb-1">
              {t('Full Business Description (What do you sell or specialize in?)', 'व्यवसायको विस्तृत विवरण')}
            </label>
            <textarea
              rows={3}
              value={bizForm.descriptionEn}
              onChange={(e) => setBizForm({ ...bizForm, descriptionEn: e.target.value })}
              placeholder="Describe your products, service warranty, delivery coverage, and specialty..."
              className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
            />
          </div>

          {/* Location & Geo */}
          <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#0B2D6B] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{t('Business Location Across Nepal', 'नेपालभित्र व्यवसायको स्थान')}</span>
              </div>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={detectingGeo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#EBF3FF] border border-slate-300 text-[#0B2D6B] font-bold text-xs transition-colors"
              >
                <LocateFixed className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>
                  {detectingGeo
                    ? t('Detecting GPS...', 'GPS पत्ता लगाउँदै...')
                    : t('Use My Current GPS Location', 'हालको GPS स्थान राख्नुहोस्')}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#102A43] mb-1">
                  {t('Province', 'प्रदेश')}
                </label>
                <select
                  value={bizForm.provinceId}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, provinceId: e.target.value, districtId: '' })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg"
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
                <label className="block text-xs font-bold text-[#102A43] mb-1">
                  {t('District', 'जिल्ला')}
                </label>
                <select
                  value={bizForm.districtId}
                  onChange={(e) => setBizForm({ ...bizForm, districtId: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg"
                >
                  <option value="">{t('Select District', 'जिल्ला छान्नुहोस्')}</option>
                  {filteredDistricts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {t(d.nameEn, d.nameNe)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102A43] mb-1">
                  {t('Municipality / City', 'नगरपालिका / शहर')}
                </label>
                <input
                  type="text"
                  value={bizForm.municipalityName}
                  onChange={(e) => setBizForm({ ...bizForm, municipalityName: e.target.value })}
                  placeholder="e.g. Lalitpur Metropolitan"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102A43] mb-1">
                  {t('Ward No.', 'वडा नं.')}
                </label>
                <input
                  type="text"
                  value={bizForm.wardNo}
                  onChange={(e) => setBizForm({ ...bizForm, wardNo: e.target.value })}
                  placeholder="e.g. 05"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-[#102A43] mb-1">
                  {t('Street / Tole / Chowk Address *', 'टोल / चोक / सडक ठेगाना *')}
                </label>
                <input
                  type="text"
                  value={bizForm.streetAddress}
                  onChange={(e) => setBizForm({ ...bizForm, streetAddress: e.target.value })}
                  placeholder="e.g. New Baneshwor Chowk, Near Eye Hospital"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102A43] mb-1">
                  {t('Nearest Landmark', 'नजिकैको चिनारी स्थान')}
                </label>
                <input
                  type="text"
                  value={bizForm.landmark}
                  onChange={(e) => setBizForm({ ...bizForm, landmark: e.target.value })}
                  placeholder="e.g. Opposite Prabhu Bank"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#102A43] mb-1">Lat</label>
                  <input
                    type="text"
                    value={bizForm.latitude}
                    onChange={(e) => setBizForm({ ...bizForm, latitude: e.target.value })}
                    placeholder="27.7172"
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#102A43] mb-1">Lng</label>
                  <input
                    type="text"
                    value={bizForm.longitude}
                    onChange={(e) => setBizForm({ ...bizForm, longitude: e.target.value })}
                    placeholder="85.3240"
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 focus:border-[#2385D1] focus:outline-none rounded-lg font-mono-tabular"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Contact & Photos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">
                {t('Phone Number *', 'फोन नम्बर *')}
              </label>
              <input
                type="text"
                value={bizForm.phone}
                onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                placeholder="+977-98XXXXXXXX"
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">WhatsApp</label>
              <input
                type="text"
                value={bizForm.whatsapp}
                onChange={(e) => setBizForm({ ...bizForm, whatsapp: e.target.value })}
                placeholder="+977-98XXXXXXXX"
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">Email</label>
              <input
                type="email"
                value={bizForm.email}
                onChange={(e) => setBizForm({ ...bizForm, email: e.target.value })}
                placeholder="shop@example.com"
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#102A43] mb-1">Website URL</label>
              <input
                type="text"
                value={bizForm.website}
                onChange={(e) => setBizForm({ ...bizForm, website: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#102A43]">
                  {t('Cover / Storefront Photo', 'स्टोर कभर फोटो')}
                </span>
                <label className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] cursor-pointer hover:underline">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingField === 'cover' ? 'Uploading...' : t('Upload Photo', 'अपलोड गर्नुहोस्')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'cover')}
                  />
                </label>
              </div>
              <input
                type="text"
                value={bizForm.coverImageUrl}
                onChange={(e) => setBizForm({ ...bizForm, coverImageUrl: e.target.value })}
                placeholder="Image URL or upload above"
                className="w-full px-3 py-1.5 text-xs bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
              {bizForm.coverImageUrl && (
                <div className="h-24 w-full rounded-lg overflow-hidden bg-[#F5F8FC]">
                  <SafeImage
                    src={getSafeUrl(bizForm.coverImageUrl) || DEFAULT_BIZ_COVER}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#102A43]">
                  {t('Business Logo (Optional)', 'व्यवसाय लोगो (ऐच्छिक)')}
                </span>
                <label className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] cursor-pointer hover:underline">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingField === 'logo' ? 'Uploading...' : t('Upload Logo', 'लोगो अपलोड')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'logo')}
                  />
                </label>
              </div>
              <input
                type="text"
                value={bizForm.logoUrl}
                onChange={(e) => setBizForm({ ...bizForm, logoUrl: e.target.value })}
                placeholder="Logo URL or upload above"
                className="w-full px-3 py-1.5 text-xs bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
              />
              <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bizForm.deliveryAvailable}
                    onChange={(e) => setBizForm({ ...bizForm, deliveryAvailable: e.target.checked })}
                  />
                  <span>{t('Local Delivery Available', 'डेलिभरी उपलब्ध छ')}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bizForm.homeServiceAvailable}
                    onChange={(e) => setBizForm({ ...bizForm, homeServiceAvailable: e.target.checked })}
                  />
                  <span>{t('Home Service / Visit Available', 'घरमै सेवा उपलब्ध छ')}</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowBizForm(false);
                setEditingBizId(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#F5F8FC] hover:bg-slate-200 border border-slate-300 text-[#102A43] font-bold text-xs transition-colors"
            >
              {t('Cancel', 'रद्द')}
            </button>
            <button
              type="submit"
              disabled={savingBiz}
              className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm shadow transition-colors"
            >
              {savingBiz
                ? t('Saving...', 'सुरक्षित हुँदै...')
                : editingBizId
                ? t('Update Business Profile', 'व्यवसाय अपडेट गर्नुहोस्')
                : t('Publish Business Profile', 'व्यवसाय प्रकाशित गर्नुहोस्')}
            </button>
          </div>
        </form>
      )}

      {/* User's Business Storefronts & Products/Services Studio */}
      {loading ? (
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center text-sm font-semibold text-slate-600">
          {t('Loading your business storefronts...', 'तपाईंका व्यवसाय प्रोफाइलहरू लोड हुँदैछन्...')}
        </div>
      ) : businesses.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-[#2385D1] rounded-2xl p-8 text-center space-y-3 shadow-sm">
          <Store className="w-10 h-10 text-[#EA580C] mx-auto" />
          <div className="font-display font-black text-lg text-[#0B2D6B]">
            {t('No Business Profile Created Yet', 'तपाईंको कुनै व्यवसाय प्रोफाइल बनेको छैन')}
          </div>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            {t(
              'Click "Add New Business Profile" above to register your shop, repair center, hotel, clinic, farm, or consultancy and start adding products & services with prices.',
              'माथि "नयाँ व्यवसाय थप्नुहोस्" मा क्लिक गरी आफ्नो पसल, वर्कशप, क्लिनिक, होटल वा सेवा दर्ता गर्नुहोस्।'
            )}
          </p>
          <button
            type="button"
            onClick={openCreateBiz}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-black text-sm shadow transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t('Create My First Business Profile', 'मेरो पहिलो व्यवसाय प्रोफाइल बनाउनुहोस्')}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {businesses.map((biz) => {
            const bizOfferings = offerings.filter((o) => o.businessId === biz.id);
            const isExpanded = activeOfferingBizId === biz.id;

            return (
              <div
                key={biz.id}
                className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden shadow-sm"
              >
                <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F5F8FC] shrink-0 border border-slate-200">
                      <SafeImage
                        src={getSafeUrl(biz.coverImageUrl || biz.logoUrl) || DEFAULT_BIZ_COVER}
                        alt={biz.businessNameEn}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-bold text-[#EA580C]">{getCategoryName(biz.categorySlug)}</span>
                        <span>·</span>
                        <span>{biz.streetAddress}</span>
                        <span>·</span>
                        <span className={biz.isVerified ? 'text-[#159447] font-bold' : 'text-slate-600'}>
                          {biz.isVerified
                            ? t('Verified Storefront', 'प्रमाणित व्यवसाय')
                            : t('Live Listing', 'प्रत्यक्ष सूचीकृत')}
                        </span>
                      </div>
                      <h3 className="font-display font-black text-lg text-[#0B2D6B] truncate mt-0.5">
                        {t(biz.businessNameEn, biz.businessNameNe)}
                      </h3>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {bizOfferings.length} {t('Products & Services', 'उत्पादन तथा सेवा')} · {biz.phone}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/business-near-me/${biz.slug}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F8FC] hover:bg-[#EBF3FF] border border-slate-300 text-[#0B2D6B] font-bold text-xs transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t('View Store', 'पसल हेर्नुहोस्')}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditBiz(biz)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F8FC] hover:bg-[#EBF3FF] border border-slate-300 text-[#0B2D6B] font-bold text-xs transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#2385D1]" />
                      <span>{t('Edit Info', 'सम्पादन')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveOfferingBizId(isExpanded ? null : biz.id);
                        setEditingOfferingId(null);
                        setOfferingForm(emptyOfferingForm(biz.categorySlug));
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-black text-xs text-white transition-colors ${
                        isExpanded
                          ? 'bg-[#0B2D6B] hover:bg-[#134E9B]'
                          : 'bg-[#EA580C] hover:bg-[#C2410C]'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {isExpanded
                          ? t('Hide Products & Services', 'सामान लुकाउनुहोस्')
                          : t('Add / Edit Products & Prices', 'सामान र मूल्य थप्नुहोस्')}
                      </span>
                    </button>
                    {confirmDeleteBizId === biz.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteBusiness(biz.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                        >
                          {t('Confirm Delete', 'हटाउनुहोस्')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBizId(null)}
                          className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600"
                        >
                          {t('Cancel', 'रद्द')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteBizId(biz.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                        aria-label="Delete business"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Products & Services Studio Inside This Business */}
                {isExpanded && (
                  <div className="p-5 bg-[#EEF2F7] space-y-5">
                    <form
                      onSubmit={(e) => handleSaveOffering(e, biz.id)}
                      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-display font-black text-sm sm:text-base text-[#0B2D6B]">
                            {editingOfferingId
                              ? t('Edit Product / Service Details & Price', 'उत्पादन वा सेवा सम्पादन गर्नुहोस्')
                              : t(
                                  `Products & Services Provided by ${biz.businessNameEn}`,
                                  `${biz.businessNameNe} मा उपलब्ध उत्पादन तथा सेवाहरू`
                                )}
                          </h4>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {t(
                              'Add physical items sold in your shop or list the Services What You Provide for instant booking.',
                              'तपाईंको पसलका सामान वा तपाईंले प्रदान गर्ने सेवाहरू थप्नुहोस्।'
                            )}
                          </p>
                        </div>
                        {editingOfferingId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOfferingId(null);
                              setOfferingForm(emptyOfferingForm(biz.categorySlug));
                            }}
                            className="text-xs font-bold text-slate-500 hover:text-[#0B2D6B]"
                          >
                            {t('Cancel Edit', 'रद्द')}
                          </button>
                        )}
                      </div>

                      {/* Quick Mode Strip: Product vs Services Provided */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setOfferingForm({ ...offeringForm, offeringType: 'product' })
                          }
                          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                            offeringForm.offeringType !== 'service'
                              ? 'bg-[#1877F2] text-white shadow-xs'
                              : 'bg-[#F0F2F5] text-[#050505] border border-slate-200 hover:border-[#1877F2]'
                          }`}
                        >
                          <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t('Insert Product', 'सामान थप्नुहोस्')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setOfferingForm({ ...offeringForm, offeringType: 'service' })
                          }
                          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                            offeringForm.offeringType === 'service'
                              ? 'bg-[#1877F2] text-white shadow-xs'
                              : 'bg-[#F0F2F5] text-[#050505] border border-slate-200 hover:border-[#1877F2]'
                          }`}
                        >
                          <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t('Services What You Provide', 'तपाईंले प्रदान गर्ने सेवा थप्नुहोस्')}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Item Type', 'प्रकार')}
                          </label>
                          <select
                            value={offeringForm.offeringType}
                            onChange={(e) =>
                              setOfferingForm({
                                ...offeringForm,
                                offeringType: e.target.value === 'service' ? 'service' : 'product',
                              })
                            }
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                          >
                            <option value="product">{t('Product (Physical Good)', 'उत्पादन / सामान')}</option>
                            <option value="service">{t('Services Provided (Skill / Work)', 'सेवा / मर्मत / काम')}</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Product or Service Title *', 'उत्पादन वा सेवाको नाम *')}
                          </label>
                          <input
                            type="text"
                            value={offeringForm.titleEn}
                            onChange={(e) => setOfferingForm({ ...offeringForm, titleEn: e.target.value })}
                            placeholder="e.g. Full Laptop Formatting & SSD Upgrade / Jumla Marsi Rice 5 Kg"
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Category', 'श्रेणी')}
                          </label>
                          <select
                            value={offeringForm.categorySlug}
                            onChange={(e) => setOfferingForm({ ...offeringForm, categorySlug: e.target.value })}
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                          >
                            {businessCategories.map((c) => (
                              <option key={c.slug} value={c.slug}>
                                {lang === 'ne' ? c.nameNe : c.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Selling Price (NPR) *', 'बिक्री मूल्य (NPR) *')}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={offeringForm.priceNpr}
                            onChange={(e) => setOfferingForm({ ...offeringForm, priceNpr: e.target.value })}
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg font-mono-tabular"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Original Price (Optional)', 'पहिलेको मूल्य (ऐच्छिक)')}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={offeringForm.originalPriceNpr}
                            onChange={(e) =>
                              setOfferingForm({ ...offeringForm, originalPriceNpr: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg font-mono-tabular"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Unit Label', 'इकाइ')}
                          </label>
                          <input
                            type="text"
                            value={offeringForm.unitLabel}
                            onChange={(e) => setOfferingForm({ ...offeringForm, unitLabel: e.target.value })}
                            placeholder="Per Kg / Per Visit / Per Plate"
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Availability', 'उपलब्धता')}
                          </label>
                          <input
                            type="text"
                            value={offeringForm.stockOrAvailability}
                            onChange={(e) =>
                              setOfferingForm({ ...offeringForm, stockOrAvailability: e.target.value })
                            }
                            placeholder="In Stock / Same Day"
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-[#102A43] mb-1">
                            {t('Item Description', 'विवरण')}
                          </label>
                          <textarea
                            rows={2}
                            value={offeringForm.descriptionEn}
                            onChange={(e) =>
                              setOfferingForm({ ...offeringForm, descriptionEn: e.target.value })
                            }
                            placeholder="Quality details, warranty, brand, or service steps included..."
                            className="w-full px-3 py-2 text-sm bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-[#102A43]">
                              {t('Product/Service Photo', 'फोटो')}
                            </label>
                            <label className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] cursor-pointer hover:underline">
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>
                                {uploadingField === 'offering'
                                  ? 'Uploading...'
                                  : t('Upload Photo', 'फोटो अपलोड')}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleImageUpload(e.target.files?.[0], 'offering')}
                              />
                            </label>
                          </div>
                          <input
                            type="text"
                            value={offeringForm.imageUrl}
                            onChange={(e) => setOfferingForm({ ...offeringForm, imageUrl: e.target.value })}
                            placeholder="Paste photo URL or upload above"
                            className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingOffering}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-xs shadow transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>
                            {savingOffering
                              ? t('Saving...', 'सुरक्षित हुँदै...')
                              : editingOfferingId
                              ? t('Save Changes', 'परिवर्तन सुरक्षित गर्नुहोस्')
                              : t('Add Product / Service to Store', 'पसलमा थप्नुहोस्')}
                          </span>
                        </button>
                      </div>
                    </form>

                    {/* Existing Offerings Summary & List (Products + Services Provided) */}
                    {bizOfferings.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#050505]">
                          <span>
                            {t('Listed Services Provided', 'प्रदान गरिने सेवाहरू')}:{' '}
                            {bizOfferings.filter((o) => o.offeringType === 'service').length}
                          </span>
                          <span>
                            {t('Listed Products', 'बिक्री हुने सामानहरू')}:{' '}
                            {bizOfferings.filter((o) => o.offeringType !== 'service').length}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {bizOfferings.map((item) => (
                          <div
                            key={item.id}
                            className="bg-white border border-slate-200 rounded-xl p-3.5 flex gap-3 justify-between shadow-xs"
                          >
                            <div className="flex gap-3 min-w-0">
                              <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F5F8FC] shrink-0 border border-slate-200">
                                <SafeImage
                                  src={getSafeUrl(item.imageUrl || biz.coverImageUrl) || DEFAULT_BIZ_COVER}
                                  alt={item.titleEn}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                  {item.offeringType === 'service' ? (
                                    <Wrench className="w-3 h-3 text-[#2385D1]" />
                                  ) : (
                                    <Package className="w-3 h-3 text-[#159447]" />
                                  )}
                                  <span className="capitalize">{item.offeringType}</span>
                                  <span>·</span>
                                  <span>{item.stockOrAvailability}</span>
                                </div>
                                <div className="font-bold text-sm text-[#102A43] truncate">
                                  {t(item.titleEn, item.titleNe)}
                                </div>
                                <div className="text-xs font-black text-[#EA580C] font-mono-tabular mt-0.5">
                                  NPR {item.priceNpr.toLocaleString()}{' '}
                                  <span className="font-normal text-slate-500">/ {item.unitLabel}</span>
                                </div>
                                <div className="flex items-center gap-2 mt-2">
                                  <button
                                    type="button"
                                    onClick={() => startEditOffering(item)}
                                    className="text-xs font-bold text-[#0B2D6B] hover:underline"
                                  >
                                    {t('Edit', 'सम्पादन')}
                                  </button>
                                  {confirmDeleteOfferingId === item.id ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteOffering(item.id)}
                                        className="text-xs font-bold text-rose-600"
                                      >
                                        {t('Confirm', 'निश्चित')}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteOfferingId(null)}
                                        className="text-xs text-slate-500"
                                      >
                                        {t('Cancel', 'रद्द')}
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteOfferingId(item.id)}
                                      className="text-xs font-bold text-rose-600 hover:underline"
                                    >
                                      {t('Delete', 'हटाउनुहोस्')}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Customer Inquiries Inbox */}
      {!compact && inquiries.length > 0 && (
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Inbox className="w-5 h-5 text-[#EA580C]" />
            <h3 className="font-display font-black text-lg text-[#0B2D6B]">
              {t('Incoming Customer Inquiries & Booking Requests', 'ग्राहकबाट आएका अनुरोध तथा बुकिङहरू')}
            </h3>
          </div>
          <div className="divide-y divide-slate-200">
            {inquiries.map((inq) => {
              const parentBiz = businesses.find((b) => b.id === inq.businessId);
              const targetItem = offerings.find((o) => o.id === inq.offeringId);
              return (
                <div key={inq.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 font-mono-tabular">
                      {inq.referenceNo} · {parentBiz?.businessNameEn || 'Business'} ·{' '}
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </div>
                    <div className="font-bold text-sm text-[#102A43]">
                      {inq.customerName}{' '}
                      <a
                        href={`tel:${inq.customerPhone}`}
                        className="text-[#159447] font-mono-tabular hover:underline inline-flex items-center gap-1 ml-1"
                      >
                        <Phone className="w-3 h-3" />
                        {inq.customerPhone}
                      </a>
                    </div>
                    {targetItem && (
                      <div className="text-xs font-bold text-[#EA580C]">
                        {t('Requested:', 'अनुरोधित:')} {targetItem.titleEn} (Qty: {inq.quantity} · NPR{' '}
                        {(targetItem.priceNpr * inq.quantity).toLocaleString()})
                      </div>
                    )}
                    {inq.message && <p className="text-xs text-slate-600">{inq.message}</p>}
                    {inq.customerAddress && (
                      <div className="text-xs text-slate-600">Address: {inq.customerAddress}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={inquiryNotesDraft[inq.id] ?? ''}
                      onChange={(e) =>
                        setInquiryNotesDraft((prev) => ({ ...prev, [inq.id]: e.target.value }))
                      }
                      placeholder={t('Owner reply/note...', 'नोट...')}
                      className="px-2.5 py-1.5 text-xs bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg"
                    />
                    <select
                      value={inq.status}
                      disabled={savingInquiryId === inq.id}
                      onChange={(e) => handleUpdateInquiry(inq.id, e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-[#F5F8FC] border border-slate-200 focus:border-[#2385D1] focus:bg-white focus:outline-none rounded-lg font-bold"
                    >
                      <option value="pending">Pending</option>
                      <option value="contacted">Contacted</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button
                      type="button"
                      disabled={savingInquiryId === inq.id}
                      onClick={() => handleUpdateInquiry(inq.id, inq.status)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-bold text-xs transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('Save', 'सुरक्षित')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
