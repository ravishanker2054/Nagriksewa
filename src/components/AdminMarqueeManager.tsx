import React, { useCallback, useEffect, useState } from 'react';
import { Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData, type MarqueeNoticeItem } from '../context/DataContext';

interface Props {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminMarqueeManager({ onSuccess, onError }: Props) {
  const { authFetch } = useAuth();
  const { refreshData } = useData();

  const [loading, setLoading] = useState(true);
  const [notices, setNotices] = useState<MarqueeNoticeItem[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [editNoticeId, setEditNoticeId] = useState<number | null>(null);
  const [noticeTitleEn, setNoticeTitleEn] = useState('');
  const [noticeTitleNe, setNoticeTitleNe] = useState('');
  const [noticeCategory, setNoticeCategory] = useState('general');
  const [noticeLinkUrl, setNoticeLinkUrl] = useState('/news');
  const [noticeColor, setNoticeColor] = useState('#159447');
  const [noticeSortOrder, setNoticeSortOrder] = useState('1');
  const [noticeActive, setNoticeActive] = useState(true);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/marquee-notices');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load marquee notices.');
      setNotices(data.marqueeNotices || []);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to fetch marquee notices.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, onError]);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  const resetForm = () => {
    setEditNoticeId(null);
    setNoticeTitleEn('');
    setNoticeTitleNe('');
    setNoticeCategory('general');
    setNoticeLinkUrl('/news');
    setNoticeColor('#159447');
    setNoticeSortOrder('1');
    setNoticeActive(true);
  };

  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        titleEn: noticeTitleEn.trim(),
        titleNe: noticeTitleNe.trim() || noticeTitleEn.trim(),
        serviceCategory: noticeCategory,
        linkUrl: noticeLinkUrl.trim() || '/',
        highlightColor: noticeColor,
        sortOrder: Number(noticeSortOrder || 1),
        isActive: noticeActive,
      };
      const url = editNoticeId
        ? `/api/admin/marquee-notices/${editNoticeId}`
        : '/api/admin/marquee-notices';
      const method = editNoticeId ? 'PATCH' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save marquee notice.');
      onSuccess(editNoticeId ? 'Marquee notice updated live!' : 'New marquee notice added live!');
      resetForm();
      await Promise.all([loadNotices(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleToggleNoticeActive = async (n: MarqueeNoticeItem) => {
    try {
      const res = await authFetch(`/api/admin/marquee-notices/${n.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !n.isActive }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await Promise.all([loadNotices(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteNotice = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/marquee-notices/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      if (!res.ok) throw new Error('Delete failed.');
      if (editNoticeId === id) resetForm();
      onSuccess('Marquee notice deleted.');
      await Promise.all([loadNotices(), refreshData()]);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSaveNotice}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#D93829]" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#102A43]">
              {editNoticeId
                ? 'Edit Live Marquee Notice'
                : 'Live Top Notice Marquee Line (Scrolling Ticker)'}
            </h3>
          </div>
          {editNoticeId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notice Text (English) *
            </label>
            <input
              type="text"
              required
              value={noticeTitleEn}
              onChange={(e) => setNoticeTitleEn(e.target.value)}
              placeholder="e.g. Passport & Citizenship Guidance Desk Open Nationwide"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notice Text (Nepali)
            </label>
            <input
              type="text"
              value={noticeTitleNe}
              onChange={(e) => setNoticeTitleNe(e.target.value)}
              placeholder="नेपाली सूचना पाठ..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Service Category
            </label>
            <select
              value={noticeCategory}
              onChange={(e) => setNoticeCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="nagrik_slogan">nagrik_slogan (Top Highlight)</option>
              <option value="emergency">emergency</option>
              <option value="shop">shop</option>
              <option value="bookings">bookings</option>
              <option value="gov_services">gov_services</option>
              <option value="business_near_me">business_near_me</option>
              <option value="news">news</option>
              <option value="general">general</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Link URL
            </label>
            <input
              type="text"
              value={noticeLinkUrl}
              onChange={(e) => setNoticeLinkUrl(e.target.value)}
              placeholder="/services"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dot Color
            </label>
            <input
              type="color"
              value={noticeColor}
              onChange={(e) => setNoticeColor(e.target.value)}
              className="w-full h-9 p-1 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sort Order
            </label>
            <input
              type="number"
              value={noticeSortOrder}
              onChange={(e) => setNoticeSortOrder(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold h-9"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{editNoticeId ? 'Update Notice' : 'Add Notice'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {loading ? (
          <div className="p-5 text-xs text-slate-500">Loading live marquee notices...</div>
        ) : notices.length === 0 ? (
          <div className="p-5 text-xs text-slate-500">No marquee notices configured yet.</div>
        ) : (
          notices.map((n) => (
            <div key={n.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: n.highlightColor }}
                  />
                  <span className="uppercase text-slate-500">{n.serviceCategory}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono-tabular text-[#2385D1]">{n.linkUrl}</span>
                  <span className="text-slate-400">·</span>
                  <span className={n.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                    {n.isActive ? 'Live' : 'Hidden'}
                  </span>
                </div>
                <div className="text-sm font-medium text-[#102A43] mt-1">{n.titleEn}</div>
                <div className="text-xs text-slate-500">{n.titleNe}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleNoticeActive(n)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  {n.isActive ? 'Hide' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditNoticeId(n.id);
                    setNoticeTitleEn(n.titleEn);
                    setNoticeTitleNe(n.titleNe);
                    setNoticeCategory(n.serviceCategory);
                    setNoticeLinkUrl(n.linkUrl);
                    setNoticeColor(n.highlightColor);
                    setNoticeSortOrder(String(n.sortOrder));
                    setNoticeActive(n.isActive);
                  }}
                  className="p-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                  aria-label="Edit marquee notice"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                {confirmDeleteId === n.id ? (
                  <span className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDeleteNotice(n.id)}
                      className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 rounded border border-slate-200 text-xs"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(n.id)}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    aria-label="Delete marquee notice"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
