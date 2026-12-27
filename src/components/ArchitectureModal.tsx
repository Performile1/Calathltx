import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { CREEM_WEBHOOK_SNIPPET } from '../config/creem';
import {
  FIRESTORE_RULES_SNIPPET,
  FIRESTORE_SCHEMA_SNIPPET,
  STORAGE_RULES_SNIPPET,
} from '../data/architectureDocs';
import { useI18n } from '../i18n';

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

type DocTab = 'schema' | 'firestore' | 'storage' | 'webhook';

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<DocTab>('schema');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const tabs: { id: DocTab; label: string; desc: string; code: string }[] = [
    {
      id: 'schema',
      label: t.docs.tabs.schema.label,
      desc: t.docs.tabs.schema.desc,
      code: FIRESTORE_SCHEMA_SNIPPET,
    },
    {
      id: 'firestore',
      label: t.docs.tabs.firestore.label,
      desc: t.docs.tabs.firestore.desc,
      code: FIRESTORE_RULES_SNIPPET,
    },
    {
      id: 'storage',
      label: t.docs.tabs.storage.label,
      desc: t.docs.tabs.storage.desc,
      code: STORAGE_RULES_SNIPPET,
    },
    {
      id: 'webhook',
      label: t.docs.tabs.webhook.label,
      desc: t.docs.tabs.webhook.desc,
      code: CREEM_WEBHOOK_SNIPPET,
    },
  ];

  const active = tabs.find((item) => item.id === tab) ?? tabs[0];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="arch-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] p-5">
          <div>
            <h2
              id="arch-modal-title"
              className="font-display text-xl font-bold text-[var(--text-primary)]"
            >
              {t.docs.title}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t.docs.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.docs.closeAria}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-5 py-3">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setCopied(false);
                }}
                className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === item.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--accent-success)]" aria-hidden="true" />
                <span>{t.docs.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.docs.copy}</span>
              </>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <p className="mb-3 text-sm text-[var(--text-secondary)]">
            {active.desc}
          </p>
          <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono-num text-xs leading-relaxed text-[var(--text-primary)]">
            <code>{active.code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
