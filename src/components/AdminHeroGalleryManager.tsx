import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData, type HeroCarouselPhotoItem } from '../context/DataContext';
import { getSafeUrl } from '../lib/media';
import { SafeImage } from './SafeImage';

interface Props {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

const ROUTE_PRESETS = [
  { label: 'All Services (/services)', value: '/services' },
  { label: 'Service Assistance Request (/request-service)', value: '/request-service' },
  { label: 'Education Services (/education)', value: '/education' },
  { label: 'Education Course Academy (/courses)', value: '/courses' },
  { label: 'Transport & Driving Licence (/transport)', value: '/transport' },
  { label: 'Wecare4love Health (/wecare4love)', value: '/wecare4love' },
  { label: 'Shop Now E-Commerce (/shop)', value: '/shop' },
  { label: 'Job Vacancies (/vacancies)', value: '/vacancies' },
  { label: 'Flights, EV/Bus & eSewa Bills (/bookings)', value: '/bookings' },
  { label: 'Mentors & Q&A (/mentors)', value: '/mentors' },
];

export function AdminHeroGalleryManager({ onSuccess, onError }: Props) {
  const { authFetch } = useAuth();
  const { refreshData } = useData();

  const [photos, setPhotos] = useState<HeroCarouselPhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [titleEn, setTitleEn] = useState('');
  const [titleNe, setTitleNe] = useState('');
  const [subtitleEn, setSubtitleEn] = useState('');
  const [subtitleNe, setSubtitleNe] = useState('');
  const [badgeEn, setBadgeEn] = useState('');
  const [badgeNe, setBadgeNe] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('/services');
  const [sortOrder, setSortOrder] = useState('13');
  const [isActive, setIsActive] = useState(true);

  const loadPhotos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/admin/hero-photos');
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to load hero carousel photos.');
      }
      const data = await res.json();
      const rows: HeroCarouselPhotoItem[] = data.photos || [];
      setPhotos(rows);
      if (editingId === null) {
        setSortOrder(String(rows.length + 1));
      }
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to fetch hero photos.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, editingId, onError]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const resetForm = () => {
    setEditingId(null);
    setTitleEn('');
    setTitleNe('');
    setSubtitleEn('');
    setSubtitleNe('');
    setBadgeEn('');
    setBadgeNe('');
    setImageUrl('');
    setLinkUrl('/services');
    setSortOrder(String(photos.length + 1));
    setIsActive(true);
  };

  const startEdit = (item: HeroCarouselPhotoItem) => {
    setEditingId(item.id);
    setTitleEn(item.titleEn);
    setTitleNe(item.titleNe);
    setSubtitleEn(item.subtitleEn);
    setSubtitleNe(item.subtitleNe);
    setBadgeEn(item.badgeEn);
    setBadgeNe(item.badgeNe);
    setImageUrl(item.imageUrl);
    setLinkUrl(item.linkUrl || '/services');
    setSortOrder(String(item.sortOrder));
    setIsActive(item.isActive);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/admin/hero-photos/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Photo upload failed.');
      }
      setImageUrl(data.imageUrl);
      if (!titleEn.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        setTitleEn(cleanName);
        if (!titleNe.trim()) setTitleNe(cleanName);
      }
      onSuccess('Photo uploaded cleanly. Click Save to publish to the Home Carousel.');
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !imageUrl.trim()) {
      onError('Please provide both a Photo Title and an Image (upload a file or enter an image URL).');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        titleEn: titleEn.trim(),
        titleNe: (titleNe || titleEn).trim(),
        subtitleEn: subtitleEn.trim(),
        subtitleNe: (subtitleNe || subtitleEn).trim(),
        badgeEn: badgeEn.trim(),
        badgeNe: (badgeNe || badgeEn).trim(),
        imageUrl: imageUrl.trim(),
        linkUrl: (linkUrl || '/services').trim(),
        sortOrder: Number(sortOrder) || 1,
        isActive,
      };

      const url = editingId ? `/api/admin/hero-photos/${editingId}` : '/api/admin/hero-photos';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save carousel photo.');
      }

      onSuccess(editingId ? 'Hero carousel photo updated!' : 'New hero carousel photo added!');
      resetForm();
      await Promise.all([loadPhotos(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: HeroCarouselPhotoItem) => {
    try {
      const res = await authFetch(`/api/admin/hero-photos/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      if (!res.ok) throw new Error('Unable to update visibility.');
      onSuccess(item.isActive ? 'Photo hidden from Home carousel.' : 'Photo activated on Home carousel.');
      await Promise.all([loadPhotos(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Status toggle failed.');
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= photos.length) return;
    const current = photos[index];
    const target = photos[swapIndex];
    try {
      await Promise.all([
        authFetch(`/api/admin/hero-photos/${current.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: target.sortOrder === current.sortOrder ? swapIndex + 1 : target.sortOrder }),
        }),
        authFetch(`/api/admin/hero-photos/${target.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: current.sortOrder === target.sortOrder ? index + 1 : current.sortOrder }),
        }),
      ]);
      onSuccess('Carousel order updated.');
      await Promise.all([loadPhotos(), refreshData()]);
    } catch {
      onError('Unable to reorder carousel photos.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/hero-photos/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed.');
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      onSuccess('Hero carousel photo deleted.');
      await Promise.all([loadPhotos(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to delete photo.');
    }
  };

  const activeCount = photos.filter((p) => p.isActive).length;

  return (
    <div className="space-y-6">
      {/* Add / Edit Photo Form */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#102A43] flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#159447]" aria-hidden="true" />
              <span>
                {editingId !== null
                  ? `Update / Change Carousel Photo #${editingId}`
                  : `Add New Home Hero Carousel Photo (${photos.length} Total · ${activeCount} Active)`}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload posters or service photos, edit captions, set target service links, reorder, show/hide, or delete cards displayed at the top of the Home page.
            </p>
          </div>
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Fixed-Shape Live Card Preview */}
          <div className="lg:col-span-4 space-y-3">
            <div className="text-xs font-semibold text-[#102A43]">Fixed Square Card Preview</div>
            <div className="aspect-square w-full max-w-[260px] rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 overflow-hidden relative flex items-center justify-center">
              {getSafeUrl(imageUrl) ? (
                <SafeImage
                  src={getSafeUrl(imageUrl)}
                  alt={titleEn || 'Preview'}
                  fallbackTitle={titleEn || 'Preview'}
                  className="w-full h-full object-contain p-1.5"
                />
              ) : (
                <div className="text-center p-4 text-xs text-slate-400">
                  <ImageIcon className="w-8 h-8 mx-auto mb-1.5 text-slate-300" />
                  Upload or paste an image URL to preview
                </div>
              )}
              {badgeEn && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#102A43]/90 text-white text-[10px] font-semibold">
                  {badgeEn}
                </span>
              )}
            </div>

            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{uploading ? 'Uploading Photo...' : 'Upload Photo from Device'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUploadImage}
                disabled={uploading}
                className="sr-only"
              />
            </label>
          </div>

          {/* Metadata & Link Inputs */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Image URL or Uploaded File Path *
              </label>
              <input
                type="text"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/assets/aistudio/... or /api/wecare/public-media/... or https://..."
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title (English) *</label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g. Online Driving Licence Form"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Nepali)</label>
              <input
                type="text"
                value={titleNe}
                onChange={(e) => setTitleNe(e.target.value)}
                placeholder="उदा. अनलाइन सवारी चालक अनुमतिपत्र"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Caption / Subtitle (English)</label>
              <input
                type="text"
                value={subtitleEn}
                onChange={(e) => setSubtitleEn(e.target.value)}
                placeholder="Short 1-line summary on card footer"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Caption / Subtitle (Nepali)</label>
              <input
                type="text"
                value={subtitleNe}
                onChange={(e) => setSubtitleNe(e.target.value)}
                placeholder="छोटो विवरण"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Corner Badge (English)</label>
              <input
                type="text"
                value={badgeEn}
                onChange={(e) => setBadgeEn(e.target.value)}
                placeholder="e.g. Popular Poster, Urgent Notice"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Corner Badge (Nepali)</label>
              <input
                type="text"
                value={badgeNe}
                onChange={(e) => setBadgeNe(e.target.value)}
                placeholder="e.g. महत्त्वपूर्ण सूचना"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Service Page / URL</label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="/services or https://..."
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) setLinkUrl(e.target.value);
                }}
                aria-label="Quick link preset"
                className="mt-1.5 w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700"
              >
                <option value="">Quick-pick portal destination...</option>
                {ROUTE_PRESETS.map((rp) => (
                  <option key={rp.value} value={rp.value}>
                    {rp.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Display Order</label>
              <input
                type="number"
                min={1}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A43] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Visible on Home Hero Carousel</span>
              </label>
            </div>

            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#159447] hover:bg-[#117A3B] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold"
              >
                {editingId !== null ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>
                  {saving
                    ? 'Saving...'
                    : editingId !== null
                    ? 'Update Carousel Photo'
                    : 'Add Photo to Carousel'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Gallery List of Existing Carousel Cards */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-[#102A43]">
              All Hero Carousel Photos ({photos.length})
            </h3>
            <p className="text-xs text-slate-500">
              Reorder cards, toggle visibility, replace/change any poster photo, or delete permanently.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">Loading carousel photos...</div>
        ) : photos.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No hero carousel photos found. Use the form above to add photos.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {photos.map((item, idx) => (
              <div
                key={item.id}
                className={`border rounded-xl overflow-hidden flex flex-col ${
                  item.isActive ? 'border-slate-200 bg-white' : 'border-amber-300 bg-amber-50/40'
                }`}
              >
                <div className="relative aspect-square w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                  <SafeImage
                    src={getSafeUrl(item.imageUrl)}
                    alt={item.titleEn}
                    fallbackTitle={item.titleEn}
                    className="w-full h-full object-contain p-1.5"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#102A43]/90 text-white text-[10px] font-mono-tabular font-semibold">
                    #{item.sortOrder}
                  </span>
                  {!item.isActive && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-semibold">
                      Hidden
                    </span>
                  )}
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs font-bold text-[#102A43] line-clamp-1">{item.titleEn}</div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{item.titleNe}</div>
                    <div className="text-[10px] font-mono-tabular text-[#2385D1] mt-1 truncate">
                      Link: {item.linkUrl || '/services'}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorder(idx, -1)}
                        className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        title="Move earlier"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === photos.length - 1}
                        onClick={() => handleReorder(idx, 1)}
                        className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        title="Move later"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className="p-1.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                        title={item.isActive ? 'Hide from Home Carousel' : 'Show on Home Carousel'}
                      >
                        {item.isActive ? <Eye className="w-3.5 h-3.5 text-[#159447]" /> : <EyeOff className="w-3.5 h-3.5 text-amber-600" />}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-[11px] font-semibold text-[#102A43] hover:bg-slate-50"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Change / Edit</span>
                      </button>

                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-1 rounded border border-slate-200 text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50"
                          title="Delete Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
