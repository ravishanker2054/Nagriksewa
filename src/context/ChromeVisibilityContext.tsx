import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';

interface ChromeVisibilityContextValue {
  chromeVisible: boolean;
  scrolledPastTop: boolean;
  nearBottomFooter: boolean;
  showChrome: () => void;
  setLock: (key: string, locked: boolean) => void;
}

const ChromeVisibilityContext = createContext<ChromeVisibilityContextValue>({
  chromeVisible: true,
  scrolledPastTop: false,
  nearBottomFooter: false,
  showChrome: () => {},
  setLock: () => {},
});

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, video, audio, summary, [role="button"], [role="tab"], [role="link"], [contenteditable="true"]';

export function ChromeVisibilityProvider({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const [chromeVisible, setChromeVisible] = useState(true);
  const [scrolledPastTop, setScrolledPastTop] = useState(false);
  const [nearBottomFooter, setNearBottomFooter] = useState(false);

  const lastScrollY = useRef(0);
  const locksRef = useRef<Set<string>>(new Set());
  const chromeVisibleRef = useRef(true);

  useEffect(() => {
    chromeVisibleRef.current = chromeVisible;
  }, [chromeVisible]);

  // Always reveal header and bottom navigation on route transitions
  useEffect(() => {
    setChromeVisible(true);
    chromeVisibleRef.current = true;
    lastScrollY.current = window.scrollY || 0;
  }, [pathname]);

  const showChrome = useCallback(() => {
    setChromeVisible(true);
    chromeVisibleRef.current = true;
  }, []);

  const setLock = useCallback((key: string, locked: boolean) => {
    if (locked) {
      locksRef.current.add(key);
      setChromeVisible(true);
      chromeVisibleRef.current = true;
    } else {
      locksRef.current.delete(key);
    }
  }, []);

  useEffect(() => {
    lastScrollY.current = window.scrollY || 0;

    let ticking = false;
    const evaluateScroll = () => {
      ticking = false;
      const currentY = Math.max(0, window.scrollY || 0);
      const delta = currentY - lastScrollY.current;
      const docHeight = document.documentElement.scrollHeight || 0;
      const viewportHeight = window.innerHeight || 0;
      const distanceFromBottom = docHeight - (currentY + viewportHeight);

      setScrolledPastTop(currentY > 140);
      setNearBottomFooter(distanceFromBottom < 360);

      if (locksRef.current.size > 0 || currentY <= 68) {
        if (!chromeVisibleRef.current) {
          setChromeVisible(true);
          chromeVisibleRef.current = true;
        }
        lastScrollY.current = currentY;
        return;
      }

      // Scrolling down while reading -> free full screen
      if (delta > 12 && currentY > 96) {
        if (chromeVisibleRef.current) {
          setChromeVisible(false);
          chromeVisibleRef.current = false;
        }
        lastScrollY.current = currentY;
        return;
      }

      // Scrolling up -> restore header and bottom navigation immediately
      if (delta < -8) {
        if (!chromeVisibleRef.current) {
          setChromeVisible(true);
          chromeVisibleRef.current = true;
        }
        lastScrollY.current = currentY;
      }
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(evaluateScroll);
      }
    };

    // Clicking / tapping anywhere on the reading area brings hidden header & footer bar back
    const handleDocumentClick = (e: MouseEvent) => {
      if (chromeVisibleRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('header, footer, nav, [data-chrome-ignore="true"]')) return;
      if (target.closest(INTERACTIVE_SELECTOR)) return;
      setChromeVisible(true);
      chromeVisibleRef.current = true;
    };

    evaluateScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('click', handleDocumentClick, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('click', handleDocumentClick);
    };
  }, []);

  return (
    <ChromeVisibilityContext.Provider
      value={{
        chromeVisible,
        scrolledPastTop,
        nearBottomFooter,
        showChrome,
        setLock,
      }}
    >
      {children}
    </ChromeVisibilityContext.Provider>
  );
}

export function useChromeVisibility() {
  return useContext(ChromeVisibilityContext);
}
