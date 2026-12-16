import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

export function PWAInstallButton({
  className = '',
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (isInstalled) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8F6F0] border border-[#167B62]/35 text-[#167B62] text-xs font-bold ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 text-[#167B62]" aria-hidden="true" />
        <span>{t('App Installed', 'एप इन्स्टल भयो')}</span>
      </span>
    );
  }

  const handleClick = async () => {
    if (canInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') return;
    }
    navigate('/mobile-app');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`ns-btn ns-btn-emerald text-xs sm:text-sm ${className}`}
    >
      {canInstall ? (
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      <span>
        {compact
          ? t('Install App', 'एप डाउनलोड')
          : canInstall
            ? t('Install Mobile App Now', 'मोबाइल एप तुरुन्त इन्स्टल गर्नुहोस्')
            : t('Get Mobile App / Play Store', 'मोबाइल एप र प्ले स्टोर')}
      </span>
    </button>
  );
}
