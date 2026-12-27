import { WifiOff } from 'lucide-react';
import { APP_SHELL_COPY } from '../data/appShellI18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useI18n } from '../i18n';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { locale } = useI18n();
  const copy = APP_SHELL_COPY[locale];

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-lg bg-[var(--accent-warning)] px-3 py-2 text-xs font-semibold text-white shadow-lg sm:bottom-4 sm:right-auto"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{copy.offlineNotice}</span>
    </div>
  );
}
