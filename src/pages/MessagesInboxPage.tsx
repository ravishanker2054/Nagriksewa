import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCheck,
  Inbox,
  LogIn,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface ConversationSummary {
  otherUid: string;
  otherName: string;
  otherHeadline: string;
  otherAvatarUrl: string;
  isPartnerFeatured: boolean;
  lastMessage: string;
  lastSenderUid: string;
  lastContextType: string;
  lastAt: string;
  unreadCount: number;
  totalCount: number;
}

interface InboxContact {
  id: number;
  uid: string;
  fullName: string;
  headline: string;
  avatarUrl: string;
  isPartnerFeatured: boolean;
  locationLabel: string;
}

interface ThreadMessage {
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

interface ThreadRecipient {
  id: number;
  uid: string;
  fullName: string;
  headline: string;
  avatarUrl: string;
  isPartnerFeatured: boolean;
  locationLabel: string;
}

export function MessagesInboxPage() {
  const { user, profile, authFetch, refreshUnreadMessages } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTo = searchParams.get('to') || '';

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [contacts, setContacts] = useState<InboxContact[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [listMode, setListMode] = useState<'chats' | 'people'>('chats');

  const [activeUid, setActiveUid] = useState(requestedTo);
  const [activeRecipient, setActiveRecipient] = useState<ThreadRecipient | null>(null);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadInbox = useCallback(async () => {
    if (!user) {
      setLoadingInbox(false);
      return;
    }
    setLoadingInbox(true);
    try {
      const res = await authFetch('/api/messages/inbox');
      if (!res.ok) throw new Error('Unable to load inbox.');
      const data = await res.json();
      const convs: ConversationSummary[] = Array.isArray(data.conversations)
        ? data.conversations
        : [];
      setConversations(convs);
      setContacts(Array.isArray(data.contacts) ? data.contacts : []);
      setUnreadCount(Number(data.unreadCount || 0));
      refreshUnreadMessages().catch(() => {});

      setActiveUid((prev) => {
        if (requestedTo) return requestedTo;
        if (prev) return prev;
        return convs[0]?.otherUid || '';
      });
    } catch (err: any) {
      setError(err.message || t('Unable to load inbox.', 'इनबक्स लोड गर्न सकिएन।'));
    } finally {
      setLoadingInbox(false);
    }
  }, [user, authFetch, requestedTo, refreshUnreadMessages, t]);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  useEffect(() => {
    if (requestedTo) {
      setActiveUid(requestedTo);
    }
  }, [requestedTo]);

  const loadThread = useCallback(
    async (otherUid: string) => {
      if (!user || !otherUid) {
        setActiveRecipient(null);
        setMessages([]);
        return;
      }
      setLoadingThread(true);
      setError('');
      try {
        const res = await authFetch(
          `/api/messages/thread/${encodeURIComponent(otherUid)}`
        );
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || 'Unable to load conversation.');
        }
        const data = await res.json();
        setActiveRecipient(data.recipient || null);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setConversations((prev) =>
          prev.map((c) => (c.otherUid === otherUid ? { ...c, unreadCount: 0 } : c))
        );
        refreshUnreadMessages().catch(() => {});
      } catch (err: any) {
        setError(err.message || t('Unable to load messages.', 'सन्देश लोड गर्न सकिएन।'));
      } finally {
        setLoadingThread(false);
      }
    },
    [user, authFetch, refreshUnreadMessages, t]
  );

  useEffect(() => {
    if (activeUid) {
      loadThread(activeUid);
    }
  }, [activeUid, loadThread]);

  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  const handleSelectPartner = (uid: string) => {
    setActiveUid(uid);
    setSearchParams({ to: uid });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeUid || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await authFetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverUid: activeUid,
          receiverName: activeRecipient?.fullName || '',
          body: text,
          contextType: 'inbox',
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
      await loadInbox();
    } catch (err: any) {
      setError(err.message || t('Unable to send message.', 'सन्देश पठाउन सकिएन।'));
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.otherName.toLowerCase().includes(q) ||
        c.otherHeadline.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
    );
  }, [conversations, searchTerm]);

  const filteredContacts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.headline.toLowerCase().includes(q) ||
        c.locationLabel.toLowerCase().includes(q)
    );
  }, [contacts, searchTerm]);

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#F0F2F5] py-10 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-[#CED0D4] shadow-sm p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#E7F3FF] text-[#1877F2] flex items-center justify-center mx-auto">
            <Inbox className="w-8 h-8" />
          </div>
          <h1 className="text-[24px] font-extrabold text-[#050505]">
            {t('NagrikSewa Messages Inbox', 'नागरिक सेवा सन्देश इनबक्स')}
          </h1>
          <p className="text-[15px] text-[#65676B]">
            {t(
              'Sign in to read your messages, ask verified Partners questions, and keep every citizen-service conversation in one safe Messenger-style inbox.',
              'आफ्ना सन्देशहरू पढ्न, प्रमाणित साझेदारहरूसँग कुरा गर्न र सबै कुराकानी सुरक्षित इनबक्समा राख्न लगइन गर्नुहोस्।'
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[15px]"
            >
              <LogIn className="w-4 h-4" />
              <span>{t('Sign In to Open Inbox', 'इनबक्स खोल्न लगइन गर्नुहोस्')}</span>
            </Link>
            <Link
              to="/partners"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[15px]"
            >
              <Users className="w-4 h-4" />
              <span>{t('Browse Our Partners', 'साझेदारहरू हेर्नुहोस्')}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F0F2F5] py-4 sm:py-6 px-3 sm:px-5">
      <div className="max-w-[1280px] mx-auto space-y-4">
        {/* Top Messenger Header Bar */}
        <div className="bg-white rounded-2xl border border-[#CED0D4] shadow-xs px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[20px] sm:text-[22px] font-extrabold text-[#050505]">
                  {t('Messages Inbox', 'सन्देश इनबक्स')}
                </h1>
                {unreadCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1877F2] text-white text-[12px] font-bold">
                    {unreadCount} {t('Unread', 'नपढिएका')}
                  </span>
                )}
              </div>
              <p className="text-[13.5px] text-[#65676B]">
                {t(
                  'Direct, private citizen & partner messaging — no phone numbers exposed',
                  'नागरिक र साझेदार बीच प्रत्यक्ष तथा सुरक्षित सन्देश सेवा'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadInbox()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[13.5px]"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{t('Refresh', 'रिफ्रेस')}</span>
            </button>
            <Link
              to="/partners"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[13.5px]"
            >
              <Users className="w-4 h-4" />
              <span>{t('Find Partners', 'साझेदार खोज्नुहोस्')}</span>
            </Link>
          </div>
        </div>

        {/* Main Split Inbox */}
        <div className="bg-white rounded-2xl border border-[#CED0D4] shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
          {/* Left Panel: Conversations & New Chat Directory */}
          <div
            className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#CED0D4] flex flex-col ${
              activeUid ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="p-3.5 border-b border-[#CED0D4] space-y-2.5 bg-white">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setListMode('chats')}
                  className={`py-2 px-3 rounded-xl text-[13.5px] font-bold transition-colors ${
                    listMode === 'chats'
                      ? 'bg-[#1877F2] text-white'
                      : 'bg-[#E4E6EB] text-[#050505] hover:bg-[#D8DADF]'
                  }`}
                >
                  {t('All Chats', 'सबै च्याट')} ({conversations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setListMode('people')}
                  className={`py-2 px-3 rounded-xl text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    listMode === 'people'
                      ? 'bg-[#1877F2] text-white'
                      : 'bg-[#E4E6EB] text-[#050505] hover:bg-[#D8DADF]'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t('New Chat', 'नयाँ च्याट')}</span>
                </button>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('Search Messenger...', 'च्याट वा साझेदार खोज्नुहोस्...')}
                  className="w-full bg-[#F0F2F5] border border-[#CED0D4] focus:border-[#1877F2] focus:bg-white rounded-full pl-9 pr-4 py-2 text-[14px] text-[#050505] placeholder:text-[#65676B] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#F0F2F5] max-h-[540px]">
              {loadingInbox ? (
                <div className="p-6 text-center text-[14px] text-[#65676B]">
                  {t('Loading Inbox...', 'इनबक्स लोड हुँदैछ...')}
                </div>
              ) : listMode === 'chats' ? (
                filteredConversations.length === 0 ? (
                  <div className="p-6 text-center space-y-3">
                    <MessageCircle className="w-10 h-10 text-[#1877F2] mx-auto" />
                    <p className="text-[14.5px] font-bold text-[#050505]">
                      {t('No conversations yet', 'अहिलेसम्म कुनै वार्तालाप छैन')}
                    </p>
                    <p className="text-[13px] text-[#65676B]">
                      {t(
                        'Start a new conversation with a verified Partner or citizen.',
                        'कुनै साझेदार वा सदस्यसँग नयाँ कुराकानी सुरु गर्नुहोस्।'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setListMode('people')}
                      className="px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[13.5px]"
                    >
                      {t('Start New Chat', 'नयाँ च्याट सुरु गर्नुहोस्')}
                    </button>
                  </div>
                ) : (
                  filteredConversations.map((conv) => {
                    const isSelected = conv.otherUid === activeUid;
                    return (
                      <button
                        key={conv.otherUid}
                        type="button"
                        onClick={() => handleSelectPartner(conv.otherUid)}
                        className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition-colors ${
                          isSelected
                            ? 'bg-[#E7F3FF] border-l-4 border-[#1877F2]'
                            : 'hover:bg-[#F0F2F5]'
                        }`}
                      >
                        {conv.otherAvatarUrl ? (
                          <img
                            src={conv.otherAvatarUrl}
                            alt={conv.otherName}
                            className="w-12 h-12 rounded-full object-cover border border-[#CED0D4] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#1877F2] text-white font-bold text-[17px] flex items-center justify-center shrink-0">
                            {(conv.otherName || 'N').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[15px] text-[#050505] truncate flex items-center gap-1">
                              {conv.otherName}
                              {conv.isPartnerFeatured && (
                                <ShieldCheck className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                              )}
                            </span>
                            {conv.unreadCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-[#1877F2] text-white text-[11px] font-bold shrink-0">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[13px] truncate mt-0.5 ${
                              conv.unreadCount > 0
                                ? 'font-bold text-[#050505]'
                                : 'text-[#65676B]'
                            }`}
                          >
                            {conv.lastSenderUid === profile?.uid ? `${t('You', 'तपाईं')}: ` : ''}
                            {conv.lastMessage}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )
              ) : (
                filteredContacts.map((person) => (
                  <button
                    key={person.uid}
                    type="button"
                    onClick={() => {
                      handleSelectPartner(person.uid);
                      setListMode('chats');
                    }}
                    className={`w-full text-left px-3.5 py-3 flex items-center gap-3 hover:bg-[#F0F2F5] transition-colors ${
                      person.uid === activeUid ? 'bg-[#E7F3FF]' : ''
                    }`}
                  >
                    {person.avatarUrl ? (
                      <img
                        src={person.avatarUrl}
                        alt={person.fullName}
                        className="w-11 h-11 rounded-full object-cover border border-[#CED0D4] shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#1877F2] text-white font-bold text-[16px] flex items-center justify-center shrink-0">
                        {(person.fullName || 'N').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[14.5px] text-[#050505] truncate">
                          {person.fullName}
                        </span>
                        {person.isPartnerFeatured && (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                        )}
                      </div>
                      <p className="text-[12.5px] text-[#65676B] truncate">
                        {person.headline || person.locationLabel || t('NagrikSewa Member', 'सदस्य')}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Panel: Active Thread */}
          <div
            className={`lg:col-span-8 flex flex-col bg-[#F0F2F5] ${
              activeUid ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {!activeUid ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#E7F3FF] text-[#1877F2] flex items-center justify-center">
                  <MessageCircle className="w-8 h-8" />
                </div>
                <h2 className="text-[20px] font-extrabold text-[#050505]">
                  {t('Select a conversation or start a new chat', 'कुनै वार्तालाप छान्नुहोस् वा नयाँ सुरु गर्नुहोस्')}
                </h2>
                <p className="text-[14.5px] text-[#65676B] max-w-md">
                  {t(
                    'All messages with verified NagrikSewa Partners and community members stay organized here.',
                    'प्रमाणित साझेदार र सदस्यहरूसँगका सबै सन्देशहरू यहाँ सुरक्षित रहन्छन्।'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setListMode('people')}
                  className="px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[14.5px]"
                >
                  {t('Message a Partner', 'साझेदारलाई सन्देश पठाउनुहोस्')}
                </button>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="bg-white border-b border-[#CED0D4] px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveUid('');
                        setSearchParams({});
                      }}
                      className="lg:hidden w-9 h-9 rounded-full bg-[#E4E6EB] text-[#050505] flex items-center justify-center shrink-0"
                      aria-label={t('Back to chats', 'पछाडि फर्कनुहोस्')}
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    {activeRecipient?.avatarUrl ? (
                      <img
                        src={activeRecipient.avatarUrl}
                        alt={activeRecipient.fullName}
                        className="w-11 h-11 rounded-full object-cover border border-[#CED0D4] shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#1877F2] text-white font-bold text-[16px] flex items-center justify-center shrink-0">
                        {(activeRecipient?.fullName || 'N').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="font-bold text-[16px] text-[#050505] truncate">
                          {activeRecipient?.fullName || t('Conversation', 'वार्तालाप')}
                        </h2>
                        {activeRecipient?.isPartnerFeatured && (
                          <ShieldCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
                        )}
                      </div>
                      <p className="text-[12.5px] text-[#65676B] truncate">
                        {activeRecipient?.headline || activeRecipient?.locationLabel || ''}
                      </p>
                    </div>
                  </div>
                  {activeRecipient?.uid && (
                    <Link
                      to={`/partners/${encodeURIComponent(activeRecipient.uid)}`}
                      className="px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-[13px] shrink-0"
                    >
                      {t('View Profile', 'प्रोफाइल हेर्नुहोस्')}
                    </Link>
                  )}
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[460px]">
                  {loadingThread ? (
                    <div className="text-center py-10 text-[14.5px] text-[#65676B] font-semibold">
                      {t('Loading messages...', 'सन्देश लोड हुँदैछ...')}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-[#CED0D4] p-6 text-center max-w-md mx-auto my-6 space-y-2">
                      <MessageCircle className="w-9 h-9 text-[#1877F2] mx-auto" />
                      <p className="font-bold text-[15.5px] text-[#050505]">
                        {t('Say hello in Messenger', 'पहिलो सन्देश पठाउनुहोस्')}
                      </p>
                      <p className="text-[13.5px] text-[#65676B]">
                        {t(
                          'Ask your service question below. Replies will appear right in this thread.',
                          'आफ्नो प्रश्न तल लेख्नुहोस्। जवाफ यही थ्रेडमा आउनेछ।'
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
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-2xs ${
                              mine
                                ? 'bg-[#1877F2] text-white rounded-br-sm'
                                : 'bg-[#E4E6EB] text-[#050505] rounded-bl-sm'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-[#65676B] mt-1 px-1">
                            <span>
                              {new Date(msg.createdAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {mine && msg.isRead && (
                              <CheckCheck className="w-3.5 h-3.5 text-[#1877F2]" />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                {error && (
                  <div className="px-4 py-2 bg-red-50 text-red-700 text-[13.5px] font-semibold">
                    {error}
                  </div>
                )}

                {/* Send Form */}
                <form
                  onSubmit={handleSend}
                  className="bg-white border-t border-[#CED0D4] p-3.5 flex items-end gap-2.5"
                >
                  <textarea
                    rows={2}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t('Type a message...', 'सन्देश लेख्नुहोस्...')}
                    className="flex-1 bg-[#F0F2F5] border border-[#CED0D4] focus:border-[#1877F2] focus:bg-white rounded-2xl px-4 py-2.5 text-[15px] text-[#050505] placeholder:text-[#65676B] resize-none focus:outline-none"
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
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white font-bold text-[15px] shrink-0 transition-colors"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{sending ? t('Sending...', 'पठाउँदै...') : t('Send', 'पठाउनुहोस्')}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
