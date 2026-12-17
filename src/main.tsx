import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    const updateSW = registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        const checkForUpdate = () => {
          registration.update().catch(() => {});
        };
        window.addEventListener('focus', checkForUpdate);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            checkForUpdate();
          }
        });
      },
      onNeedRefresh() {
        void updateSW(true);
      },
    });
  } else if (import.meta.env.DEV) {
    const base = import.meta.env.BASE_URL || '/';
    navigator.serviceWorker
      .register(`${base}dev-sw.js?dev-sw`, { scope: base, type: 'module' })
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(<App />);
