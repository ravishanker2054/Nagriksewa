import React, { useEffect, useId, useRef } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface HomeOnePageModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl' | 'media';
  dark?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function HomeOnePageModal({
  open,
  onClose,
  title,
  subtitle,
  size = 'lg',
  dark = false,
  headerActions,
  children,
}: HomeOnePageModalProps) {
  const { t } = useLanguage();
  const modalId = useId();
  const pushedHistoryRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    try {
      window.history.pushState({ ...(window.history.state || {}), nsHomeModal: modalId }, '');
      pushedHistoryRef.current = true;
    } catch {
      pushedHistoryRef.current = false;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };

    const handlePopState = () => {
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handlePopState);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handlePopState);
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        try {
          if (window.history.state?.nsHomeModal === modalId) {
            window.history.back();
          }
        } catch {
          // ignore history rollback error
        }
      }
    };
  }, [open, modalId]);

  if (!open) return null;

  const widthClass =
    size === 'md'
      ? 'sm:max-w-xl'
      : size === 'lg'
      ? 'sm:max-w-3xl'
      : size === 'xl'
      ? 'sm:max-w-5xl'
      : 'sm:max-w-4xl';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || t('Details view', 'विवरण')}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0C1D30]/75 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${widthClass} h-[96dvh] sm:h-auto sm:max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl overflow-hidden border shadow-2xl ${
          dark
            ? 'bg-[#0B1726] border-slate-700 text-white'
            : 'bg-white border-[#E7E3DA] text-[#102A43]'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b shrink-0 ${
            dark ? 'border-slate-800 bg-[#0F2034]' : 'border-[#E7E3DA] bg-[#F8F6F0]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Back', 'पछाडि फर्कनुहोस्')}
              className={`sm:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border shrink-0 ${
                dark
                  ? 'border-slate-700 text-white hover:bg-slate-800'
                  : 'border-[#E7E3DA] bg-white text-[#102A43] hover:bg-slate-50'
              }`}
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              {title && (
                <h3
                  className={`font-display font-bold text-base sm:text-lg truncate ${
                    dark ? 'text-white' : 'text-[#102A43]'
                  }`}
                >
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className={`text-xs truncate ${dark ? 'text-slate-300' : 'text-[#526273]'}`}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close modal', 'बन्द गर्नुहोस्')}
              className={`inline-flex items-center justify-center w-11 h-11 rounded-xl border transition-colors ${
                dark
                  ? 'border-slate-700 text-white hover:bg-slate-800'
                  : 'border-[#E7E3DA] bg-white text-[#102A43] hover:border-[#C9A45C]'
              }`}
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
