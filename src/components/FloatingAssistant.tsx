import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, ChevronDown, X } from 'lucide-react';
import { useI18n } from '../i18n';
/** Portal escapes the app's hidden wellness tab; one authenticated owner holds
 * the draft. This non-modal panel never blocks unrelated account controls. */
export function FloatingAssistant({
  children,
  appMode = false,
  dirty = false,
}: {
  children: ReactNode;
  appMode?: boolean;
  dirty?: boolean;
}) {
  const { locale } = useI18n(),
    sv = locale === 'sv';
  const [open, setOpen] = useState(false),
    [mounted, setMounted] = useState(false);
  const panel = useRef<HTMLDivElement>(null),
    launcher = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setMounted(true);
    const hash = () => {
      if (window.location.hash === '#training-assistant') setOpen(true);
    };
    hash();
    window.addEventListener('hashchange', hash);
    const click = (e: MouseEvent) => {
      const target = e.target as Element;
      if (target.closest?.('a[href="#training-assistant"]')) setOpen(true);
    };
    document.addEventListener('click', click);
    return () => {
      window.removeEventListener('hashchange', hash);
      document.removeEventListener('click', click);
    };
  }, []);
  useEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    const minimize = () => {
      setOpen(false);
      launcher.current?.focus({ preventScroll: true });
    };
    window.addEventListener('member-coach-minimize', minimize);
    return () => window.removeEventListener('member-coach-minimize', minimize);
  }, []);
  function close() {
    setOpen(false);
    launcher.current?.focus({ preventScroll: true });
  }
  const content = (
    <aside
      className={`floating-assistant ${appMode ? 'floating-assistant--app' : ''}`}
      aria-label={sv ? 'Träningsassistent' : 'Training assistant'}
    >
      <div
        id="member-coach-panel"
        ref={panel}
        role="region"
        aria-labelledby="member-coach-title"
        tabIndex={-1}
        hidden={!open}
        className="floating-assistant-panel"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            close();
          }
        }}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] p-4">
          <h2 id="member-coach-title" className="font-bold text-base">
            {sv ? 'Min träningsassistent' : 'My training assistant'}
          </h2>
          <button
            type="button"
            onClick={close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
            aria-label={sv ? 'Minimera assistenten' : 'Minimize assistant'}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="floating-assistant-body member-content p-4 text-sm space-y-4">
          {children}
        </div>
      </div>
      <button
        ref={launcher}
        type="button"
        className="floating-assistant-launcher"
        aria-expanded={open}
        aria-controls="member-coach-panel"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span>{sv ? 'Träningsassistent' : 'Training assistant'}</span>
        {dirty && (
          <span
            className="h-2 w-2 rounded-full bg-white"
            title={sv ? 'Osparade ändringar' : 'Unsaved changes'}
          />
        )}{' '}
        {open && <ChevronDown className="h-4 w-4" aria-hidden="true" />}
      </button>
    </aside>
  );
  // SSR renders no overlay; client mount never changes or loads account state.
  return mounted ? createPortal(content, document.body) : null;
}
