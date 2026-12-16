import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function OfflineIndicator() {
  const { t } = useLanguage();
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 bg-[#102A43] text-white border border-amber-400/50 rounded-xl px-4 py-3 shadow-xl flex items-center gap-3 text-xs"
    >
      <WifiOff className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
      <span>
        {t(
          'You are currently offline. Cached NagrikSewa pages remain viewable; live orders sync once back online.',
          'तपाईं हाल अफलाइन हुनुहुन्छ। पहिले खोलिएका पृष्ठहरू हेर्न सकिन्छ; अनलाइन भएपछि अर्डर सिङ्क हुनेछ।'
        )}
      </span>
    </div>
  );
}
