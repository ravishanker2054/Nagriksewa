import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  LogIn,
  MessageCircle,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export interface MessageRecipient {
  uid: string;
  fullName: string;
  headline?: string;
  avatarUrl?: string;
  isPartnerFeatured?: boolean;
  contextType?: string;
  contextId?: string;
}

interface DirectMessageRow {
  id: number;
  senderUid: string;
  receiverUid: string;
  senderName: string;
  receiverName: string;
  subject: string;
  body: string;
  contextType: string;
  isRead: boolean;
  createdAt: string;
}

interface MessageComposerModalProps {
  open: boolean;
  onClose: () => void;
  recipient: MessageRecipient | null;
}

export function MessageComposerModal({
  open,
  onClose,
  recipient,
}: MessageComposerModalProps) {
  const { user, profile, authFetch, refreshUnreadMessages } = useAuth();
  const { t } = useLanguage();
  const [messages, setMessages] = useState<DirectMessageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sentNotice, setSentNotice] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadThread = useCallback(async () => {
    if (!open || !user || !recipient?.uid) return;
    setLoading(true);
    setError('');
    try {
      const res = await authFetch(
        `/api/messages/thread/${encodeURIComponent(recipient.uid)}`
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Unable to load conversation.');
      }
      const data = await res.json();
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      refreshUnreadMessages().catch(() => {});
    } catch (err: any) {
      setError(err.message || t('Unable to load messages.', 'सन्देश लोड गर्न सकिएन।'));
    } finally {
      setLoading(false);
    }
  }, [open, user, recipient?.uid, authFetch, refreshUnreadMessages, t]);

  useEffect(() => {
    if (open) {
      setSentNotice('');
      setDraft('');
      loadThread();
    }
  }, [open, loadThread]);

  useEffect(() => {
    if (messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  if (!open || !recipient) return null;

  const isSelf = Boolean(profile?.uid && profile.uid === recipient.uid);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !recipient.uid || sending) return;
    setSending(true);
    setError('');
    setSentNotice('');
    try {
      const res = await authFetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverUid: recipient.uid,
          receiverName: recipient.fullName,
          body: text,
          contextType: recipient.contextType || 'partner',
          contextId: recipient.contextId || '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to send message.');
      }
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      setDraft('');
      setSentNotice(t('Message delivered to Inbox', 'सन्देश इनबक्समा पठाइयो'));
      refreshUnreadMessages().catch(() => {});
    } catch (err: any) {
      setError(err.message || t('Unable to send message.', 'सन्देश पठाउन सकिएन।'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('Direct Message', 'प्रत्यक्ष सन्देश')}
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#CED0D4] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Messenger Header */}
        <div className="bg-[#1877F2] text-white px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {recipient.avatarUrl ? (
              <img
                src={recipient.avatarUrl}
                alt={recipient.fullName}
                className="w-11 h-11 rounded-full object-cover border-2 border-white shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-white text-[#1877F2] font-extrabold text-[17px] flex items-center justify-center shrink-0">
                {(recipient.fullName || 'N').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-[16px] truncate">{recipient.fullName}</h3>
                {recipient.isPartnerFeatured && (
                  <ShieldCheck className="w-4 h-4 text-[#FDE047] shrink-0" aria-hidden="true" />
                )}
              </div>
              <p className="text-[12.5px] text-white/90 truncate">
                {recipient.headline || t('NagrikSewa Verified Messaging', 'नागरिक सेवा प्रमाणित सन्देश')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <Link
                to={`/messages?to=${encodeURIComponent(recipient.uid)}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-[#1877F2] hover:bg-[#E7F3FF] text-[12.5px] font-bold transition-colors"
              >
                <span>{t('Inbox', 'इनबक्स')}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close chat', 'च्याट बन्द गर्नुहोस्')}
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Thread Body */}
        <div className="flex-1 overflow-y-auto bg-[#F0F2F5] p-4 space-y-3 min-h-[260px] max-h-[52vh]">
          {!user ? (
            <div className="bg-white rounded-2xl border border-[#CED0D4] p-6 text-center space-y-3">
              <MessageCircle className="w-10 h-10 text-[#1877F2] mx-auto" />
              <h4 className="font-bold text-[17px] text-[#050505]">
                {t('Sign in to send a private message', 'प्रत्यक्ष सन्देश पठाउन लगइन गर्नुहोस्')}
              </h4>
              <p className="text-[14px] text-[#65676B]">
                {t(
                  'Your conversation with this partner is saved safely in your NagrikSewa Inbox so you never need to share personal phone numbers.',
                  'तपाईंको सबै कुराकानी सुरक्षित रूपमा नागरिक सेवा इनबक्समा सुरक्षित रहन्छ।'
                )}
              </p>
              <Link
                to="/login"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[15px]"
              >
                <LogIn className="w-4 h-4" />
                <span>{t('Sign In to Message', 'सन्देश पठाउन लगइन गर्नुहोस्')}</span>
              </Link>
            </div>
          ) : isSelf ? (
            <div className="bg-white rounded-2xl border border-[#CED0D4] p-5 text-center text-[14px] text-[#65676B]">
              {t('This is your own profile. Open your Inbox to reply to citizen messages.', 'यो तपाईंको आफ्नै प्रोफाइल हो। अन्य सन्देशहरू हेर्न इनबक्स खोल्नुहोस्।')}
            </div>
          ) : loading ? (
            <div className="text-center py-8 text-[14px] text-[#65676B] font-semibold">
              {t('Loading conversation...', 'वार्तालाप लोड हुँदैछ...')}
            </div>
          ) : messages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#CED0D4] p-5 text-center space-y-2">
              <MessageCircle className="w-8 h-8 text-[#1877F2] mx-auto" />
              <p className="font-bold text-[15px] text-[#050505]">
                {t(`Message ${recipient.fullName}`, `${recipient.fullName} लाई सन्देश पठाउनुहोस्`)}
              </p>
              <p className="text-[13.5px] text-[#65676B]">
                {t(
                  'Ask about citizen services, required documents, appointments, or assistance fees directly.',
                  'सेवा, आवश्यक कागजात, समय वा सहायता शुल्कबारे सिधै सोध्नुहोस्।'
                )}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const mine = msg.senderUid === profile?.uid;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[14.5px] leading-relaxed shadow-2xs ${
                      mine
                        ? 'bg-[#1877F2] text-white rounded-br-sm'
                        : 'bg-white text-[#050505] border border-[#CED0D4] rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                  </div>
                  <span className="text-[11px] text-[#65676B] mt-1 px-1">
                    {new Date(msg.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Status / Errors */}
        {(error || sentNotice) && (
          <div
            className={`px-4 py-2 text-[13px] font-semibold flex items-center gap-2 ${
              error ? 'bg-red-50 text-red-700' : 'bg-[#E7F3FF] text-[#1877F2]'
            }`}
          >
            {!error && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{error || sentNotice}</span>
          </div>
        )}

        {/* Composer */}
        {user && !isSelf && (
          <form
            onSubmit={handleSend}
            className="bg-white border-t border-[#CED0D4] p-3 flex items-end gap-2"
          >
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t(
                `Write a message to ${recipient.fullName}...`,
                `${recipient.fullName} लाई सन्देश लेख्नुहोस्...`
              )}
              className="flex-1 bg-[#F0F2F5] border border-[#CED0D4] focus:border-[#1877F2] focus:bg-white rounded-2xl px-3.5 py-2 text-[14.5px] text-[#050505] placeholder:text-[#65676B] resize-none focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white font-bold text-[14.5px] shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{sending ? t('Sending...', 'पठाउँदै...') : t('Send', 'पठाउनुहोस्')}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
