import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import {
  DEFAULT_SOCIAL_LINKS,
  normalizeSocialUrl,
  parseSocialLinks,
  SOCIAL_PLATFORM_LIST,
  SOCIAL_PLATFORM_META_MAP,
  type SocialLinkItem,
  type SocialPlatform,
} from '../lib/socialLinks';
import { SocialPlatformIcon } from './SocialAppLinks';

export function AdminSocialLinksManager({
  onSuccess,
  onError,
}: {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const { authFetch } = useAuth();
  const { siteSettings, refreshData } = useData();
  const { t } = useLanguage();

  const [links, setLinks] = useState<SocialLinkItem[]>(() =>
    parseSocialLinks(siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl)
  );
  const [saving, setSaving] = useState(false);

  // Add new social/app icon state
  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('youtube');
  const [newLabel, setNewLabel] = useState('YouTube');
  const [newUrl, setNewUrl] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPlatform, setEditPlatform] = useState<SocialPlatform>('youtube');
  const [editLabel, setEditLabel] = useState('');
  const [editUrl, setEditUrl] = useState('');

  // Two-step delete confirmation ID (avoids window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setLinks(parseSocialLinks(siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl));
  }, [siteSettings.socialLinksJson, siteSettings.defaultYoutubeUrl]);

  const persistLinks = async (nextList: SocialLinkItem[], successText: string) => {
    setSaving(true);
    try {
      const activeYt = nextList.find((item) => item.platform === 'youtube' && item.isActive);
      const res = await authFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          socialLinksJson: JSON.stringify(nextList),
          ...(activeYt ? { defaultYoutubeUrl: activeYt.url } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Unable to save social media & app links.');
        return false;
      }
      setLinks(nextList);
      await refreshData();
      onSuccess(successText);
      return true;
    } catch {
      onError('Network error while saving social media & app links.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePlatformSelect = (plat: SocialPlatform) => {
    setNewPlatform(plat);
    setNewLabel(SOCIAL_PLATFORM_META_MAP[plat].defaultLabel);
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeSocialUrl(newPlatform, newUrl);
    if (!safeUrl) {
      onError(
        t(
          'Please enter a valid http/https link (or phone number for WhatsApp).',
          'कृपया मान्य http/https लिङ्क (वा ह्वाट्सएपका लागि मोबाइल नम्बर) लेख्नुहोस्।'
        )
      );
      return;
    }
    const label = newLabel.trim() || SOCIAL_PLATFORM_META_MAP[newPlatform].defaultLabel;
    const nextItem: SocialLinkItem = {
      id: `social-${newPlatform}-${Date.now()}`,
      platform: newPlatform,
      label: label.slice(0, 48),
      url: safeUrl,
      isActive: true,
    };
    const ok = await persistLinks(
      [...links, nextItem],
      t(`${label} icon link added and published below Live Notice, Footer & Contact page!`, `${label} आइकन लिङ्क थपियो र प्रकाशन गरियो!`)
    );
    if (ok) {
      setNewUrl('');
    }
  };

  const startEdit = (item: SocialLinkItem) => {
    setEditingId(item.id);
    setEditPlatform(item.platform);
    setEditLabel(item.label);
    setEditUrl(item.url);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (id: string) => {
    const safeUrl = normalizeSocialUrl(editPlatform, editUrl);
    if (!safeUrl) {
      onError(
        t(
          'Please enter a valid URL starting with https:// (or WhatsApp phone digits).',
          'कृपया मान्य https:// लिङ्क वा ह्वाट्सएप नम्बर प्रविष्ट गर्नुहोस्।'
        )
      );
      return;
    }
    const label = editLabel.trim() || SOCIAL_PLATFORM_META_MAP[editPlatform].defaultLabel;
    const nextList = links.map((item) =>
      item.id === id
        ? { ...item, platform: editPlatform, label: label.slice(0, 48), url: safeUrl }
        : item
    );
    const ok = await persistLinks(
      nextList,
      t(`${label} link updated live!`, `${label} लिङ्क अपडेट गरियो!`)
    );
    if (ok) {
      setEditingId(null);
    }
  };

  const handleToggleActive = async (id: string) => {
    const nextList = links.map((item) =>
      item.id === id ? { ...item, isActive: !item.isActive } : item
    );
    await persistLinks(
      nextList,
      t('Social icon visibility updated.', 'सामाजिक आइकन दृश्यता अपडेट गरियो।')
    );
  };

  const handleMove = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= links.length) return;
    const nextList = [...links];
    const [moved] = nextList.splice(idx, 1);
    nextList.splice(targetIdx, 0, moved);
    await persistLinks(nextList, t('Social icon order updated.', 'आइकन क्रम अपडेट गरियो।'));
  };

  const handleDelete = async (id: string) => {
    const removed = links.find((l) => l.id === id);
    const nextList = links.filter((item) => item.id !== id);
    setConfirmDeleteId(null);
    await persistLinks(
      nextList,
      t(
        `${removed?.label || 'Social icon'} deleted from site navigation & sections.`,
        `${removed?.label || 'आइकन'} हटाइयो।`
      )
    );
  };

  const handleRestoreDefaults = async () => {
    const defaults = DEFAULT_SOCIAL_LINKS.map((item) => ({ ...item }));
    setEditingId(null);
    setConfirmDeleteId(null);
    await persistLinks(
      defaults,
      t('All 7 default NagrikSewa social & Play Store icons restored!', 'सबै ७ आधिकारिक आइकन लिङ्कहरू पुनःस्थापित गरिए!')
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-[#102A43]">
            {t(
              'Social Media, WhatsApp & Play Store Icon Links',
              'सामाजिक सञ्जाल, ह्वाट्सएप र प्ले स्टोर आइकन लिङ्क व्यवस्थापन'
            )}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {t(
              'Add, edit, reorder, hide, or delete YouTube, Facebook, Instagram, TikTok, Snapchat, Google Play Store, and WhatsApp links shown below Live Notice, Home Support, Footer & Contact page.',
              'ताजा सूचना पट्टी मुनि, गृहपृष्ठ सहायता, फुटर र सम्पर्क पृष्ठमा देखिने युट्युब, फेसबुक, इन्स्टाग्राम, टिकटक, स्न्यापच्याट, प्ले स्टोर र ह्वाट्सएप लिङ्कहरू थप्नुहोस्, सच्याउनुहोस् वा हटाउनुहोस्।'
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleRestoreDefaults}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('Restore All 7 Defaults', 'सबै ७ डिफल्ट राख्नुहोस्')}</span>
        </button>
      </div>

      {/* Add New Icon Link Form */}
      <form
        onSubmit={handleAddLink}
        className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 space-y-3"
      >
        <div className="text-xs font-bold uppercase tracking-wider text-[#102A43]">
          {t('Add New Icon & Official NagrikSewa Link', 'नयाँ आइकन र आधिकारिक लिङ्क थप्नुहोस्')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              {t('Platform Icon *', 'प्लेटफर्म आइकन *')}
            </label>
            <select
              value={newPlatform}
              onChange={(e) => handlePlatformSelect(e.target.value as SocialPlatform)}
              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-sm text-[#102A43]"
            >
              {SOCIAL_PLATFORM_LIST.map((p) => (
                <option key={p.platform} value={p.platform}>
                  {p.defaultLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              {t('Button / Tooltip Label', 'लेबल नाम')}
            </label>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={SOCIAL_PLATFORM_META_MAP[newPlatform].defaultLabel}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102A43]"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              {t('NagrikSewa Channel / App URL *', 'लिङ्क / URL *')}
            </label>
            <input
              type="text"
              required
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder={SOCIAL_PLATFORM_META_MAP[newPlatform].placeholder}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102A43]"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t('Add Icon', 'थप्नुहोस्')}</span>
            </button>
          </div>
        </div>
        <div className="text-[11px] text-slate-500">
          {t(
            SOCIAL_PLATFORM_META_MAP[newPlatform].helperEn,
            SOCIAL_PLATFORM_META_MAP[newPlatform].helperNe
          )}
        </div>
      </form>

      {/* Active & Saved Social Icon Links List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>
            {t('Configured Links', 'सेट गरिएका लिङ्कहरू')} ({links.length})
          </span>
          <span className="text-[11px] text-slate-500">
            {t('Visible below Live Notice, Contact & Footer', 'ताजा सूचना मुनि, सम्पर्क र फुटरमा देखिने')}
          </span>
        </div>

        {links.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-xl p-6 text-center text-sm text-slate-500 space-y-2">
            <div>
              {t(
                'No social media or Play Store icons configured right now.',
                'अहिले कुनै सामाजिक सञ्जाल वा प्ले स्टोर आइकन थपिएको छैन।'
              )}
            </div>
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('Restore Official Defaults', 'डिफल्ट लिङ्क पुनःस्थापना गर्नुहोस्')}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {links.map((item, idx) => {
              const isEditing = editingId === item.id;
              const meta = SOCIAL_PLATFORM_META_MAP[item.platform];
              return (
                <div key={item.id} className="p-3.5 bg-white hover:bg-slate-50/70 transition-colors">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-3">
                        <select
                          value={editPlatform}
                          onChange={(e) => setEditPlatform(e.target.value as SocialPlatform)}
                          className="w-full bg-[#F5F8FC] border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-medium"
                        >
                          {SOCIAL_PLATFORM_LIST.map((p) => (
                            <option key={p.platform} value={p.platform}>
                              {p.defaultLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          placeholder="Label"
                          className="w-full bg-[#F5F8FC] border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={editUrl}
                          onChange={(e) => setEditUrl(e.target.value)}
                          placeholder={SOCIAL_PLATFORM_META_MAP[editPlatform].placeholder}
                          className="w-full bg-[#F5F8FC] border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSaveEdit(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#159447] text-white text-xs font-semibold rounded-lg"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('Save', 'सुरक्षित')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1.5 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-100"
                          aria-label="Cancel edit"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs"
                          style={{
                            backgroundColor:
                              item.platform === 'playstore' ? '#FFFFFF' : meta.brandBg,
                            color: item.platform === 'playstore' ? '#102A43' : meta.textColor,
                          }}
                        >
                          <SocialPlatformIcon platform={item.platform} className="w-4 h-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-[#102A43]">
                              {item.label}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              ({meta.defaultLabel})
                            </span>
                            {!item.isActive && (
                              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                {t('Hidden', 'लुकाइएको')}
                              </span>
                            )}
                          </div>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#2385D1] hover:underline truncate max-w-full"
                          >
                            <span className="truncate">{item.url}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={saving || idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          title={t('Move Up', 'माथि सार्नुहोस्')}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={saving || idx === links.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          title={t('Move Down', 'तल सार्नुहोस्')}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleActive(item.id)}
                          title={item.isActive ? t('Hide icon', 'लुकाउनुहोस्') : t('Show icon', 'देखाउनुहोस्')}
                          className={`inline-flex items-center gap-1 px-2 py-1.5 border rounded-lg text-xs font-medium ${
                            item.isActive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.isActive ? (
                            <>
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">{t('Visible', 'दृश्यमान')}</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">{t('Hidden', 'लुकेको')}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => startEdit(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-[#102A43] hover:bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('Edit', 'सम्पादन')}</span>
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(item.id)}
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg"
                            >
                              {t('Confirm', 'मेटाउनुहोस्')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 border border-slate-300 text-xs rounded-lg text-slate-600"
                            >
                              {t('Cancel', 'रद्द')}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => setConfirmDeleteId(item.id)}
                            title={t('Delete icon link', 'लिङ्क मेटाउनुहोस्')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('Delete', 'हटाउनुहोस्')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
