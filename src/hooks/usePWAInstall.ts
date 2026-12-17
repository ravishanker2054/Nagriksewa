import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallPlatform = 'android' | 'ios' | 'desktop';

const INSTALLED_STORAGE_KEY = 'nagriksewa_pwa_installed';

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

function detectPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const maxTouchPoints = navigator.maxTouchPoints || 0;
  const isIOS =
    (/iPad|iPhone|iPod/.test(ua) || (/\bMacintosh\b/.test(ua) && maxTouchPoints > 1)) &&
    !(window as { MSStream?: unknown }).MSStream;
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function checkStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function readPersistedInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  if (checkStandaloneDisplay()) return true;
  if (cachedDeferredPrompt) return false;
  try {
    return window.localStorage.getItem(INSTALLED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function persistInstalledFlag(installed: boolean) {
  if (typeof window === 'undefined') return;
  try {
    if (installed) {
      window.localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(INSTALLED_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction errors
  }
}

if (typeof window !== 'undefined') {
  if (checkStandaloneDisplay()) {
    persistInstalledFlag(true);
  }

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedDeferredPrompt = e as BeforeInstallPromptEvent;
    // Chrome only emits beforeinstallprompt when the app is NOT currently installed.
    persistInstalledFlag(false);
    promptListeners.forEach((cb) => cb());
  });

  window.addEventListener('appinstalled', () => {
    cachedDeferredPrompt = null;
    persistInstalledFlag(true);
    promptListeners.forEach((cb) => cb());
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    cachedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => readPersistedInstalled());
  const [installing, setInstalling] = useState(false);

  const platform = detectPlatform();
  const isIOS = platform === 'ios';
  const isAndroid = platform === 'android';
  const isMobile =
    isIOS ||
    isAndroid ||
    (typeof navigator !== 'undefined' && /Mobi|Tablet/i.test(navigator.userAgent || ''));

  const inIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  useEffect(() => {
    const sync = () => {
      setDeferredPrompt(cachedDeferredPrompt);
      if (checkStandaloneDisplay()) {
        persistInstalledFlag(true);
        setIsInstalled(true);
        return;
      }
      if (cachedDeferredPrompt) {
        setIsInstalled(false);
        return;
      }
      setIsInstalled(readPersistedInstalled());
    };

    promptListeners.add(sync);

    const navAny = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<{ platform?: string; url?: string }>>;
    };
    if (typeof navAny?.getInstalledRelatedApps === 'function') {
      navAny
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            persistInstalledFlag(true);
            setIsInstalled(true);
          }
        })
        .catch(() => {});
    }

    const onInstalled = () => {
      cachedDeferredPrompt = null;
      setDeferredPrompt(null);
      persistInstalledFlag(true);
      setIsInstalled(true);
    };

    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);

    return () => {
      promptListeners.delete(sync);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'shared' | 'unavailable'> => {
    if (checkStandaloneDisplay() || isInstalled) {
      persistInstalledFlag(true);
      setIsInstalled(true);
      return 'accepted';
    }

    setInstalling(true);
    try {
      let activePrompt = deferredPrompt || cachedDeferredPrompt;
      if (!activePrompt && typeof window !== 'undefined') {
        activePrompt = await new Promise<BeforeInstallPromptEvent | null>((resolve) => {
          let settled = false;
          const finish = (evt: BeforeInstallPromptEvent | null) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            promptListeners.delete(onPromptReady);
            resolve(evt);
          };
          const onPromptReady = () => {
            if (cachedDeferredPrompt) {
              finish(cachedDeferredPrompt);
            }
          };
          const timer = window.setTimeout(() => {
            finish(cachedDeferredPrompt);
          }, 250);
          promptListeners.add(onPromptReady);
        });
      }

      if (activePrompt) {
        // Clear immediately since Chromium only permits prompt() once per event instance
        cachedDeferredPrompt = null;
        setDeferredPrompt(null);
        promptListeners.forEach((cb) => cb());

        try {
          await activePrompt.prompt();
          const choice = await activePrompt.userChoice;
          if (choice.outcome === 'accepted') {
            persistInstalledFlag(true);
            setIsInstalled(true);
          }
          return choice.outcome;
        } catch {
          return 'unavailable';
        }
      }

      if (isIOS && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: 'NagrikSewa — नागरिक सेवा',
            url: window.location.origin,
          });
          return 'shared';
        } catch {
          return 'unavailable';
        }
      }

      return 'unavailable';
    } finally {
      setInstalling(false);
    }
  };

  return {
    platform,
    isIOS,
    isAndroid,
    isMobile,
    inIframe,
    canInstall: Boolean(deferredPrompt || cachedDeferredPrompt) && !isInstalled,
    isInstalled,
    installing,
    promptInstall,
  };
}
