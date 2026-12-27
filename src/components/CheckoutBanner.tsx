import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { CheckoutStatus } from '../config/creem';
import { useI18n } from '../i18n';

interface CheckoutBannerProps {
  status: CheckoutStatus;
  onDismiss: () => void;
  onOpenDocs: () => void;
}

export function CheckoutBanner({
  status,
  onDismiss,
  onOpenDocs,
}: CheckoutBannerProps) {
  const { t } = useI18n();
  if (!status) return null;

  const isSuccess = status === 'success';

  return (
    <div
      role="status"
      className={`border-b ${
        isSuccess
          ? 'bg-[var(--accent-success-soft)] border-[var(--accent-success)]/30'
          : 'bg-[var(--accent-warning-soft)] border-[var(--accent-warning-raw)]/40'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-start gap-3">
          {isSuccess ? (
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-success)]"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-warning)]"
              aria-hidden="true"
            />
          )}
          <div className="text-sm leading-relaxed text-[var(--text-primary)]">
            <p className="font-semibold">
              {isSuccess ? t.banner.successTitle : t.banner.cancelTitle}
            </p>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              {isSuccess ? t.banner.successBody : t.banner.cancelBody}{' '}
              <button
                type="button"
                onClick={onOpenDocs}
                className="font-medium underline underline-offset-4 text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                {t.banner.webhookGuide}
              </button>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.banner.dismiss}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
