import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, X, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../context/DataContext';
import { apiUrl, parseJsonResponse } from '../lib/api';

interface SuggestedService {
  slug: string;
  titleEn: string;
  titleNe: string;
  officialUrl?: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  services?: SuggestedService[];
}

export function AiAssistantWidget() {
  const { lang, t } = useLanguage();
  const { services } = useData();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        lang === 'ne'
          ? 'नमस्ते! म नागरिक सेवा सहायक हुँ। सरकारी वा निजी सेवा प्रक्रिया, आवश्यक कागजात वा कार्यालय खोज्न मलाई सोध्नुहोस्। (नोट: नागरिक सेवा निजी सहायता प्लेटफर्म हो।)'
          : 'Hello! I am the NagrikSewa Help Assistant. Ask me about Nepal service procedures, required documents, offices, or how to navigate this site. (Note: NagrikSewa is a private guidance platform.)',
    },
  ]);

  const buildLocalReply = (qText: string): { reply: string; suggestedServices: SuggestedService[] } => {
    const tokens = qText.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
    const matched = services
      .filter((s) => {
        const hay = `${s.titleEn} ${s.titleNe} ${s.summaryEn} ${s.summaryNe} ${s.authorityEn}`.toLowerCase();
        return tokens.some((tok) => hay.includes(tok));
      })
      .slice(0, 4)
      .map((s) => ({
        slug: s.slug,
        titleEn: s.titleEn,
        titleNe: s.titleNe,
        officialUrl: s.officialUrl,
      }));
    if (matched.length > 0) {
      return {
        reply: t(
          'Here are matching NagrikSewa guides for your query. Click any service below to view full steps, required documents, fees, and official links:',
          'तपाईंको प्रश्नसँग मिल्ने नागरिक सेवा गाइडहरू तल छन्। पूरा प्रक्रिया र कागजात सूची हेर्न सेवामा क्लिक गर्नुहोस्:'
        ),
        suggestedServices: matched,
      };
    }
    return {
      reply: t(
        'Please browse our Government Services, Office Directory (7 Provinces / 77 Districts), or Document Assistance Center using the menu for step-by-step guidance.',
        'कृपया विस्तृत जानकारी र कागजात सूचीका लागि सरकारी सेवा, कार्यालय निर्देशिका वा कागजात सहायता केन्द्र हेर्नुहोस्।'
      ),
      suggestedServices: [],
    };
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(apiUrl('/api/ai/assist'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, language: lang }),
      });
      const data = await parseJsonResponse<{
        reply?: string;
        suggestedServices?: SuggestedService[];
        error?: string;
      }>(res);
      if (!data) {
        const local = buildLocalReply(trimmed);
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: local.reply, services: local.suggestedServices },
        ]);
        return;
      }
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Assistant unavailable.');
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || '',
          services: data.suggestedServices || [],
        },
      ]);
    } catch {
      const local = buildLocalReply(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: local.reply, services: local.suggestedServices },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#102A43] hover:bg-[#1B3B5A] text-white text-sm font-semibold shadow-lg transition-transform hover:scale-[1.02]"
          aria-label={t('Open NagrikSewa Help Assistant', 'नागरिक सेवा सहायक खोल्नुहोस्')}
        >
          <MessageSquare className="w-4 h-4 text-[#68D391]" aria-hidden="true" />
          <span>{t('Help Assistant', 'सेवा सहायक')}</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[390px] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
          <div className="bg-[#102A43] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">
                {t('NagrikSewa Help Assistant', 'नागरिक सेवा सहायक')}
              </div>
              <div className="text-[11px] text-slate-300">
                {t('Verified guidance · Do not share sensitive IDs', 'प्रमाणित मार्गदर्शन · गोप्य विवरण नपठाउनुहोस्')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-slate-300 hover:text-white"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F8FC]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#2385D1] text-white'
                      : 'bg-white border border-slate-200 text-[#102A43]'
                  }`}
                >
                  {m.text}
                </div>
                {m.services && m.services.length > 0 && (
                  <div className="mt-2 space-y-1 w-full max-w-[88%]">
                    {m.services.map((s) => (
                      <div
                        key={s.slug}
                        className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <Link
                          to={`/services/${s.slug}`}
                          onClick={() => setOpen(false)}
                          className="font-medium text-[#102A43] hover:text-[#159447] truncate"
                        >
                          {t(s.titleEn, s.titleNe)}
                        </Link>
                        {s.officialUrl && (
                          <a
                            href={s.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#2385D1] shrink-0"
                            title="Official portal"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500">
                {t('Checking verified directory...', 'प्रमाणित विवरण जाँच गरिँदैछ...')}
              </div>
            )}
          </div>

          <form
            onSubmit={sendMessage}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t(
                'Ask about passport, PAN, NOC, offices...',
                'राहदानी, प्यान, एनओसी वा कार्यालयबारे सोध्नुहोस्...'
              )}
              className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-[#2385D1]"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-2.5 rounded-lg bg-[#159447] hover:bg-[#117A3B] text-white disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
