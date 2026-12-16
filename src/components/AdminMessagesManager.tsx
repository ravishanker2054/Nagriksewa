import React, { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface AdminDirectMessage {
  id: number;
  senderUid: string;
  receiverUid: string;
  senderName: string;
  receiverName: string;
  subject: string;
  body: string;
  contextType: string;
  isRead: boolean;
  isHidden: boolean;
  adminNote: string;
  createdAt: string;
}

export function AdminMessagesManager() {
  const { authFetch } = useAuth();
  const { t } = useLanguage();
  const [messages, setMessages] = useState<AdminDirectMessage[]>([]);
  const [stats, setStats] = useState({ total: 0, unread: 0, hidden: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState('');

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      params.set('hidden', filter);
      const res = await authFetch(`/api/admin/messages?${params.toString()}`);
      if (!res.ok) throw new Error('Unable to load direct messages.');
      const data = await res.json();
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      setFeedback(err.message || 'Failed to load messages.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, search, filter]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const handleToggleHide = async (msg: AdminDirectMessage) => {
    setBusyId(msg.id);
    setFeedback('');
    try {
      const res = await authFetch(`/api/admin/messages/${msg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isHidden: !msg.isHidden,
          adminNote: noteDrafts[msg.id] ?? msg.adminNote,
        }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await loadMessages();
      setFeedback(msg.isHidden ? 'Message restored.' : 'Message hidden from users.');
    } catch (err: any) {
      setFeedback(err.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNote = async (msg: AdminDirectMessage) => {
    setBusyId(msg.id);
    setFeedback('');
    try {
      const res = await authFetch(`/api/admin/messages/${msg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminNote: noteDrafts[msg.id] ?? msg.adminNote,
        }),
      });
      if (!res.ok) throw new Error('Failed to save note.');
      await loadMessages();
      setFeedback('Admin note saved.');
    } catch (err: any) {
      setFeedback(err.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    setFeedback('');
    try {
      const res = await authFetch(`/api/admin/messages/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed.');
      setMessages((prev) => prev.filter((m) => m.id !== id));
      setFeedback('Message permanently removed.');
    } catch (err: any) {
      setFeedback(err.message || 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#CED0D4] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-extrabold text-[#050505] flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-[#1877F2]" />
            <span>{t('User & Partner Messages Moderation', 'सन्देश र इनबक्स व्यवस्थापन')}</span>
          </h2>
          <p className="text-[13.5px] text-[#65676B] mt-0.5">
            {t(
              'Monitor platform direct messages, add moderation notes, or hide/remove abusive messages.',
              'प्रयोगकर्ता र साझेदार बीचका सन्देश अनुगमन, नोट थप्ने र अनुपयुक्त सन्देश हटाउने कार्य गर्नुहोस्।'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
          <span className="px-3 py-1.5 rounded-lg bg-[#E7F3FF] text-[#1877F2]">
            {t('Total', 'जम्मा')}: {stats.total}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
            {t('Unread', 'नपढिएका')}: {stats.unread}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200">
            {t('Hidden', 'लुकाइएका')}: {stats.hidden}
          </span>
          <button
            type="button"
            onClick={() => loadMessages()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t('Refresh', 'रिफ्रेस')}</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#CED0D4] p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search sender, receiver, or message text...', 'पठाउने, पाउने वा सन्देश खोज्नुहोस्...')}
            className="w-full bg-[#F0F2F5] border border-[#CED0D4] rounded-xl pl-9 pr-3 py-2 text-[14px] text-[#050505]"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'visible', 'hidden'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`px-3.5 py-2 rounded-xl text-[13.5px] font-bold capitalize ${
                filter === item
                  ? 'bg-[#1877F2] text-white'
                  : 'bg-[#E4E6EB] text-[#050505] hover:bg-[#D8DADF]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-[#E7F3FF] border border-[#1877F2]/30 text-[#1877F2] text-[13.5px] font-bold">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#CED0D4] p-8 text-center text-[#65676B]">
          {t('Loading messages...', 'सन्देश लोड हुँदैछ...')}
        </div>
      ) : messages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#CED0D4] p-8 text-center text-[#65676B]">
          {t('No direct messages found matching this filter.', 'कुनै प्रत्यक्ष सन्देश फेला परेन।')}
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`bg-white rounded-2xl border p-4 space-y-2.5 ${
                msg.isHidden ? 'border-red-300 bg-red-50/30' : 'border-[#CED0D4]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[14px] font-bold text-[#050505]">
                  <span className="text-[#1877F2]">{msg.senderName || msg.senderUid}</span>
                  <span className="mx-2 text-[#65676B]">→</span>
                  <span className="text-[#050505]">{msg.receiverName || msg.receiverUid}</span>
                  <span className="ml-2 text-[11.5px] font-semibold px-2 py-0.5 rounded bg-[#F0F2F5] text-[#65676B]">
                    {msg.contextType}
                  </span>
                  {msg.isHidden && (
                    <span className="ml-2 text-[11.5px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-700">
                      HIDDEN
                    </span>
                  )}
                </div>
                <span className="text-[12px] text-[#65676B]">
                  {new Date(msg.createdAt).toLocaleString()}
                </span>
              </div>

              <p className="text-[14.5px] text-[#050505] bg-[#F0F2F5] rounded-xl p-3 whitespace-pre-wrap break-words">
                {msg.body}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex-1 min-w-[200px] flex items-center gap-2">
                  <input
                    type="text"
                    value={noteDrafts[msg.id] ?? msg.adminNote ?? ''}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                    }
                    placeholder={t('Admin moderation note...', 'एडमिन नोट...')}
                    className="flex-1 bg-white border border-[#CED0D4] rounded-xl px-3 py-1.5 text-[13px]"
                  />
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => handleSaveNote(msg)}
                    className="px-3 py-1.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[12.5px] font-bold"
                  >
                    {t('Save Note', 'नोट सुरक्षित')}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => handleToggleHide(msg)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[13px] font-bold"
                  >
                    {msg.isHidden ? (
                      <>
                        <Eye className="w-4 h-4" />
                        <span>{t('Restore', 'पुनः देखाउनुहोस्')}</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4" />
                        <span>{t('Hide', 'लुकाउनुहोस्')}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => handleDelete(msg.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-bold"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t('Delete', 'हटाउनुहोस्')}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
