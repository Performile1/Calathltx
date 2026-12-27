import { useState } from 'react';
import { Check, CheckCircle2, Circle, Copy, Lock, AlertCircle } from 'lucide-react';
import { ADMIN_COPY } from '../data/adminI18n';
import { useI18n } from '../i18n';
import { INTERNAL_JSON_SCHEMA_SNIPPET } from '../services/cmsStore';
import { QaCheckItem } from '../types/calcomp';

interface AdminPlaybookTabProps {
  items: QaCheckItem[];
  onCycleStatus: (id: string) => void;
}

export function AdminPlaybookTab({ items, onCycleStatus }: AdminPlaybookTabProps) {
  const { locale } = useI18n();
  const copy = ADMIN_COPY[locale].admin.playbook;
  const [copied, setCopied] = useState(false);

  const aiItems = items.filter((i) => i.group === 'ai_studio');
  const qaItems = items.filter((i) => i.group === 'qa_edge');
  const ytItems = items.filter((i) => i.group === 'youtube');

  async function handleCopySchema() {
    try {
      await navigator.clipboard.writeText(INTERNAL_JSON_SCHEMA_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in embedded iframe
    }
  }

  function renderStatusIcon(status: QaCheckItem['status']) {
    if (status === 'passed') {
      return <CheckCircle2 className="h-4 w-4 text-[var(--accent-success)]" aria-hidden="true" />;
    }
    if (status === 'blocked') {
      return <AlertCircle className="h-4 w-4 text-[var(--accent-warning)]" aria-hidden="true" />;
    }
    return <Circle className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />;
  }

  function renderStatusLabel(status: QaCheckItem['status']) {
    if (status === 'passed') return copy.statusPassed;
    if (status === 'blocked') return copy.statusBlocked;
    return copy.statusPending;
  }

  function renderGroup(title: string, subtitle: string, list: QaCheckItem[]) {
    return (
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
          {title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {subtitle}
        </p>
        <div className="mt-4 divide-y divide-[var(--border-subtle)]">
          {list.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onCycleStatus(item.id)}
              className="flex w-full items-start justify-between gap-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]/50 px-2 rounded-lg cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0">{renderStatusIcon(item.status)}</span>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {item.detail}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 text-xs font-semibold ${
                  item.status === 'passed'
                    ? 'text-[var(--accent-success)]'
                    : item.status === 'blocked'
                    ? 'text-[var(--accent-warning)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {renderStatusLabel(item.status)}
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-4 flex items-start gap-3">
        <Lock
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            {copy.heading}
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {copy.notice}
          </p>
        </div>
      </div>

      {renderGroup(copy.aiStudioTitle, copy.aiStudioSub, aiItems)}

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {copy.jsonSchemaTitle}
          </h3>
          <button
            type="button"
            onClick={handleCopySchema}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--accent-success)]" aria-hidden="true" />
                <span>{copy.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.copySchema}</span>
              </>
            )}
          </button>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono-num text-xs leading-relaxed text-[var(--text-primary)]">
          <code>{INTERNAL_JSON_SCHEMA_SNIPPET}</code>
        </pre>
      </section>

      {renderGroup(copy.qaEdgeTitle, copy.qaEdgeSub, qaItems)}
      {renderGroup(copy.youtubeTitle, copy.youtubeSub, ytItems)}
    </div>
  );
}
