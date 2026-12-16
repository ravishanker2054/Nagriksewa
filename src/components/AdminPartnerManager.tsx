import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from './SafeImage';

export interface AdminPartnerItem {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  officeName: string;
  officeAddress: string;
  partnerPosition: string;
  headline: string;
  bio: string;
  expertise: string;
  avatarUrl: string;
  clientsFound: number;
  commissionFeeNpr: number;
  workDoneCount: number;
  isPartnerFeatured: boolean;
  isMentor: boolean;
  isActive: boolean;
  role: string;
  followersCount: number;
  postsCount: number;
  repliesCount: number;
}

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  officeName: '',
  officeAddress: '',
  partnerPosition: '',
  headline: '',
  expertise: '',
  bio: '',
  avatarUrl: '',
  clientsFound: '0',
  commissionFeeNpr: '0',
  workDoneCount: '0',
  isPartnerFeatured: true,
  isMentor: true,
};

export function AdminPartnerManager({
  onPartnerChanged,
  onOpenUsersTab,
}: {
  onPartnerChanged?: () => void;
  onOpenUsersTab?: () => void;
}) {
  const { authFetch } = useAuth();
  const { t } = useLanguage();

  const [partners, setPartners] = useState<AdminPartnerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'partners' | 'featured' | 'all_users'>('partners');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ ...EMPTY_FORM });
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmResetProgressId, setConfirmResetProgressId] = useState<number | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState<'create' | 'edit' | null>(null);
  const [saving, setSaving] = useState(false);

  const loadPartners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/partners');
      if (res.ok) {
        const data = await res.json();
        setPartners(data.partners || []);
      }
    } catch {
      setError('Unable to load Our Partner list.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  const filteredPartners = useMemo(() => {
    let list = partners;
    if (filterMode === 'partners') {
      list = list.filter((p) => p.isMentor);
    } else if (filterMode === 'featured') {
      list = list.filter((p) => p.isMentor && p.isPartnerFeatured);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        `${p.fullName} ${p.email} ${p.address} ${p.officeName} ${p.officeAddress} ${p.partnerPosition} ${p.headline}`
          .toLowerCase()
          .includes(q)
      );
    }
    return list;
  }, [partners, filterMode, search]);

  const totalStats = useMemo(() => {
    const active = partners.filter((p) => p.isMentor);
    return {
      totalPartners: active.length,
      featuredCount: active.filter((p) => p.isPartnerFeatured).length,
      clientsFound: active.reduce((acc, p) => acc + Number(p.clientsFound || 0), 0),
      workDone: active.reduce((acc, p) => acc + Number(p.workDoneCount || 0), 0),
      commissionNpr: active.reduce((acc, p) => acc + Number(p.commissionFeeNpr || 0), 0),
    };
  }, [partners]);

  const handlePhotoUpload = async (file: File | undefined, target: 'create' | 'edit') => {
    if (!file) return;
    setUploadingPhoto(target);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (target === 'create') {
        setCreateForm((prev) => ({ ...prev, avatarUrl: data.url }));
      } else {
        setEditForm((prev) => ({ ...prev, avatarUrl: data.url }));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(null);
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.fullName.trim()) {
      setError('Partner full name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await authFetch('/api/admin/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...createForm,
          clientsFound: Number(createForm.clientsFound) || 0,
          commissionFeeNpr: Number(createForm.commissionFeeNpr) || 0,
          workDoneCount: Number(createForm.workDoneCount) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Create failed.');
      setCreateForm({ ...EMPTY_FORM });
      setShowCreate(false);
      setMessage(`Partner "${data.partner?.fullName}" added to Our Partner.`);
      await loadPartners();
      onPartnerChanged?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add partner.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p: AdminPartnerItem) => {
    setEditingId(p.id);
    setConfirmDeleteId(null);
    setConfirmResetProgressId(null);
    setEditForm({
      fullName: p.fullName || '',
      email: p.email || '',
      phone: p.phone || '',
      address: p.address || '',
      officeName: p.officeName || '',
      officeAddress: p.officeAddress || '',
      partnerPosition: p.partnerPosition || '',
      headline: p.headline || '',
      expertise: p.expertise || '',
      bio: p.bio || '',
      avatarUrl: p.avatarUrl || '',
      clientsFound: String(p.clientsFound ?? 0),
      commissionFeeNpr: String(p.commissionFeeNpr ?? 0),
      workDoneCount: String(p.workDoneCount ?? 0),
      isPartnerFeatured: Boolean(p.isPartnerFeatured),
      isMentor: Boolean(p.isMentor),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await authFetch(`/api/admin/partners/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          clientsFound: Number(editForm.clientsFound) || 0,
          commissionFeeNpr: Number(editForm.commissionFeeNpr) || 0,
          workDoneCount: Number(editForm.workDoneCount) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      setEditingId(null);
      setMessage(`Updated "${data.partner?.fullName}" profile & progress metrics.`);
      await loadPartners();
      onPartnerChanged?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save partner.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (p: AdminPartnerItem, field: 'isPartnerFeatured' | 'isMentor') => {
    const res = await authFetch(`/api/admin/partners/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !p[field] }),
    });
    if (res.ok) {
      await loadPartners();
      onPartnerChanged?.();
    }
  };

  const handleResetProgress = async (id: number) => {
    const res = await authFetch(`/api/admin/partners/${id}/progress`, { method: 'DELETE' });
    if (res.ok) {
      setConfirmResetProgressId(null);
      setMessage('Partner progress counters (Clients, Work Done, Commission) reset to 0.');
      await loadPartners();
      onPartnerChanged?.();
    }
  };

  const handleDeletePartner = async (id: number) => {
    const res = await authFetch(`/api/admin/partners/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setConfirmDeleteId(null);
      setMessage(
        data.hardDeleted
          ? 'Partner profile deleted permanently.'
          : 'User removed from Our Partner directory.'
      );
      await loadPartners();
      onPartnerChanged?.();
    } else {
      setError(data.error || 'Unable to remove partner.');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#159447]" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('Our Partner Directory & Progress Manager', 'हाम्रो साझेदार तथा प्रगति व्यवस्थापन')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              'Add or edit partners (Name, Address, Office Name, Office Address, Position, Photo), highlight partners on Home, and add/update/reset Clients Found, Work Done & Commission Fee.',
              'साझेदारको नाम, ठेगाना, कार्यालयको नाम, ठेगाना, पद, फोटो तथा ग्राहक संख्या, सम्पन्न कार्य र कमिसन शुल्क व्यवस्थापन गर्नुहोस्।'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenUsersTab && (
            <button
              type="button"
              onClick={onOpenUsersTab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F5F8FC] hover:bg-slate-200 border border-slate-300 text-[#0B2D6B] text-xs font-semibold rounded-lg transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t('User Accounts', 'प्रयोगकर्ता खाताहरू')}</span>
            </button>
          )}
          <Link
            to="/partners"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t('Live Our Partners', 'सार्वजनिक साझेदार पृष्ठ')}</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setShowCreate((v) => !v);
              setEditingId(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold rounded-lg transition-colors"
          >
            {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showCreate ? t('Close Form', 'फर्म बन्द') : t('Add New Partner', 'नयाँ साझेदार थप्नुहोस्')}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] text-slate-500">{t('Active Partners', 'सक्रिय साझेदार')}</div>
          <div className="font-mono-tabular font-bold text-lg text-[#102A43]">{totalStats.totalPartners}</div>
        </div>
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] text-slate-500">{t('Highlighted', 'विशेष साझेदार')}</div>
          <div className="font-mono-tabular font-bold text-lg text-amber-600">{totalStats.featuredCount}</div>
        </div>
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] text-slate-500">{t('Total Clients Found', 'कुल ग्राहक संख्या')}</div>
          <div className="font-mono-tabular font-bold text-lg text-[#102A43]">
            {totalStats.clientsFound.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] text-slate-500">{t('Total Work Done', 'कुल सम्पन्न कार्य')}</div>
          <div className="font-mono-tabular font-bold text-lg text-[#159447]">
            {totalStats.workDone.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 col-span-2 sm:col-span-1">
          <div className="text-[11px] text-slate-500">{t('Total Commission', 'कुल कमिसन')}</div>
          <div className="font-mono-tabular font-bold text-lg text-[#2385D1]">
            NPR {totalStats.commissionNpr.toLocaleString()}
          </div>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-[#E9F7EE] border border-[#159447]/30 rounded-lg text-xs text-[#102A43]">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Create New Partner Form */}
      {showCreate && (
        <form
          onSubmit={handleCreatePartner}
          className="bg-[#F8FAFC] border border-[#159447]/40 rounded-xl p-5 space-y-4"
        >
          <h3 className="font-display font-bold text-sm text-[#102A43]">
            {t('Add New Partner Profile & Progress', 'नयाँ साझेदार प्रोफाइल थप्नुहोस्')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={createForm.fullName}
                onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                placeholder="e.g. Hari Bahadur Basnet"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Position / Role</label>
              <input
                type="text"
                value={createForm.partnerPosition}
                onChange={(e) => setCreateForm({ ...createForm, partnerPosition: e.target.value })}
                placeholder="e.g. Senior Documentation Partner"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Personal Address</label>
              <input
                type="text"
                value={createForm.address}
                onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                placeholder="e.g. Baneshwor, Kathmandu"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Office Name</label>
              <input
                type="text"
                value={createForm.officeName}
                onChange={(e) => setCreateForm({ ...createForm, officeName: e.target.value })}
                placeholder="e.g. Everest Citizen Consultancy"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Office Address</label>
              <input
                type="text"
                value={createForm.officeAddress}
                onChange={(e) => setCreateForm({ ...createForm, officeAddress: e.target.value })}
                placeholder="e.g. Putalisadak-31, Kathmandu"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Contact Email / Phone</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="partner@..."
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  placeholder="98..."
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Headline</label>
              <input
                type="text"
                value={createForm.headline}
                onChange={(e) => setCreateForm({ ...createForm, headline: e.target.value })}
                placeholder="e.g. PAN, Tax & Passport Guide"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Expertise Topics</label>
              <input
                type="text"
                value={createForm.expertise}
                onChange={(e) => setCreateForm({ ...createForm, expertise: e.target.value })}
                placeholder="e.g. Malpot, OCR, Lok Sewa"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Partner Photo URL or Upload</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={createForm.avatarUrl}
                  onChange={(e) => setCreateForm({ ...createForm, avatarUrl: e.target.value })}
                  placeholder="https://... or /src/..."
                  className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                />
                <label className="inline-flex items-center gap-1 px-2.5 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto === 'create' ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'create')}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-[11px] font-semibold text-[#102A43] mb-1">Clients Found</label>
              <input
                type="number"
                min={0}
                value={createForm.clientsFound}
                onChange={(e) => setCreateForm({ ...createForm, clientsFound: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#159447] mb-1">Work Done Count</label>
              <input
                type="number"
                min={0}
                value={createForm.workDoneCount}
                onChange={(e) => setCreateForm({ ...createForm, workDoneCount: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#2385D1] mb-1">Commission Fee (NPR)</label>
              <input
                type="number"
                min={0}
                value={createForm.commissionFeeNpr}
                onChange={(e) => setCreateForm({ ...createForm, commissionFeeNpr: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
              />
            </div>
            <div className="flex flex-col justify-center gap-1.5 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] cursor-pointer">
                <input
                  type="checkbox"
                  checked={createForm.isPartnerFeatured}
                  onChange={(e) => setCreateForm({ ...createForm, isPartnerFeatured: e.target.checked })}
                  className="accent-amber-500"
                />
                <span>Highlight on Home</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] cursor-pointer">
                <input
                  type="checkbox"
                  checked={createForm.isMentor}
                  onChange={(e) => setCreateForm({ ...createForm, isMentor: e.target.checked })}
                  className="accent-[#159447]"
                />
                <span>Active in Our Partner</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Short Bio</label>
            <textarea
              rows={2}
              value={createForm.bio}
              onChange={(e) => setCreateForm({ ...createForm, bio: e.target.value })}
              placeholder="Services and assistance offered by this partner..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Create Partner'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5">
          {(
            [
              { id: 'partners', label: 'Our Partners' },
              { id: 'featured', label: 'Highlighted' },
              { id: 'all_users', label: 'All Members' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filterMode === tab.id
                  ? 'bg-[#102A43] text-white'
                  : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Filter partners by name, office, position, address...', 'नाम, कार्यालय वा ठेगाना खोज्नुहोस्...')}
            className="w-full bg-[#F8FAFC] border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-[#102A43]"
          />
        </div>
      </div>

      {/* Partners List */}
      {loading ? (
        <div className="h-32 bg-slate-50 rounded-xl animate-pulse" />
      ) : filteredPartners.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
          No partners matched your current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPartners.map((p) => {
            const safeAvatar = getSafeUrl(p.avatarUrl);
            const isEditing = editingId === p.id;

            return (
              <div
                key={p.id}
                className={`border rounded-xl p-4 space-y-3 transition-colors ${
                  p.isPartnerFeatured
                    ? 'border-amber-300 bg-amber-50/20'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Partner Info */}
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#102A43] text-white font-display font-bold text-sm flex items-center justify-center shrink-0 border border-slate-200">
                      {safeAvatar ? (
                        <SafeImage src={safeAvatar} alt={p.fullName} className="w-full h-full object-cover" />
                      ) : (
                        (p.fullName || 'NP').slice(0, 2).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-sm text-[#102A43]">
                          {p.fullName}
                        </span>
                        {p.partnerPosition && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2385D1]">
                            <Briefcase className="w-3 h-3" />
                            <span>{p.partnerPosition}</span>
                          </span>
                        )}
                        {p.isPartnerFeatured && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                            <span>Highlighted</span>
                          </span>
                        )}
                        {!p.isMentor && (
                          <span className="text-[11px] font-semibold text-slate-400">
                            (Not in Partner Directory)
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                        {p.officeName && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-[#102A43]" />
                            <strong className="text-[#102A43]">{p.officeName}</strong>
                            {p.officeAddress && <span>({p.officeAddress})</span>}
                          </span>
                        )}
                        {p.address && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#159447]" />
                            <span>{p.address}</span>
                          </span>
                        )}
                        {p.phone && (
                          <span className="inline-flex items-center gap-1 font-mono-tabular text-[#0B2D6B]">
                            <Phone className="w-3.5 h-3.5 text-[#159447]" />
                            <span>{p.phone}</span>
                          </span>
                        )}
                        <span className="font-mono-tabular text-slate-500">
                          {p.followersCount} Followers · {p.postsCount} Posts · {p.repliesCount} Replies
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Admin Progress Metrics + Action Buttons */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0 w-full xl:w-auto">
                    <div className="grid grid-cols-3 divide-x divide-slate-200 border border-slate-200 rounded-lg bg-white px-2 py-1.5 text-center w-full sm:w-auto sm:min-w-[250px]">
                      <div className="px-2">
                        <div className="font-mono-tabular font-bold text-xs text-[#102A43]">
                          {(p.clientsFound ?? 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-500">Clients</div>
                      </div>
                      <div className="px-2">
                        <div className="font-mono-tabular font-bold text-xs text-[#159447]">
                          {(p.workDoneCount ?? 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-500">Work Done</div>
                      </div>
                      <div className="px-2">
                        <div className="font-mono-tabular font-bold text-xs text-[#2385D1]">
                          NPR {(p.commissionFeeNpr ?? 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-500">Commission</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(p, 'isPartnerFeatured')}
                        title="Toggle Highlight on Home"
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 ${
                          p.isPartnerFeatured
                            ? 'bg-amber-100 border-amber-300 text-amber-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-[#102A43]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${p.isPartnerFeatured ? 'fill-amber-500' : ''}`} />
                        <span>{p.isPartnerFeatured ? 'Highlighted' : 'Highlight'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickToggle(p, 'isMentor')}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 ${
                          p.isMentor
                            ? 'bg-[#E9F7EE] border-[#BEE3CB] text-[#159447]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>{p.isMentor ? 'Partner Active' : 'Promote Partner'}</span>
                      </button>

                      <Link
                        to={`/partners/${encodeURIComponent(p.uid)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg border border-[#2385D1]/40 text-[#0B2D6B] hover:bg-blue-50 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Profile</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingId(null) : startEdit(p))}
                        className="px-2.5 py-1.5 rounded-lg bg-[#102A43] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{isEditing ? 'Close' : 'Edit & Progress'}</span>
                      </button>

                      {confirmResetProgressId === p.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleResetProgress(p.id)}
                            className="px-2 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold"
                          >
                            Confirm Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetProgressId(null)}
                            className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmResetProgressId(p.id);
                            setConfirmDeleteId(null);
                          }}
                          title="Reset / Delete Partner Progress to 0"
                          className="p-1.5 rounded-lg border border-slate-200 text-amber-700 hover:bg-amber-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {confirmDeleteId === p.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeletePartner(p.id)}
                            className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(p.id);
                            setConfirmResetProgressId(null);
                          }}
                          title="Remove Partner"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Edit Partner Details & Progress Form */}
                {isEditing && (
                  <form
                    onSubmit={handleSaveEdit}
                    className="mt-3 pt-4 border-t border-slate-200 bg-[#F8FAFC] rounded-xl p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          value={editForm.fullName}
                          onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Position</label>
                        <input
                          type="text"
                          value={editForm.partnerPosition}
                          onChange={(e) => setEditForm({ ...editForm, partnerPosition: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Personal Address</label>
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Office Name</label>
                        <input
                          type="text"
                          value={editForm.officeName}
                          onChange={(e) => setEditForm({ ...editForm, officeName: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Office Address</label>
                        <input
                          type="text"
                          value={editForm.officeAddress}
                          onChange={(e) => setEditForm({ ...editForm, officeAddress: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Partner Photo URL or Upload</label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editForm.avatarUrl}
                            onChange={(e) => setEditForm({ ...editForm, avatarUrl: e.target.value })}
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingPhoto === 'edit' ? '...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="sr-only"
                              onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'edit')}
                            />
                          </label>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Headline</label>
                        <input
                          type="text"
                          value={editForm.headline}
                          onChange={(e) => setEditForm({ ...editForm, headline: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Expertise Topics</label>
                        <input
                          type="text"
                          value={editForm.expertise}
                          onChange={(e) => setEditForm({ ...editForm, expertise: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    {/* Progress Metrics Editor */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#102A43] mb-1">
                          Clients Found (Add / Update)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editForm.clientsFound}
                          onChange={(e) => setEditForm({ ...editForm, clientsFound: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#159447] mb-1">
                          Work Done Count (Add / Update)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editForm.workDoneCount}
                          onChange={(e) => setEditForm({ ...editForm, workDoneCount: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#2385D1] mb-1">
                          Commission Fee NPR (Add / Update)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editForm.commissionFeeNpr}
                          onChange={(e) => setEditForm({ ...editForm, commissionFeeNpr: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono-tabular"
                        />
                      </div>
                      <div className="flex flex-col justify-center gap-1 pt-2">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43]">
                          <input
                            type="checkbox"
                            checked={editForm.isPartnerFeatured}
                            onChange={(e) => setEditForm({ ...editForm, isPartnerFeatured: e.target.checked })}
                            className="accent-amber-500"
                          />
                          <span>Highlight Partner</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43]">
                          <input
                            type="checkbox"
                            checked={editForm.isMentor}
                            onChange={(e) => setEditForm({ ...editForm, isMentor: e.target.checked })}
                            className="accent-[#159447]"
                          />
                          <span>Show in Our Partner</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bio</label>
                      <textarea
                        rows={2}
                        value={editForm.bio}
                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1 px-4 py-1.5 bg-[#159447] text-white rounded-lg text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{saving ? 'Saving...' : 'Save Changes & Progress'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
