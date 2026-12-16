import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../context/DataContext';
import { useChromeVisibility } from '../context/ChromeVisibilityContext';
import { useAiAssistant } from '../context/AiAssistantContext';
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

interface FloatingPos {
  x: number;
  y: number;
}

const STORAGE_POS_KEY = 'ns_ai_assistant_pos_v1';

function clampPosition(x: number, y: number, width: number, height: number): FloatingPos {
  if (typeof window === 'undefined') return { x, y };
  const margin = 8;
  const maxX = Math.max(margin, window.innerWidth - width - margin);
  const maxY = Math.max(margin, window.innerHeight - height - margin);
  return {
    x: Math.min(Math.max(margin, x), maxX),
    y: Math.min(Math.max(margin, y), maxY),
  };
}

export function AiAssistantWidget() {
  const { lang, t } = useLanguage();
  const { services } = useData();
  const { chromeVisible } = useChromeVisibility();
  const {
    isVisible,
    isOpen: open,
    showAssistant,
    hideAssistant,
    openAssistant,
    closeAssistant,
  } = useAiAssistant();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [justHiddenHint, setJustHiddenHint] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        lang === 'ne'
          ? 'नमस्ते! म नागरिक सेवा AI सहायक हुँ। सरकारी वा निजी सेवा प्रक्रिया, आवश्यक कागजात वा कार्यालय खोज्न मलाई सोध्नुहोस्। (नोट: नागरिक सेवा स्वतन्त्र निजी सहायता प्लेटफर्म हो।)'
          : 'Hello! I am the NagrikSewa AI Assistant. Ask me about Nepal service procedures, required documents, offices, or how to navigate this site. (Note: NagrikSewa is an independent guidance platform.)',
    },
  ]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const [pos, setPos] = useState<FloatingPos | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_POS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<FloatingPos>;
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return clampPosition(parsed.x, parsed.y, 195, 52);
      }
    } catch {
      // ignore storage failure
    }
    return null;
  });

  const [isDragging, setIsDragging] = useState(false);

  // Keep widget inside viewport if window resizes or chat box expands/collapses
  useEffect(() => {
    if (!pos || !isVisible) return;
    const syncBounds = () => {
      const el = containerRef.current;
      const rect = el?.getBoundingClientRect();
      const w = rect?.width || (open ? 360 : 195);
      const h = rect?.height || (open ? 420 : 52);
      const clamped = clampPosition(pos.x, pos.y, w, h);
      if (clamped.x !== pos.x || clamped.y !== pos.y) {
        setPos(clamped);
      }
    };
    const raf = window.requestAnimationFrame(syncBounds);
    window.addEventListener('resize', syncBounds);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncBounds);
    };
  }, [pos, open, isVisible]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag.active) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        setIsDragging(true);
      }
      if (!drag.moved) return;
      const el = containerRef.current;
      const rect = el?.getBoundingClientRect();
      const w = rect?.width || (open ? 360 : 195);
      const h = rect?.height || (open ? 420 : 52);
      const next = clampPosition(drag.origX + dx, drag.origY + dy, w, h);
      setPos(next);
    };

    const handlePointerUp = () => {
      const drag = dragStateRef.current;
      if (!drag.active) return;
      drag.active = false;
      drag.pointerId = null;
      setIsDragging(false);
      if (drag.moved && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const saved = clampPosition(rect.left, rect.top, rect.width, rect.height);
        setPos(saved);
        try {
          window.localStorage.setItem(STORAGE_POS_KEY, JSON.stringify(saved));
        } catch {
          // ignore storage failure
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [open]);

  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-no-drag="true"]')) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
    };
  };

  const resetPosition = () => {
    setPos(null);
    try {
      window.localStorage.removeItem(STORAGE_POS_KEY);
    } catch {
      // ignore
    }
  };

  const handleHide = () => {
    hideAssistant();
    setJustHiddenHint(true);
    window.setTimeout(() => setJustHiddenHint(false), 3800);
  };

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

  // When hidden by the user, show only a compact right-edge restore tab (plus Menu/Footer controls)
  if (!isVisible) {
    return (
      <>
        {justHiddenHint && (
          <div
            role="status"
            className="fixed bottom-20 lg:bottom-6 right-4 z-50 bg-[#0B224B] text-white border border-[#FACC15]/70 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xl flex items-center gap-2"
          >
            <EyeOff className="w-3.5 h-3.5 text-[#FACC15] shrink-0" aria-hidden="true" />
            <span>
              {t(
                'AI Assistant hidden. Tap the side icon, Menu, or Footer to show.',
                'AI सहायक लुकाइयो। देखाउन छेउको बटन, मेनु वा फुटर थिच्नुहोस्।'
              )}
            </span>
          </div>
        )}

        <button
          type="button"
          data-chrome-ignore="true"
          onClick={showAssistant}
          title={t('Show AI Assistant', 'AI सहायक देखाउनुहोस्')}
          aria-label={t('Show AI Assistant', 'AI सहायक देखाउनुहोस्')}
          className={`fixed right-0 z-40 flex items-center justify-center w-8 h-11 rounded-l-xl bg-[#0B224B]/90 hover:bg-[#0E316D] text-[#FACC15] border border-r-0 border-[#FACC15]/75 shadow-lg transition-all duration-300 ${
            chromeVisible ? 'bottom-24 lg:bottom-8' : 'bottom-10 lg:bottom-8'
          }`}
        >
          <Eye className="w-4 h-4" aria-hidden="true" />
        </button>
      </>
    );
  }

  const positionedStyle: React.CSSProperties | undefined = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px`, right: 'auto', bottom: 'auto' }
    : undefined;

  return (
    <div
      ref={containerRef}
      data-chrome-ignore="true"
      style={positionedStyle}
      className={`fixed z-50 touch-none select-none ${
        !pos
          ? `right-3.5 md:right-5 transition-all duration-300 ${
              chromeVisible ? 'bottom-20 lg:bottom-5' : 'bottom-4 lg:bottom-5'
            }`
          : ''
      } ${isDragging ? 'scale-[1.03] opacity-95' : ''}`}
    >
      {!open ? (
        <div className="inline-flex items-center rounded-full bg-gradient-to-r from-[#081F4A] via-[#0C2C66] to-[#0B2354] border border-[#FACC15]/85 shadow-[0_10px_28px_rgba(6,24,61,0.42)] p-1 pr-1.5 gap-1">
          <button
            type="button"
            onPointerDown={startDrag}
            onClick={() => {
              if (dragStateRef.current.moved) {
                dragStateRef.current.moved = false;
                return;
              }
              openAssistant();
            }}
            className="cursor-grab active:cursor-grabbing inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-white font-bold text-[13.5px] hover:bg-white/10 transition-colors"
            title={t('Drag anywhere or click to open AI Assistant', 'जहाँसुकै सार्नुहोस् वा खोल्न थिच्नुहोस्')}
            aria-label={t('Open NagrikSewa AI Assistant', 'नागरिक सेवा AI सहायक खोल्नुहोस्')}
          >
            <GripVertical className="w-3.5 h-3.5 text-[#FACC15]/75 -ml-1" aria-hidden="true" />
            <Bot className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
            <span className="whitespace-nowrap">{t('AI Assistant', 'AI सहायक')}</span>
          </button>

          <button
            type="button"
            data-no-drag="true"
            onClick={handleHide}
            title={t('Hide AI Assistant button', 'AI सहायक बटन लुकाउनुहोस्')}
            aria-label={t('Hide AI Assistant', 'AI सहायक लुकाउनुहोस्')}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-[#FACC15] text-white/85 hover:text-[#0B224B] flex items-center justify-center transition-colors shrink-0"
          >
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="w-[340px] sm:w-[390px] bg-white border border-[#DCE6F5] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh] select-text">
          <div
            onPointerDown={startDrag}
            className="bg-gradient-to-r from-[#081F4A] to-[#0E3272] text-white px-4 py-3.5 flex items-center justify-between border-b border-[#FACC15]/50 cursor-grab active:cursor-grabbing touch-none select-none"
          >
            <div className="flex items-center gap-2 min-w-0">
              <GripVertical className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#F8FAFC] truncate flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t('NagrikSewa AI Assistant', 'नागरिक सेवा AI सहायक')}</span>
                </div>
                <div className="text-[11px] text-[#FDE047] truncate">
                  {t('Drag header anywhere · Verified guidance', 'माथिल्लो भाग तानेर जहाँसुकै राख्नुहोस्')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0" data-no-drag="true">
              {pos && (
                <button
                  type="button"
                  onClick={resetPosition}
                  className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15"
                  title={t('Reset position', 'पूर्वस्थानमा फर्काउनुहोस्')}
                  aria-label="Reset assistant position"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleHide}
                className="p-1.5 rounded-lg text-white/80 hover:text-[#FACC15] hover:bg-white/15"
                title={t('Hide AI Assistant button', 'AI सहायक लुकाउनुहोस्')}
                aria-label="Hide assistant"
              >
                <EyeOff className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={closeAssistant}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15"
                aria-label="Close assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F7FC]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#0B224B] text-white'
                      : 'bg-white border border-[#DCE6F5] text-[#0B224B]'
                  }`}
                >
                  {m.text}
                </div>
                {m.services && m.services.length > 0 && (
                  <div className="mt-2 space-y-1 w-full max-w-[88%]">
                    {m.services.map((s) => (
                      <div
                        key={s.slug}
                        className="bg-white border border-[#DCE6F5] rounded-lg px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <Link
                          to={`/services/${s.slug}`}
                          onClick={() => closeAssistant()}
                          className="font-semibold text-[#0B224B] hover:text-[#0066FF] truncate"
                        >
                          {t(s.titleEn, s.titleNe)}
                        </Link>
                        {s.officialUrl && (
                          <a
                            href={s.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0066FF] shrink-0"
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
              <div className="text-xs text-[#4B607F]">
                {t('Checking verified directory...', 'प्रमाणित विवरण जाँच गरिँदैछ...')}
              </div>
            )}
          </div>

          <form
            onSubmit={sendMessage}
            className="p-3 bg-white border-t border-[#DCE6F5] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t(
                'Ask about passport, PAN, NOC, offices...',
                'राहदानी, प्यान, एनओसी वा कार्यालयबारे सोध्नुहोस्...'
              )}
              className="flex-1 text-sm bg-[#F4F7FC] border border-[#DCE6F5] rounded-xl px-3 py-2 text-[#0B224B] focus:outline-none focus:border-[#0066FF]"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white disabled:opacity-50 transition-colors"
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
