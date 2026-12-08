import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Inbox,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useData,
  type BusinessCategoryItem,
  type BusinessInquiryItem,
  type BusinessOfferingItem,
  type LocalBusinessItem,
} from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from './SafeImage';
import { getSafeUrl } from '../lib/media';

interface AdminBusinessNearMeManagerProps {
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

const FALLBACK_IMG = '/src/assets/images/biz_grocery_mart_nepal_1796644320189.jpg';

export function AdminBusinessNearMeManager({
  onSuccess,
  onError,
}: AdminBusinessNearMeManagerProps) {
  const { authFetch } = useAuth();
  const { provinces, districts, refreshData } = useData();
  const { t } = useLanguage();

  const [subTab, setSubTab] = useState<'businesses' | 'offerings' | 'categories' | 'inquiries'>(
    'businesses'
  );
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<BusinessCategoryItem[]>([]);
  const [businesses, setBusinesses] = useState<LocalBusinessItem[]>([]);
  const [offerings, setOfferings] = useState<BusinessOfferingItem[]>([]);
  const [inquiries, setInquiries] = useState<BusinessInquiryItem[]>([]);

  const [localError, setLocalError] = useState('');
  const [localSuccess, setLocalSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBizId, setFilterBizId] = useState('');
  const [uploading, setUploading] = useState(false);

  // Business Form State
  const [showBizForm, setShowBizForm] = useState(false);
  const [editingBizId, setEditingBizId] = useState<number | null>(null);
  const [confirmDeleteBizId, setConfirmDeleteBizId] = useState<number | null>(null);
  const [bizForm, setBizForm] = useState({
    categorySlug: 'grocery-supermart',
    ownerName: 'NagrikSewa Verified Partner',
    businessNameEn: '',
    businessNameNe: '',
    taglineEn: '',
    taglineNe: '',
    descriptionEn: '',
    descriptionNe: '',
    provinceId: '',
    districtId: '',
    municipalityName: '',
    wardNo: '',
    streetAddress: '',
    landmark: '',
    latitude: '',
    longitude: '',
    phone: '',
    whatsapp: '',
    email: '',
    website: '',
    openingHours: 'Sun–Fri, 08:00–20:00',
    logoUrl: '',
    coverImageUrl: '',
    deliveryAvailable: true,
    homeServiceAvailable: false,
    isVerified: true,
    isFeaturedOnHome: true,
    isActive: true,
  });

  // Offering Form State
  const [showOffForm, setShowOffForm] = useState(false);
  const [editingOffId, setEditingOffId] = useState<number | null>(null);
  const [confirmDeleteOffId, setConfirmDeleteOffId] = useState<number | null>(null);
  const [offForm, setOffForm] = useState({
    businessId: '',
    offeringType: 'product' as 'product' | 'service',
    categorySlug: 'grocery-supermart',
    titleEn: '',
    titleNe: '',
    descriptionEn: '',
    descriptionNe: '',
    priceNpr: '500',
    originalPriceNpr: '0',
    unitLabel: 'Per Item',
    stockOrAvailability: 'In Stock',
    imageUrl: '',
    isFeatured: true,
    isActive: true,
    sortOrder: '1',
  });

  // Category Form State
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null);
  const [catForm, setCatForm] = useState({
    slug: '',
    nameEn: '',
    nameNe: '',
    descriptionEn: '',
    descriptionNe: '',
    icon: 'Store',
    accentColor: '#EA580C',
    imageUrl: '',
    sortOrder: '1',
    isActive: true,
  });

  const [inqNotes, setInqNotes] = useState<Record<number, string>>({});

  const flashSuccess = (msg: string) => {
    setLocalError('');
    setLocalSuccess(msg);
    onSuccess?.(msg);
  };

  const flashError = (msg: string) => {
    setLocalSuccess('');
    setLocalError(msg);
    onError?.(msg);
  };

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/business-near-me');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load Business Near Me CMS.');
      setCategories(data.categories || []);
      setBusinesses(data.businesses || []);
      setOfferings(data.offerings || []);
      const inqList: BusinessInquiryItem[] = data.inquiries || [];
      setInquiries(inqList);
      const draft: Record<number, string> = {};
      inqList.forEach((i) => {
        draft[i.id] = i.ownerNotes || '';
      });
      setInqNotes(draft);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to load admin business data.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleUpload = async (file: File | undefined, onDone: (url: string) => void) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/businesses/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onDone(data.imageUrl);
      flashSuccess('Image uploaded.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  // ==================== BUSINESS CRUD ====================
  const openAddBiz = () => {
    setEditingBizId(null);
    setBizForm({
      categorySlug: categories[0]?.slug || 'grocery-supermart',
      ownerName: 'NagrikSewa Verified Partner',
      businessNameEn: '',
      businessNameNe: '',
      taglineEn: '',
      taglineNe: '',
      descriptionEn: '',
      descriptionNe: '',
      provinceId: '',
      districtId: '',
      municipalityName: '',
      wardNo: '',
      streetAddress: '',
      landmark: '',
      latitude: '',
      longitude: '',
      phone: '',
      whatsapp: '',
      email: '',
      website: '',
      openingHours: 'Sun–Fri, 08:00–20:00',
      logoUrl: '',
      coverImageUrl: '',
      deliveryAvailable: true,
      homeServiceAvailable: false,
      isVerified: true,
      isFeaturedOnHome: true,
      isActive: true,
    });
    setShowBizForm(true);
  };

  const openEditBiz = (b: LocalBusinessItem) => {
    setEditingBizId(b.id);
    setBizForm({
      categorySlug: b.categorySlug,
      ownerName: b.ownerName,
      businessNameEn: b.businessNameEn,
      businessNameNe: b.businessNameNe,
      taglineEn: b.taglineEn,
      taglineNe: b.taglineNe,
      descriptionEn: b.descriptionEn,
      descriptionNe: b.descriptionNe,
      provinceId: b.provinceId ? String(b.provinceId) : '',
      districtId: b.districtId ? String(b.districtId) : '',
      municipalityName: b.municipalityName,
      wardNo: b.wardNo,
      streetAddress: b.streetAddress,
      landmark: b.landmark,
      latitude: b.latitude,
      longitude: b.longitude,
      phone: b.phone,
      whatsapp: b.whatsapp,
      email: b.email,
      website: b.website,
      openingHours: b.openingHours,
      logoUrl: b.logoUrl,
      coverImageUrl: b.coverImageUrl,
      deliveryAvailable: b.deliveryAvailable,
      homeServiceAvailable: b.homeServiceAvailable,
      isVerified: b.isVerified,
      isFeaturedOnHome: b.isFeaturedOnHome,
      isActive: b.isActive,
    });
    setShowBizForm(true);
  };

  const handleSaveBiz = async (e: React.FormEvent) => {
    e.preventDefault();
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
      if (!res.ok) throw new Error(data.error || 'Failed to save business.');
      setShowBizForm(false);
      setEditingBizId(null);
      await Promise.all([loadAdminData(), refreshData()]);
      flashSuccess(editingBizId ? 'Business updated.' : 'Business created.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to save business.');
    }
  };

  const quickToggleBizFlag = async (
    b: LocalBusinessItem,
    field: 'isVerified' | 'isFeaturedOnHome' | 'isActive'
  ) => {
    try {
      const res = await authFetch(`/api/businesses/${b.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: !b[field] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status.');
      await Promise.all([loadAdminData(), refreshData()]);
      flashSuccess(`Updated ${b.businessNameEn}.`);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteBiz = async (id: number) => {
    try {
      const res = await authFetch(`/api/businesses/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete business.');
      setConfirmDeleteBizId(null);
      await Promise.all([loadAdminData(), refreshData()]);
      flashSuccess('Business deleted.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // ==================== OFFERING (PRODUCT / SERVICE) CRUD ====================
  const openAddOffering = (preselectBizId?: number) => {
    const bizObj =
      businesses.find((b) => b.id === preselectBizId) || businesses[0];
    setEditingOffId(null);
    setOffForm({
      businessId: bizObj ? String(bizObj.id) : '',
      offeringType: 'product',
      categorySlug: bizObj?.categorySlug || categories[0]?.slug || 'grocery-supermart',
      titleEn: '',
      titleNe: '',
      descriptionEn: '',
      descriptionNe: '',
      priceNpr: '500',
      originalPriceNpr: '0',
      unitLabel: 'Per Item',
      stockOrAvailability: 'In Stock',
      imageUrl: '',
      isFeatured: true,
      isActive: true,
      sortOrder: '1',
    });
    setSubTab('offerings');
    setShowOffForm(true);
  };

  const openEditOffering = (o: BusinessOfferingItem) => {
    setEditingOffId(o.id);
    setOffForm({
      businessId: String(o.businessId),
      offeringType: o.offeringType === 'service' ? 'service' : 'product',
      categorySlug: o.categorySlug,
      titleEn: o.titleEn,
      titleNe: o.titleNe,
      descriptionEn: o.descriptionEn,
      descriptionNe: o.descriptionNe,
      priceNpr: String(o.priceNpr),
      originalPriceNpr: String(o.originalPriceNpr || 0),
      unitLabel: o.unitLabel,
      stockOrAvailability: o.stockOrAvailability,
      imageUrl: o.imageUrl,
      isFeatured: o.isFeatured,
      isActive: o.isActive,
      sortOrder: String(o.sortOrder || 1),
    });
    setShowOffForm(true);
  };

  const handleSaveOffering = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offForm.businessId) {
      flashError('Please select a parent business.');
      return;
    }
    try {
      const endpoint = editingOffId
        ? `/api/business-offerings/${editingOffId}`
        : `/api/businesses/${offForm.businessId}/offerings`;
      const method = editingOffId ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...offForm,
          priceNpr: Number(offForm.priceNpr) || 0,
          originalPriceNpr: Number(offForm.originalPriceNpr) || 0,
          sortOrder: Number(offForm.sortOrder) || 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save item.');
      setShowOffForm(false);
      setEditingOffId(null);
      await Promise.all([loadAdminData(), refreshData()]);
      flashSuccess(editingOffId ? 'Product/Service updated.' : 'Product/Service created.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to save product/service.');
    }
  };

  const handleDeleteOffering = async (id: number) => {
    try {
      const res = await authFetch(`/api/business-offerings/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete item.');
      setConfirmDeleteOffId(null);
      await Promise.all([loadAdminData(), refreshData()]);
      flashSuccess('Product/Service deleted.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  // ==================== CATEGORY CRUD ====================
  const openAddCat = () => {
    setEditingCatId(null);
    setCatForm({
      slug: '',
      nameEn: '',
      nameNe: '',
      descriptionEn: '',
      descriptionNe: '',
      icon: 'Store',
      accentColor: '#EA580C',
      imageUrl: '',
      sortOrder: String(categories.length + 1),
      isActive: true,
    });
    setShowCatForm(true);
  };

  const openEditCat = (c: BusinessCategoryItem) => {
    setEditingCatId(c.id);
    setCatForm({
      slug: c.slug,
      nameEn: c.nameEn,
      nameNe: c.nameNe,
      descriptionEn: c.descriptionEn,
      descriptionNe: c.descriptionNe,
      icon: c.icon,
      accentColor: c.accentColor,
      imageUrl: c.imageUrl,
      sortOrder: String(c.sortOrder),
      isActive: c.isActive,
    });
    setShowCatForm(true);
  };

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const endpoint = editingCatId
        ? `/api/admin/business-categories/${editingCatId}`
        : '/api/admin/business-categories';
      const method = editingCatId ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...catForm,
          sortOrder: Number(catForm.sortOrder) || 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save category.');
      setShowCatForm(false);
      setEditingCatId(null);
      await Promise.all([loadAdminData(), refreshData()]);
      flashSuccess(editingCatId ? 'Category updated.' : 'Category created.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Category save failed.');
    }
  };

  const handleDeleteCat = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/business-categories/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete category.');
      setConfirmDeleteCatId(null);
      await Promise.all([loadAdminData(), refreshData()]);
      flashSuccess('Category deleted.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Category delete failed.');
    }
  };

  const handleSaveInquiry = async (id: number, status: string) => {
    try {
      const res = await authFetch(`/api/business-inquiries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ownerNotes: inqNotes[id] || '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update inquiry.');
      await loadAdminData();
      flashSuccess('Inquiry updated.');
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const filteredBusinesses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return businesses.filter((b) => {
      if (!q) return true;
      return `${b.businessNameEn} ${b.businessNameNe} ${b.streetAddress} ${b.categorySlug} ${b.ownerName} ${b.phone}`
        .toLowerCase()
        .includes(q);
    });
  }, [businesses, searchTerm]);

  const filteredOfferings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return offerings.filter((o) => {
      if (filterBizId && String(o.businessId) !== filterBizId) return false;
      if (!q) return true;
      return `${o.titleEn} ${o.titleNe} ${o.descriptionEn} ${o.categorySlug}`
        .toLowerCase()
        .includes(q);
    });
  }, [offerings, filterBizId, searchTerm]);

  const activeDistricts = useMemo(() => {
    if (!bizForm.provinceId) return districts;
    return districts.filter((d) => d.provinceId === Number(bizForm.provinceId));
  }, [districts, bizForm.provinceId]);

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-[#102A43]">
            {t(
              'Business Near Me · Full Directory, Categories, Products & Pricing CMS',
              'नजिकैको व्यवसाय · श्रेणी, पसल, सेवा र मूल्य प्रशासन कन्सोल'
            )}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {t(
              'Create, edit, verify, feature on Home, update prices, or delete any category, local business, product, service, and customer inquiry.',
              'कुनै पनि व्यवसाय श्रेणी, स्थानीय पसल, उत्पादन/सेवाको मूल्य र ग्राहक अनुरोध पूर्ण रूपमा नियन्त्रण गर्नुहोस्।'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddBiz}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('Post Business', 'नयाँ व्यवसाय')}</span>
          </button>
          <button
            type="button"
            onClick={() => openAddOffering()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('Add Product/Service', 'सेवा/सामान थप्नुहोस्')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('categories');
              openAddCat();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#102A43] text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('Add Category', 'श्रेणी थप्नुहोस्')}</span>
          </button>
        </div>
      </div>

      {localError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs flex justify-between">
          <span>{localError}</span>
          <button type="button" onClick={() => setLocalError('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {localSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs flex justify-between">
          <span>{localSuccess}</span>
          <button type="button" onClick={() => setLocalSuccess('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'businesses', icon: Store, label: `Businesses (${businesses.length})` },
              { key: 'offerings', icon: Package, label: `Products & Services (${offerings.length})` },
              { key: 'categories', icon: FolderKanban, label: `Categories (${categories.length})` },
              { key: 'inquiries', icon: Inbox, label: `Inquiries (${inquiries.length})` },
            ] as const
          ).map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.key}
                type="button"
                onClick={() => setSubTab(tb.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  subTab === tb.key
                    ? 'bg-[#102A43] text-white border-[#102A43]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tb.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter businesses or items..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      {/* Add / Edit Business Modal Card */}
      {showBizForm && (
        <form
          onSubmit={handleSaveBiz}
          className="bg-white border border-[#EA580C]/40 rounded-xl p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display font-bold text-base text-[#102A43]">
              {editingBizId ? 'Edit Local Business' : 'Create Local Business'}
            </h3>
            <button
              type="button"
              onClick={() => setShowBizForm(false)}
              className="text-xs text-slate-500"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <select
                value={bizForm.categorySlug}
                onChange={(e) => setBizForm({ ...bizForm, categorySlug: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Business Name (EN) *</label>
              <input
                type="text"
                value={bizForm.businessNameEn}
                onChange={(e) => setBizForm({ ...bizForm, businessNameEn: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Business Name (NE)</label>
              <input
                type="text"
                value={bizForm.businessNameNe}
                onChange={(e) => setBizForm({ ...bizForm, businessNameNe: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Owner Name</label>
              <input
                type="text"
                value={bizForm.ownerName}
                onChange={(e) => setBizForm({ ...bizForm, ownerName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Province</label>
              <select
                value={bizForm.provinceId}
                onChange={(e) =>
                  setBizForm({ ...bizForm, provinceId: e.target.value, districtId: '' })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              >
                <option value="">Select Province</option>
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">District</label>
              <select
                value={bizForm.districtId}
                onChange={(e) => setBizForm({ ...bizForm, districtId: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              >
                <option value="">Select District</option>
                {activeDistricts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone *</label>
              <input
                type="text"
                value={bizForm.phone}
                onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Street Address *</label>
              <input
                type="text"
                value={bizForm.streetAddress}
                onChange={(e) => setBizForm({ ...bizForm, streetAddress: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Municipality</label>
              <input
                type="text"
                value={bizForm.municipalityName}
                onChange={(e) => setBizForm({ ...bizForm, municipalityName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Opening Hours</label>
              <input
                type="text"
                value={bizForm.openingHours}
                onChange={(e) => setBizForm({ ...bizForm, openingHours: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tagline (EN)</label>
              <input
                type="text"
                value={bizForm.taglineEn}
                onChange={(e) => setBizForm({ ...bizForm, taglineEn: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold">Cover Photo URL</label>
                <label className="text-xs font-semibold text-[#EA580C] cursor-pointer inline-flex items-center gap-1">
                  <Upload className="w-3 h-3" />
                  <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUpload(e.target.files?.[0], (url) =>
                        setBizForm((prev) => ({ ...prev, coverImageUrl: url }))
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                value={bizForm.coverImageUrl}
                onChange={(e) => setBizForm({ ...bizForm, coverImageUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description (EN)</label>
            <textarea
              rows={2}
              value={bizForm.descriptionEn}
              onChange={(e) => setBizForm({ ...bizForm, descriptionEn: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={bizForm.deliveryAvailable}
                onChange={(e) => setBizForm({ ...bizForm, deliveryAvailable: e.target.checked })}
              />
              <span>Delivery Available</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={bizForm.homeServiceAvailable}
                onChange={(e) => setBizForm({ ...bizForm, homeServiceAvailable: e.target.checked })}
              />
              <span>Home Service Available</span>
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#159447]">
              <input
                type="checkbox"
                checked={bizForm.isVerified}
                onChange={(e) => setBizForm({ ...bizForm, isVerified: e.target.checked })}
              />
              <span>Verified Business</span>
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#EA580C]">
              <input
                type="checkbox"
                checked={bizForm.isFeaturedOnHome}
                onChange={(e) => setBizForm({ ...bizForm, isFeaturedOnHome: e.target.checked })}
              />
              <span>Featured on Home</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={bizForm.isActive}
                onChange={(e) => setBizForm({ ...bizForm, isActive: e.target.checked })}
              />
              <span>Active / Visible</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBizForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-bold"
            >
              {editingBizId ? 'Update Business' : 'Publish Business'}
            </button>
          </div>
        </form>
      )}

      {/* Add / Edit Offering Modal Card */}
      {showOffForm && (
        <form
          onSubmit={handleSaveOffering}
          className="bg-white border border-[#159447]/40 rounded-xl p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display font-bold text-base text-[#102A43]">
              {editingOffId ? 'Edit Product / Service & Price' : 'Add Product or Service'}
            </h3>
            <button
              type="button"
              onClick={() => setShowOffForm(false)}
              className="text-xs text-slate-500"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Business Storefront *</label>
              <select
                value={offForm.businessId}
                onChange={(e) => setOffForm({ ...offForm, businessId: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                disabled={Boolean(editingOffId)}
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.businessNameEn} ({b.streetAddress})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={offForm.offeringType}
                onChange={(e) =>
                  setOffForm({
                    ...offForm,
                    offeringType: e.target.value === 'service' ? 'service' : 'product',
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              >
                <option value="product">Product</option>
                <option value="service">Service</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={offForm.categorySlug}
                onChange={(e) => setOffForm({ ...offForm, categorySlug: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Title (EN) *</label>
              <input
                type="text"
                value={offForm.titleEn}
                onChange={(e) => setOffForm({ ...offForm, titleEn: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title (NE)</label>
              <input
                type="text"
                value={offForm.titleNe}
                onChange={(e) => setOffForm({ ...offForm, titleNe: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unit Label</label>
              <input
                type="text"
                value={offForm.unitLabel}
                onChange={(e) => setOffForm({ ...offForm, unitLabel: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Price (NPR) *</label>
              <input
                type="number"
                min={0}
                value={offForm.priceNpr}
                onChange={(e) => setOffForm({ ...offForm, priceNpr: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono-tabular"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Original Price (NPR)</label>
              <input
                type="number"
                min={0}
                value={offForm.originalPriceNpr}
                onChange={(e) => setOffForm({ ...offForm, originalPriceNpr: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Availability</label>
              <input
                type="text"
                value={offForm.stockOrAvailability}
                onChange={(e) => setOffForm({ ...offForm, stockOrAvailability: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold">Photo URL</label>
                <label className="text-xs font-semibold text-[#159447] cursor-pointer">
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUpload(e.target.files?.[0], (url) =>
                        setOffForm((prev) => ({ ...prev, imageUrl: url }))
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                value={offForm.imageUrl}
                onChange={(e) => setOffForm({ ...offForm, imageUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description (EN)</label>
            <textarea
              rows={2}
              value={offForm.descriptionEn}
              onChange={(e) => setOffForm({ ...offForm, descriptionEn: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={offForm.isFeatured}
                  onChange={(e) => setOffForm({ ...offForm, isFeatured: e.target.checked })}
                />
                <span>Featured Item</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={offForm.isActive}
                  onChange={(e) => setOffForm({ ...offForm, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowOffForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#159447] text-white text-xs font-bold"
              >
                {editingOffId ? 'Save Price & Details' : 'Publish Item'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Add / Edit Category Modal Card */}
      {showCatForm && (
        <form
          onSubmit={handleSaveCat}
          className="bg-white border border-[#102A43]/30 rounded-xl p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display font-bold text-base text-[#102A43]">
              {editingCatId ? 'Edit Business Category' : 'Add Business Category'}
            </h3>
            <button
              type="button"
              onClick={() => setShowCatForm(false)}
              className="text-xs text-slate-500"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Slug *</label>
              <input
                type="text"
                value={catForm.slug}
                onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                placeholder="e.g. bakery-sweets"
                disabled={Boolean(editingCatId)}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                required={!editingCatId}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category Name (EN) *</label>
              <input
                type="text"
                value={catForm.nameEn}
                onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category Name (NE)</label>
              <input
                type="text"
                value={catForm.nameNe}
                onChange={(e) => setCatForm({ ...catForm, nameNe: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Accent Color</label>
                <input
                  type="color"
                  value={catForm.accentColor}
                  onChange={(e) => setCatForm({ ...catForm, accentColor: e.target.value })}
                  className="w-full h-9 rounded border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Order</label>
                <input
                  type="number"
                  value={catForm.sortOrder}
                  onChange={(e) => setCatForm({ ...catForm, sortOrder: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={catForm.descriptionEn}
              onChange={(e) => setCatForm({ ...catForm, descriptionEn: e.target.value })}
              placeholder="Category description (EN)"
              className="w-full px-3 py-2 text-xs bg-[#F5F8FC] border border-slate-200 rounded-lg"
            />
            <div className="flex items-center justify-end gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={catForm.isActive}
                  onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#102A43] text-white text-xs font-bold"
              >
                {editingCatId ? 'Update Category' : 'Create Category'}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {/* TAB 1: BUSINESSES */}
          {subTab === 'businesses' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F8FC] text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Business</th>
                    <th className="py-3 px-4">Category & Location</th>
                    <th className="py-3 px-4">Items</th>
                    <th className="py-3 px-4">Flags</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBusinesses.map((b) => {
                    const count = offerings.filter((o) => o.businessId === b.id).length;
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <SafeImage
                                src={getSafeUrl(b.coverImageUrl || b.logoUrl) || FALLBACK_IMG}
                                alt={b.businessNameEn}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div>
                              <div className="font-bold text-[#102A43]">{b.businessNameEn}</div>
                              <div className="text-[11px] text-slate-500">
                                {b.ownerName} · {b.phone}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#EA580C]">{b.categorySlug}</div>
                          <div className="text-[11px] text-slate-500">{b.streetAddress}</div>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular font-semibold">
                          <button
                            type="button"
                            onClick={() => openAddOffering(b.id)}
                            className="text-[#2385D1] hover:underline"
                          >
                            {count} items (+ Add)
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => quickToggleBizFlag(b, 'isVerified')}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                b.isVerified
                                  ? 'bg-emerald-50 border-emerald-200 text-[#159447]'
                                  : 'bg-white border-slate-200 text-slate-500'
                              }`}
                            >
                              <BadgeCheck className="w-3 h-3" />
                              {b.isVerified ? 'Verified' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              onClick={() => quickToggleBizFlag(b, 'isFeaturedOnHome')}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                b.isFeaturedOnHome
                                  ? 'bg-amber-50 border-amber-200 text-[#EA580C]'
                                  : 'bg-white border-slate-200 text-slate-500'
                              }`}
                            >
                              <Star className="w-3 h-3" />
                              Home
                            </button>
                            <button
                              type="button"
                              onClick={() => quickToggleBizFlag(b, 'isActive')}
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                b.isActive
                                  ? 'bg-slate-800 text-white border-slate-800'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {b.isActive ? 'Active' : 'Hidden'}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <Link
                            to={`/business-near-me/${b.slug}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-[#102A43]"
                          >
                            <ExternalLink className="w-3 h-3" />
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditBiz(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-[#2385D1] font-semibold"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          {confirmDeleteBizId === b.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteBiz(b.id)}
                                className="px-2.5 py-1 rounded bg-rose-600 text-white font-bold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteBizId(null)}
                                className="px-2 py-1 rounded border border-slate-200"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBizId(b.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 text-rose-600"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: PRODUCTS & SERVICES */}
          {subTab === 'offerings' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={filterBizId}
                  onChange={(e) => setFilterBizId(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="">All Businesses</option>
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.businessNameEn}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => openAddOffering(filterBizId ? Number(filterBizId) : undefined)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#159447] text-white text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product / Service</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F8FC] text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Product / Service</th>
                      <th className="py-3 px-4">Business</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Price (NPR)</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOfferings.map((o) => {
                      const parent = businesses.find((b) => b.id === o.businessId);
                      return (
                        <tr key={o.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#102A43]">{o.titleEn}</div>
                            <div className="text-[11px] text-slate-500">
                              {o.unitLabel} · {o.stockOrAvailability}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {parent?.businessNameEn || `#${o.businessId}`}
                          </td>
                          <td className="py-3 px-4 capitalize font-semibold">{o.offeringType}</td>
                          <td className="py-3 px-4 font-mono-tabular font-bold text-[#EA580C]">
                            NPR {o.priceNpr.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => openEditOffering(o)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-[#2385D1] font-semibold"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit Price/Details
                            </button>
                            {confirmDeleteOffId === o.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOffering(o.id)}
                                  className="px-2.5 py-1 rounded bg-rose-600 text-white font-bold"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteOffId(null)}
                                  className="px-2 py-1 rounded border border-slate-200"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteOffId(o.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 text-rose-600"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: CATEGORIES */}
          {subTab === 'categories' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F8FC] text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono-tabular">{c.sortOrder}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#102A43]">{c.nameEn}</div>
                        <div className="text-[11px] text-slate-500">{c.nameNe}</div>
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-500">{c.slug}</td>
                      <td className="py-3 px-4">
                        {c.isActive ? (
                          <span className="text-[#159447] font-semibold">Active</span>
                        ) : (
                          <span className="text-slate-400">Hidden</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditCat(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-[#2385D1] font-semibold"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        {confirmDeleteCatId === c.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteCat(c.id)}
                              className="px-2.5 py-1 rounded bg-rose-600 text-white font-bold"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(null)}
                              className="px-2 py-1 rounded border border-slate-200"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCatId(c.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 text-rose-600"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: INQUIRIES */}
          {subTab === 'inquiries' && (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {inquiries.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No customer inquiries submitted yet.
                </div>
              ) : (
                inquiries.map((inq) => {
                  const parent = businesses.find((b) => b.id === inq.businessId);
                  return (
                    <div
                      key={inq.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-mono-tabular text-slate-500">
                          {inq.referenceNo} · {parent?.businessNameEn || `Biz #${inq.businessId}`}
                        </div>
                        <div className="font-bold text-[#102A43]">
                          {inq.customerName} ({inq.customerPhone}) · Qty {inq.quantity}
                        </div>
                        {inq.message && <div className="text-slate-600">{inq.message}</div>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={inqNotes[inq.id] ?? ''}
                          onChange={(e) =>
                            setInqNotes((prev) => ({ ...prev, [inq.id]: e.target.value }))
                          }
                          placeholder="Notes..."
                          className="px-2.5 py-1.5 border border-slate-200 rounded bg-[#F5F8FC]"
                        />
                        <select
                          value={inq.status}
                          onChange={(e) => handleSaveInquiry(inq.id, e.target.value)}
                          className="px-2.5 py-1.5 border border-slate-200 rounded bg-[#F5F8FC] font-semibold"
                        >
                          <option value="pending">pending</option>
                          <option value="contacted">contacted</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleSaveInquiry(inq.id, inq.status)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#102A43] text-white font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
