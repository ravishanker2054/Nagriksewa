import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  ExternalLink,
  FolderKanban,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from './SafeImage';
import { getSafeUrl } from '../lib/media';
import type {
  LocalServiceCategoryItem,
  LocalServiceListingItem,
} from '../pages/ServiceBookingsPortalPage';

interface AdminLocalServicesManagerProps {
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

const FALLBACK_IMG = '/src/assets/images/biz_hardware_auto_nepal_1796644321421.jpg';

const ICON_OPTIONS = ['Camera', 'Car', 'Zap', 'Wrench', 'Droplets', 'Wind', 'Paintbrush', 'Truck', 'Shield', 'Sparkles'];

export function AdminLocalServicesManager({
  onSuccess,
  onError,
}: AdminLocalServicesManagerProps) {
  const { authFetch } = useAuth();
  const { provinces, districts } = useData();
  const { t } = useLanguage();

  const [subTab, setSubTab] = useState<'services' | 'categories'>('services');
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<LocalServiceCategoryItem[]>([]);
  const [services, setServices] = useState<LocalServiceListingItem[]>([]);

  const [localError, setLocalError] = useState('');
  const [localSuccess, setLocalSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [uploading, setUploading] = useState(false);

  // Service Form State
  const [showSvcForm, setShowSvcForm] = useState(false);
  const [editingSvcId, setEditingSvcId] = useState<number | null>(null);
  const [confirmDeleteSvcId, setConfirmDeleteSvcId] = useState<number | null>(null);
  const [svcForm, setSvcForm] = useState({
    categorySlug: 'cameraman-photography',
    providerName: '',
    titleEn: '',
    titleNe: '',
    taglineEn: '',
    taglineNe: '',
    descriptionEn: '',
    descriptionNe: '',
    priceNpr: '1000',
    unitLabel: 'Per Visit',
    availabilityLabel: 'Available Today',
    provinceId: '',
    districtId: '',
    municipalityName: '',
    streetAddress: '',
    phone: '',
    whatsapp: '',
    imageUrl: '',
    isVerified: true,
    isFeatured: true,
    isActive: true,
    sortOrder: '10',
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
    icon: 'Wrench',
    accentColor: '#1877F2',
    imageUrl: '',
    sortOrder: '11',
    isActive: true,
  });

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

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/local-services');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load Local Services CMS.');
      setCategories(data.categories || []);
      setServices(data.services || []);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to load Local Services data.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpload = async (file: File | undefined, onDone: (url: string) => void) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/local-services/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onDone(data.imageUrl);
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const openNewService = () => {
    setEditingSvcId(null);
    setSvcForm({
      categorySlug: categories[0]?.slug || 'cameraman-photography',
      providerName: '',
      titleEn: '',
      titleNe: '',
      taglineEn: '',
      taglineNe: '',
      descriptionEn: '',
      descriptionNe: '',
      priceNpr: '1000',
      unitLabel: 'Per Visit',
      availabilityLabel: 'Available Today',
      provinceId: '',
      districtId: '',
      municipalityName: '',
      streetAddress: '',
      phone: '',
      whatsapp: '',
      imageUrl: '',
      isVerified: true,
      isFeatured: true,
      isActive: true,
      sortOrder: '10',
    });
    setShowSvcForm(true);
  };

  const startEditService = (svc: LocalServiceListingItem) => {
    setEditingSvcId(svc.id);
    setSvcForm({
      categorySlug: svc.categorySlug,
      providerName: svc.providerName,
      titleEn: svc.titleEn,
      titleNe: svc.titleNe,
      taglineEn: svc.taglineEn,
      taglineNe: svc.taglineNe,
      descriptionEn: svc.descriptionEn,
      descriptionNe: svc.descriptionNe,
      priceNpr: String(svc.priceNpr),
      unitLabel: svc.unitLabel,
      availabilityLabel: svc.availabilityLabel,
      provinceId: svc.provinceId ? String(svc.provinceId) : '',
      districtId: svc.districtId ? String(svc.districtId) : '',
      municipalityName: svc.municipalityName,
      streetAddress: svc.streetAddress,
      phone: svc.phone,
      whatsapp: svc.whatsapp,
      imageUrl: svc.imageUrl,
      isVerified: svc.isVerified,
      isFeatured: svc.isFeatured,
      isActive: svc.isActive,
      sortOrder: String(svc.sortOrder),
    });
    setShowSvcForm(true);
  };

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...svcForm,
        priceNpr: Number(svcForm.priceNpr || 0),
        provinceId: svcForm.provinceId ? Number(svcForm.provinceId) : null,
        districtId: svcForm.districtId ? Number(svcForm.districtId) : null,
        sortOrder: Number(svcForm.sortOrder || 10),
      };
      const url =
        editingSvcId !== null ? `/api/admin/local-services/${editingSvcId}` : '/api/admin/local-services';
      const method = editingSvcId !== null ? 'PATCH' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save service.');
      flashSuccess(
        editingSvcId !== null ? 'Local service updated.' : 'Local service added.'
      );
      setShowSvcForm(false);
      setEditingSvcId(null);
      await loadData();
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to save local service.');
    }
  };

  const deleteService = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/local-services/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to delete service.');
      setConfirmDeleteSvcId(null);
      flashSuccess('Local service deleted.');
      await loadData();
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to delete service.');
    }
  };

  const openNewCategory = () => {
    setEditingCatId(null);
    setCatForm({
      slug: '',
      nameEn: '',
      nameNe: '',
      descriptionEn: '',
      descriptionNe: '',
      icon: 'Wrench',
      accentColor: '#1877F2',
      imageUrl: '',
      sortOrder: String(categories.length + 1),
      isActive: true,
    });
    setShowCatForm(true);
  };

  const startEditCategory = (cat: LocalServiceCategoryItem) => {
    setEditingCatId(cat.id);
    setCatForm({
      slug: cat.slug,
      nameEn: cat.nameEn,
      nameNe: cat.nameNe,
      descriptionEn: cat.descriptionEn,
      descriptionNe: cat.descriptionNe,
      icon: cat.icon,
      accentColor: cat.accentColor,
      imageUrl: cat.imageUrl,
      sortOrder: String(cat.sortOrder),
      isActive: cat.isActive,
    });
    setShowCatForm(true);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...catForm,
        sortOrder: Number(catForm.sortOrder || 10),
      };
      const url =
        editingCatId !== null
          ? `/api/admin/local-service-categories/${editingCatId}`
          : '/api/admin/local-service-categories';
      const method = editingCatId !== null ? 'PATCH' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save category.');
      flashSuccess(
        editingCatId !== null ? 'Service category updated.' : 'Service category added.'
      );
      setShowCatForm(false);
      setEditingCatId(null);
      await loadData();
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to save category.');
    }
  };

  const deleteCategory = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/local-service-categories/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to delete category.');
      setConfirmDeleteCatId(null);
      flashSuccess('Service category deleted.');
      await loadData();
    } catch (err: unknown) {
      flashError(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  const filteredServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return services.filter((s) => {
      if (catFilter !== 'all' && s.categorySlug !== catFilter) return false;
      if (q) {
        const hay = `${s.titleEn} ${s.providerName} ${s.streetAddress} ${s.phone} ${s.categorySlug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [services, catFilter, searchTerm]);

  const filteredDistricts = useMemo(() => {
    if (!svcForm.provinceId) return districts;
    return districts.filter((d) => d.provinceId === Number(svcForm.provinceId));
  }, [districts, svcForm.provinceId]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-[#102A43]">
            {t('Local Services & Service Categories CMS', 'स्थानीय सेवा र वर्ग व्यवस्थापन')}
          </h2>
          <p className="text-xs text-slate-500">
            Add, edit/update, verify, or delete local service listings (Cameraman, Scorpio, EV Gadi, Electrician, Plumber, etc.) and manage all categories separately.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F5F8FC] border border-slate-200 text-xs font-bold text-[#102A43]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Public Directory</span>
          </Link>
          <button
            type="button"
            onClick={() => setSubTab('services')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
              subTab === 'services'
                ? 'bg-[#1877F2] text-white'
                : 'bg-[#F5F8FC] text-[#102A43] border border-slate-200'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Service Listings ({services.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
              subTab === 'categories'
                ? 'bg-[#159447] text-white'
                : 'bg-[#F5F8FC] text-[#102A43] border border-slate-200'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>Categories ({categories.length})</span>
          </button>
        </div>
      </div>

      {localError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {localError}
        </div>
      )}
      {localSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {localSuccess}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Loading local services data...
        </div>
      ) : subTab === 'services' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search title, provider, phone, address..."
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={openNewService}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Local Service</span>
            </button>
          </div>

          {showSvcForm && (
            <form
              onSubmit={saveService}
              className="bg-white border-2 border-[#1877F2]/40 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#102A43]">
                  {editingSvcId !== null ? `Edit Service #${editingSvcId}` : 'Add New Local Service'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSvcForm(false)}
                  className="p-1 text-slate-500 hover:text-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Category *</label>
                  <select
                    value={svcForm.categorySlug}
                    onChange={(e) => setSvcForm({ ...svcForm, categorySlug: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Service Title (EN) *</label>
                  <input
                    required
                    value={svcForm.titleEn}
                    onChange={(e) => setSvcForm({ ...svcForm, titleEn: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Service Title (NE)</label>
                  <input
                    value={svcForm.titleNe}
                    onChange={(e) => setSvcForm({ ...svcForm, titleNe: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Provider Name</label>
                  <input
                    value={svcForm.providerName}
                    onChange={(e) => setSvcForm({ ...svcForm, providerName: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone (Call Now) *</label>
                  <input
                    required
                    value={svcForm.phone}
                    onChange={(e) => setSvcForm({ ...svcForm, phone: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Address *</label>
                  <input
                    required
                    value={svcForm.streetAddress}
                    onChange={(e) => setSvcForm({ ...svcForm, streetAddress: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Rate (NPR)</label>
                  <input
                    type="number"
                    min={0}
                    value={svcForm.priceNpr}
                    onChange={(e) => setSvcForm({ ...svcForm, priceNpr: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Rate Unit</label>
                  <input
                    value={svcForm.unitLabel}
                    onChange={(e) => setSvcForm({ ...svcForm, unitLabel: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Availability</label>
                  <input
                    value={svcForm.availabilityLabel}
                    onChange={(e) => setSvcForm({ ...svcForm, availabilityLabel: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Province</label>
                  <select
                    value={svcForm.provinceId}
                    onChange={(e) => setSvcForm({ ...svcForm, provinceId: e.target.value, districtId: '' })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  >
                    <option value="">All / Optional</option>
                    {provinces.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">District</label>
                  <select
                    value={svcForm.districtId}
                    onChange={(e) => setSvcForm({ ...svcForm, districtId: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  >
                    <option value="">All / Optional</option>
                    {filteredDistricts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={svcForm.sortOrder}
                    onChange={(e) => setSvcForm({ ...svcForm, sortOrder: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 font-mono-tabular"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold mb-1">Photo URL / Upload</label>
                  <div className="flex items-center gap-2">
                    <input
                      value={svcForm.imageUrl}
                      onChange={(e) => setSvcForm({ ...svcForm, imageUrl: e.target.value })}
                      placeholder="/src/assets/images/..."
                      className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 bg-[#102A43] text-white rounded-lg cursor-pointer font-semibold">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? '...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) =>
                          handleUpload(e.target.files?.[0], (url) =>
                            setSvcForm((prev) => ({ ...prev, imageUrl: url }))
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold mb-1">Description (EN)</label>
                  <textarea
                    rows={2}
                    value={svcForm.descriptionEn}
                    onChange={(e) =>
                      setSvcForm({
                        ...svcForm,
                        descriptionEn: e.target.value,
                        taglineEn: e.target.value.slice(0, 140),
                      })
                    }
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-3 flex flex-wrap gap-5 pt-1 font-semibold text-[#102A43]">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={svcForm.isVerified}
                      onChange={(e) => setSvcForm({ ...svcForm, isVerified: e.target.checked })}
                      className="accent-[#159447]"
                    />
                    <span>Verified Badge</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={svcForm.isFeatured}
                      onChange={(e) => setSvcForm({ ...svcForm, isFeatured: e.target.checked })}
                      className="accent-[#159447]"
                    />
                    <span>Featured</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={svcForm.isActive}
                      onChange={(e) => setSvcForm({ ...svcForm, isActive: e.target.checked })}
                      className="accent-[#159447]"
                    />
                    <span>Active Publicly</span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold"
              >
                {editingSvcId !== null ? 'Save Service Changes' : 'Create Local Service'}
              </button>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {filteredServices.map((svc) => (
              <div key={svc.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SafeImage
                    src={getSafeUrl(svc.imageUrl) || FALLBACK_IMG}
                    alt={svc.titleEn}
                    className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#102A43] truncate">{svc.titleEn}</span>
                      {svc.isVerified && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#159447]">
                          <BadgeCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                      {!svc.isActive && <span className="text-[11px] text-red-600 font-bold">Inactive</span>}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span>{svc.categorySlug}</span>
                      <span>· NPR {svc.priceNpr.toLocaleString()} ({svc.unitLabel})</span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Phone className="w-3 h-3" /> {svc.phone}
                      </span>
                      <span>· {svc.streetAddress}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditService(svc)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43]"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  {confirmDeleteSvcId === svc.id ? (
                    <span className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => deleteService(svc.id)}
                        className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSvcId(null)}
                        className="px-2 py-1.5 rounded border border-slate-200 text-xs"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSvcId(svc.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-red-200 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div className="text-sm font-bold text-[#102A43]">
              Service Categories ({categories.length})
            </div>
            <button
              type="button"
              onClick={openNewCategory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Service Category</span>
            </button>
          </div>

          {showCatForm && (
            <form
              onSubmit={saveCategory}
              className="bg-white border-2 border-[#159447]/40 rounded-xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#102A43]">
                  {editingCatId !== null ? `Edit Category #${editingCatId}` : 'Add Service Category'}
                </h3>
                <button type="button" onClick={() => setShowCatForm(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Name (English) *</label>
                  <input
                    required
                    value={catForm.nameEn}
                    onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Name (Nepali)</label>
                  <input
                    value={catForm.nameNe}
                    onChange={(e) => setCatForm({ ...catForm, nameNe: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Slug</label>
                  <input
                    value={catForm.slug}
                    disabled={editingCatId !== null}
                    placeholder="auto-generated if empty"
                    onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Icon</label>
                  <select
                    value={catForm.icon}
                    onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Accent Color</label>
                  <input
                    type="color"
                    value={catForm.accentColor}
                    onChange={(e) => setCatForm({ ...catForm, accentColor: e.target.value })}
                    className="w-full h-9 bg-[#F5F8FC] border border-slate-200 rounded-lg px-1"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={catForm.sortOrder}
                    onChange={(e) => setCatForm({ ...catForm, sortOrder: e.target.value })}
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 font-mono-tabular"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="inline-flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={catForm.isActive}
                      onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                      className="accent-[#159447]"
                    />
                    <span>Active Publicly</span>
                  </label>
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#159447] text-white font-bold"
              >
                {editingCatId !== null ? 'Save Category Changes' : 'Create Category'}
              </button>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {categories.map((cat) => (
              <div key={cat.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#102A43]">
                    {cat.nameEn} · <span className="text-slate-500">{cat.nameNe}</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono-tabular">
                    slug: {cat.slug} · icon: {cat.icon} · order: {cat.sortOrder}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditCategory(cat)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43]"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  {confirmDeleteCatId === cat.id ? (
                    <span className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => deleteCategory(cat.id)}
                        className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCatId(null)}
                        className="px-2 py-1.5 rounded border border-slate-200 text-xs"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCatId(cat.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-red-200 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
