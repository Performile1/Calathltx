import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { APP_SHELL_COPY } from '../data/appShellI18n';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary' | 'compact';
  className?: string;
}

export function PWAInstallButton({
  variant = 'secondary',
  className = '',
}: PWAInstallButtonProps) {
  const { locale } = useI18n();
  const copy = APP_SHELL_COPY[locale];
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  async function handleClick() {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  }

  const baseClass =
    variant === 'primary'
      ? 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'compact'
        ? 'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 cursor-pointer'
        : 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 cursor-pointer';

  const label = isIOS ? copy.installIosBtn : copy.installBtn;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${baseClass} ${className}`}
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl sm:rounded-2xl pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[var(--border-strong)] sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="calathltx.com"
                  className="h-11 w-11 rounded-xl border border-[var(--border-subtle)]"
                />
                <div>
                  <h3
                    id="pwa-install-title"
                    className="font-display text-lg font-bold text-[var(--text-primary)]"
                  >
                    {isIOS ? copy.installGuideTitle : copy.installAndroidTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    calathltx.com · iOS &amp; Android
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={copy.close}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-[var(--text-secondary)]">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 p-4">
                <p className="font-semibold text-[var(--text-primary)]">
                  iPhone / iPad (Safari)
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
                  <li>{copy.installIosStep1}</li>
                  <li className="flex items-center gap-1">
                    <span>{copy.installIosStep2}</span>
                    <Share
                      className="inline h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                  </li>
                  <li>{copy.installIosStep3}</li>
                </ol>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 p-4">
                <p className="font-semibold text-[var(--text-primary)]">
                  Android (Chrome)
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
                  <li>{copy.installAndroidStep1}</li>
                  <li>{copy.installAndroidStep2}</li>
                </ol>
              </div>

              {!isIOS && !isAndroid && (
                <p className="text-xs text-[var(--text-muted)]">
                  {copy.installDesktopHint}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              {copy.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
