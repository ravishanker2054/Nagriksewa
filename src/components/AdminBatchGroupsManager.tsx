import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  Eye,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import type { BatchGroupItem } from './BatchGroupsSection';

interface AdminUserMini {
  uid: string;
  fullName: string;
  email: string;
  officeName?: string;
  address?: string;
  avatarUrl?: string;
  isPartnerFeatured?: boolean;
}

const EMPTY_FORM = {
  name: '',
  batchYear: '',
  organizationOrSchool: '',
  category: 'Batch & Society',
  address: '',
  description: '',
  privacy: 'public' as 'public' | 'friends',
  isFeatured: false,
  isActive: true,
};

export function AdminBatchGroupsManager({ onChanged }: { onChanged?: () => void }) {
  const { authFetch } = useAuth();
  const { t } = useLanguage();

  const [groups, setGroups] = useState<BatchGroupItem[]>([]);
  const [users, setUsers] = useState<AdminUserMini[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'occupational' | 'featured' | 'active' | 'inactive'>('all');

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ ...EMPTY_FORM });
  const [createMemberUids, setCreateMemberUids] = useState<string[]>([]);

  const [editingGroupId, setEditingGroupId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ ...EMPTY_FORM });

  const [manageMembersGroupId, setManageMembersGroupId] = useState<number | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/batch-groups');
      if (res.ok) {
        const data = await res.json();
        setGroups(Array.isArray(data.groups) ? data.groups : []);
        setUsers(Array.isArray(data.users) ? data.users : []);
      }
    } catch {
      setError('Unable to load batch groups.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isOccupationalGroup = (g: BatchGroupItem) =>
    (g.category || '').startsWith('Occupation:') ||
    /occupation|employee|business|student|technical|health|legal|profession/i.test(g.category || '');

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter((g) => {
      if (filterMode === 'occupational' && !isOccupationalGroup(g)) return false;
      if (filterMode === 'featured' && !g.isFeatured) return false;
      if (filterMode === 'active' && !g.isActive) return false;
      if (filterMode === 'inactive' && g.isActive) return false;
      if (!q) return true;
      return `${g.name} ${g.organizationOrSchool} ${g.batchYear} ${g.address} ${g.category} ${g.creatorName}`
        .toLowerCase()
        .includes(q);
    });
  }, [groups, filterMode, search]);

  const activeManageGroup = useMemo(
    () => groups.find((g) => g.id === manageMembersGroupId) || null,
    [groups, manageMembersGroupId]
  );

  const candidateAddUsers = useMemo(() => {
    if (!activeManageGroup) return [];
    const existingSet = new Set(activeManageGroup.members.map((m) => m.uid));
    const q = memberSearch.trim().toLowerCase();
    return users
      .filter((u) => !existingSet.has(u.uid))
      .filter((u) =>
        !q
          ? true
          : `${u.fullName} ${u.email} ${u.officeName || ''} ${u.address || ''}`
              .toLowerCase()
              .includes(q)
      )
      .slice(0, 30);
  }, [activeManageGroup, users, memberSearch]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await authFetch('/api/admin/batch-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...createForm, memberUids: createMemberUids }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Unable to create batch group.');
        return;
      }
      setCreateForm({ ...EMPTY_FORM });
      setCreateMemberUids([]);
      setShowCreate(false);
      await loadData();
      onChanged?.();
      setMessage('Batch group created successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (g: BatchGroupItem) => {
    setEditingGroupId(g.id);
    setEditForm({
      name: g.name,
      batchYear: g.batchYear,
      organizationOrSchool: g.organizationOrSchool,
      category: g.category,
      address: g.address,
      description: g.description,
      privacy: g.privacy === 'friends' ? 'friends' : 'public',
      isFeatured: g.isFeatured,
      isActive: g.isActive,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroupId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`/api/admin/batch-groups/${editingGroupId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Unable to update batch group.');
        return;
      }
      setEditingGroupId(null);
      await loadData();
      onChanged?.();
      setMessage('Batch group updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (id: number, patch: Record<string, unknown>) => {
    const res = await authFetch(`/api/admin/batch-groups/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadData();
      onChanged?.();
    }
  };

  const handleAddMember = async (groupId: number, memberUid: string) => {
    const res = await authFetch(`/api/admin/batch-groups/${groupId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberUid }),
    });
    if (res.ok) {
      await loadData();
      onChanged?.();
      setMessage('Member added to batch group.');
    }
  };

  const handleRemoveMember = async (groupId: number, memberUid: string) => {
    const res = await authFetch(
      `/api/admin/batch-groups/${groupId}/members/${encodeURIComponent(memberUid)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      await loadData();
      onChanged?.();
      setMessage('Member removed from batch group.');
    }
  };

  const handleDeleteGroup = async (id: number) => {
    const res = await authFetch(`/api/admin/batch-groups/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setConfirmDeleteId(null);
      if (manageMembersGroupId === id) setManageMembersGroupId(null);
      if (editingGroupId === id) setEditingGroupId(null);
      await loadData();
      onChanged?.();
      setMessage('Batch group deleted.');
    }
  };

  return (
    <div className="bg-white border-2 border-[#1877F2]/30 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-display font-black text-xl text-[#0B2D6B] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1877F2]" />
            <span>{t('Batch Groups & Society Communities Manager', 'ब्याच समूह र समाज व्यवस्थापन')}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, edit, feature, activate/deactivate, or delete any Batch Group and add or remove members across the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2D6B] hover:bg-[#134E9B] text-white font-black text-xs shadow-sm"
        >
          {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showCreate ? 'Close Form' : 'Create Batch Group'}</span>
        </button>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="font-display font-bold text-sm text-[#0B2D6B]">Create New Batch Group</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Batch Group Name *"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold"
            />
            <input
              placeholder="Organization / School / Office"
              value={createForm.organizationOrSchool}
              onChange={(e) => setCreateForm({ ...createForm, organizationOrSchool: e.target.value })}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              placeholder="Batch Year / Label (e.g. 2078 BS)"
              value={createForm.batchYear}
              onChange={(e) => setCreateForm({ ...createForm, batchYear: e.target.value })}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <select
              value={createForm.category}
              onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-[#0B2D6B]"
            >
              <option value="Batch & Society">Batch & Society</option>
              <option value="Occupation: Employee">Occupation: Employee & Civil Service</option>
              <option value="Occupation: Businessman">Occupation: Businessman & Traders</option>
              <option value="Occupation: Student">Occupation: Student & Campus</option>
              <option value="Occupation: Technical & IT">Occupation: Technical & IT</option>
              <option value="Occupation: Healthcare">Occupation: Healthcare & Medical</option>
              <option value="Occupation: Legal & Finance">Occupation: Legal & Finance</option>
              <option value="School / College Batch">School / College Batch</option>
              <option value="Ward / Community Society">Ward / Community Society</option>
              <option value="Office / Profession">Office / Profession</option>
              <option value="Study / Exam Group">Study / Exam Group</option>
            </select>
            <input
              placeholder="Address / District"
              value={createForm.address}
              onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <select
              value={createForm.privacy}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  privacy: e.target.value === 'friends' ? 'friends' : 'public',
                })
              }
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
            >
              <option value="public">Public Society</option>
              <option value="friends">Friends Only</option>
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Description..."
            value={createForm.description}
            onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4 text-xs font-bold text-[#0B2D6B]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createForm.isFeatured}
                  onChange={(e) => setCreateForm({ ...createForm, isFeatured: e.target.checked })}
                />
                <span>Featured Batch</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createForm.isActive}
                  onChange={(e) => setCreateForm({ ...createForm, isActive: e.target.checked })}
                />
                <span>Active on Site</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#159447] hover:bg-[#117A3B] text-white font-black text-xs"
            >
              {saving ? 'Creating...' : 'Save Batch Group'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch groups by name, org, year, address, creator..."
            className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${groups.length})` },
              { id: 'occupational', label: `Occupational (${groups.filter(isOccupationalGroup).length})` },
              { id: 'featured', label: `Featured (${groups.filter((g) => g.isFeatured).length})` },
              { id: 'active', label: `Active (${groups.filter((g) => g.isActive).length})` },
              { id: 'inactive', label: `Hidden (${groups.filter((g) => !g.isActive).length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                filterMode === f.id
                  ? 'bg-[#0B2D6B] text-white'
                  : 'bg-[#F5F8FC] text-[#0B2D6B] border border-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Edit Form */}
      {editingGroupId !== null && (
        <form onSubmit={handleSaveEdit} className="bg-[#FFFBEB] border-2 border-[#F59E0B]/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#0B2D6B]">
              Edit Batch Group #{editingGroupId}
            </h3>
            <button
              type="button"
              onClick={() => setEditingGroupId(null)}
              className="text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              placeholder="Batch Name *"
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
            />
            <input
              value={editForm.organizationOrSchool}
              onChange={(e) => setEditForm({ ...editForm, organizationOrSchool: e.target.value })}
              placeholder="Organization / School"
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              value={editForm.batchYear}
              onChange={(e) => setEditForm({ ...editForm, batchYear: e.target.value })}
              placeholder="Batch Year"
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <select
              value={editForm.category}
              onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
            >
              <option value="Batch & Society">Batch & Society</option>
              <option value="Occupation: Employee">Occupation: Employee & Civil Service</option>
              <option value="Occupation: Businessman">Occupation: Businessman & Traders</option>
              <option value="Occupation: Student">Occupation: Student & Campus</option>
              <option value="Occupation: Technical & IT">Occupation: Technical & IT</option>
              <option value="Occupation: Healthcare">Occupation: Healthcare & Medical</option>
              <option value="Occupation: Legal & Finance">Occupation: Legal & Finance</option>
              <option value="School / College Batch">School / College Batch</option>
              <option value="Ward / Community Society">Ward / Community Society</option>
              <option value="Office / Profession">Office / Profession</option>
              <option value="Study / Exam Group">Study / Exam Group</option>
            </select>
            <input
              value={editForm.address}
              onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
              placeholder="Address"
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <select
              value={editForm.privacy}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  privacy: e.target.value === 'friends' ? 'friends' : 'public',
                })
              }
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
            >
              <option value="public">Public Society</option>
              <option value="friends">Friends Only</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={editForm.description}
            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            placeholder="Description"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-4 text-xs font-bold text-[#0B2D6B]">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editForm.isFeatured}
                  onChange={(e) => setEditForm({ ...editForm, isFeatured: e.target.checked })}
                />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2D6B] text-white font-black text-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Update Batch Group'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Manage Members Drawer */}
      {activeManageGroup && (
        <div className="bg-[#F4F8FF] border-2 border-[#1877F2]/30 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
            <div>
              <h3 className="font-display font-black text-base text-[#0B2D6B]">
                Manage Members — {activeManageGroup.name} ({activeManageGroup.members.length})
              </h3>
              <p className="text-xs text-slate-500">Add or remove citizens and partners in this batch group.</p>
            </div>
            <button
              type="button"
              onClick={() => setManageMembersGroupId(null)}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Current Members */}
            <div className="space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-[#0B2D6B]">
                Current Members ({activeManageGroup.members.length})
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {activeManageGroup.members.map((m) => (
                  <div
                    key={m.uid}
                    className="bg-white border border-slate-200 rounded-xl p-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {getSafeUrl(m.avatarUrl) ? (
                        <img src={getSafeUrl(m.avatarUrl)} alt={m.fullName} className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#0B2D6B] text-[#FACC15] text-[10px] font-black flex items-center justify-center shrink-0">
                          {m.fullName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-black text-[#0B2D6B] truncate">
                          {m.fullName} ({m.role})
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{m.officeName || m.address || m.headline}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(activeManageGroup.id, m.uid)}
                      className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 shrink-0"
                      title="Remove member"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Users */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black uppercase tracking-wider text-[#159447]">
                  Add Users / Friends
                </div>
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search user name or email..."
                  className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs"
                />
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {candidateAddUsers.map((u) => (
                  <div
                    key={u.uid}
                    className="bg-white border border-slate-200 rounded-xl p-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#0B2D6B] truncate">{u.fullName}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {u.officeName || u.address || u.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddMember(activeManageGroup.id, u.uid)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1877F2] text-white text-[11px] font-black shrink-0"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Groups List */}
      {loading ? (
        <div className="text-xs font-bold text-slate-500 py-4">Loading batch groups...</div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-sm text-slate-500 py-6 text-center bg-[#F8FAFC] rounded-xl border border-slate-200">
          No batch groups found. Create one above to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredGroups.map((g) => (
            <div
              key={g.id}
              className={`border rounded-2xl p-4 space-y-3 ${
                g.isActive ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B2D6B]">{g.category}</span>
                    {g.batchYear && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                        <Calendar className="w-3 h-3" />
                        {g.batchYear}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {g.memberCount} members
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      {g.postsCount || 0} posts
                    </span>
                  </div>
                  <div className="font-display font-black text-base text-[#0B2D6B] mt-1">{g.name}</div>
                  {(g.organizationOrSchool || g.address) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600 mt-0.5">
                      {g.organizationOrSchool && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-[#159447]" />
                          {g.organizationOrSchool}
                        </span>
                      )}
                      {g.address && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                          {g.address}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="text-[11px] text-slate-500 mt-0.5">Creator: {g.creatorName}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setManageMembersGroupId(g.id);
                    setMemberSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EBF4FF] text-[#0B2D6B] text-xs font-black"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Members</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartEdit(g)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B2D6B] text-xs font-bold"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPatch(g.id, { isFeatured: !g.isFeatured })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    g.isFeatured ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>{g.isFeatured ? 'Featured' : 'Feature'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPatch(g.id, { isActive: !g.isActive })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    g.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {g.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{g.isActive ? 'Active' : 'Hidden'}</span>
                </button>

                {confirmDeleteId === g.id ? (
                  <div className="inline-flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      onClick={() => handleDeleteGroup(g.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-black"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1.5 rounded-lg bg-slate-200 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(g.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
