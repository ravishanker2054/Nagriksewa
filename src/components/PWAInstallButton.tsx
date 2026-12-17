import { CheckCircle2, Download, Laptop, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

export function PWAInstallButton({
  className = '',
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { canInstall, isInstalled, isMobile, inIframe, installing, promptInstall } = usePWAInstall();
  const { t } = useLanguage();

  if (isInstalled) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFDF5] border border-[#167B62]/40 text-[#15803D] text-xs font-extrabold ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
        <span>{t('Already Installed', 'पहिले नै इन्स्टल भइसकेको छ')}</span>
      </span>
    );
  }

  const label = compact
    ? isMobile
      ? t('Install Mobile App', 'मोबाइल एप इन्स्टल')
      : t('Install Desktop App', 'डेस्कटप एप इन्स्टल')
    : isMobile
      ? t('Install Mobile App', 'मोबाइल एप इन्स्टल गर्नुहोस्')
      : t('Install Desktop App', 'डेस्कटप एप इन्स्टल गर्नुहोस्');

  if (inIframe && !canInstall && typeof window !== 'undefined') {
    const standaloneHref = window.location.href;
    return (
      <a
        href={standaloneHref}
        target="_top"
        rel="noopener noreferrer"
        className={`ns-btn ns-btn-emerald text-xs sm:text-sm ${className}`}
      >
        {isMobile ? (
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Laptop className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{label}</span>
      </a>
    );
  }

  const handleClick = () => {
    void promptInstall();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={installing}
      className={`ns-btn ns-btn-emerald text-xs sm:text-sm disabled:opacity-70 ${className}`}
    >
      {canInstall ? (
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : isMobile ? (
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        <Laptop className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      <span>{installing ? t('Installing...', 'इन्स्टल हुँदैछ...') : label}</span>
    </button>
  );
}
