import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const VISIBILITY_STORAGE_KEY = 'ns_ai_assistant_visible_v1';

interface AiAssistantContextValue {
  isVisible: boolean;
  isOpen: boolean;
  showAssistant: () => void;
  hideAssistant: () => void;
  toggleVisibility: () => void;
  openAssistant: () => void;
  closeAssistant: () => void;
  toggleOpen: () => void;
}

const AiAssistantContext = createContext<AiAssistantContextValue | null>(null);

export function AiAssistantProvider({ children }: { children: React.ReactNode }) {
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem(VISIBILITY_STORAGE_KEY);
      if (saved === 'false') return false;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(VISIBILITY_STORAGE_KEY, isVisible ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [isVisible]);

  const showAssistant = useCallback(() => {
    setIsVisible(true);
  }, []);

  const hideAssistant = useCallback(() => {
    setIsOpen(false);
    setIsVisible(false);
  }, []);

  const toggleVisibility = useCallback(() => {
    setIsVisible((prev) => {
      const next = !prev;
      if (!next) setIsOpen(false);
      return next;
    });
  }, []);

  const openAssistant = useCallback(() => {
    setIsVisible(true);
    setIsOpen(true);
  }, []);

  const closeAssistant = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleOpen = useCallback(() => {
    setIsVisible(true);
    setIsOpen((prev) => !prev);
  }, []);

  return (
    <AiAssistantContext.Provider
      value={{
        isVisible,
        isOpen,
        showAssistant,
        hideAssistant,
        toggleVisibility,
        openAssistant,
        closeAssistant,
        toggleOpen,
      }}
    >
      {children}
    </AiAssistantContext.Provider>
  );
}

export function useAiAssistant() {
  const ctx = useContext(AiAssistantContext);
  if (!ctx) {
    throw new Error('useAiAssistant must be used inside AiAssistantProvider');
  }
  return ctx;
}
