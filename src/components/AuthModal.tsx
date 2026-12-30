import { useEffect, useState } from 'react';
import { AlertTriangle, LogOut, ShieldCheck, X } from 'lucide-react';
import { ADMIN_COPY } from '../data/adminI18n';
import { useI18n } from '../i18n';
import {
  passwordSignIn,
  registerMember,
  resetMemberPassword,
  setOwnPassword,
  authMessage,
} from '../services/memberAuth';
import { AppUser, MemberRecord, UserPlan } from '../types/calcomp';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login'|'register';
  user: AppUser | null;
  plan: UserPlan;
  members: MemberRecord[];
  onClose: () => void;
  onLoginMember: (member: MemberRecord) => void;
  onRegisterMember: (
    email: string,
    name: string,
    passwordHash: string
  ) => MemberRecord;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => void;
  onSwitchPlan: (plan: UserPlan) => void;
  onOpenAdmin: () => void;
  canOpenAdmin?: boolean;
  onSimulateRestorePayment: (email: string) => void;
}

export function AuthModal({
  open,
  initialMode = 'login',
  user,
  plan,
  members,
  onClose,
  onLoginMember,
  onRegisterMember,
  onGoogleSignIn,
  onSignOut,
  onSwitchPlan,
  onOpenAdmin,
  canOpenAdmin = false,
  onSimulateRestorePayment,
}: AuthModalProps) {
  const { locale, t } = useI18n();
  const copy = ADMIN_COPY[locale].auth;
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  useEffect(()=>{if(open){setMode(initialMode);setError('');setNotice('');}},[open,initialMode]);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const googleBtnLabel =
    locale === 'sv'
      ? 'Fortsätt med Google'
      : locale === 'fr'
        ? 'Continuer avec Google'
        : locale === 'de'
          ? 'Mit Google fortfahren'
          : 'Continue with Google';

  const orDividerLabel =
    locale === 'sv'
      ? 'eller e-post och lösenord'
      : locale === 'fr'
        ? 'ou email et mot de passe'
        : locale === 'de'
          ? 'oder E-Mail und Passwort'
          : 'or email and password';

  async function handleGoogleClick() {
    setBusy(true);
    setError('');
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.includes('@')) {
      setError(t.auth.invalidEmail);
      return;
    }
    if (password.trim().length < 6) {
      setError(copy.passwordTooShort);
      return;
    }

    setBusy(true);
    setError('');
    try {
      if (mode === 'register') {
        await registerMember(
          normalizedEmail,
          password,
          name.trim() || normalizedEmail.split('@')[0]
        );
        setNotice(
          locale==='sv'?'Verifieringsmejl skickat. Bekräfta adressen och logga in för att bygga din personliga träningsplan.':'Verification email sent. Verify your address and sign in to build your personal workout plan.'
        );
      } else {
        await passwordSignIn(normalizedEmail, password);
        onClose();
      }
      setPassword('');
    } catch (error) {
      setError(authMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const statusLabel =
    user?.status === 'suspended'
      ? copy.statusSuspended
      : user?.status === 'past_due'
        ? copy.statusPastDue
        : copy.statusActive;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-xl font-bold text-[var(--text-primary)]"
            >
              {user
                ? locale === 'sv'
                  ? 'Ditt konto'
                  : 'Your account'
                : locale === 'sv'
                  ? 'Logga in eller skapa konto'
                  : 'Sign in or create account'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {locale === 'sv'
                ? 'Riktigt medlemskonto via Google eller verifierad e-post. Admin kräver Google.'
                : 'Real member account via Google or verified email. Administrator access requires Google.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.auth.closeAria}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!user&&<p className="mt-4 rounded-lg bg-[var(--accent-soft)] p-3 text-sm">{locale==='sv'?'Nytt konto? Efter verifierad inloggning börjar du med åtta steg för din personliga träningsplan.':'New account? After verified sign-in, start with eight steps to build your personal workout plan.'}</p>}
        {notice && (
          <p role="status" className="mt-3 text-sm">
            {notice}
          </p>
        )}
        {user && error && <p role="alert">{error}</p>}
        {user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[var(--text-primary)]">
                  {user.displayName}
                </p>
                <span className="text-xs font-semibold text-[var(--accent-primary)]">
                  {canOpenAdmin ? copy.roleAdmin : copy.roleMember}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {user.email}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <div>
                  <span className="block text-[var(--text-muted)]">
                    {copy.planLabel}
                  </span>
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {plan === 'pro' ? t.auth.proPreview : t.auth.basicName}
                  </strong>
                </div>
                <div>
                  <span className="block text-[var(--text-muted)]">
                    {copy.memberStatusLabel}
                  </span>
                  <strong
                    className={`font-semibold ${
                      user.status === 'suspended'
                        ? 'text-[var(--accent-warning)]'
                        : user.status === 'past_due'
                          ? 'text-[var(--accent-warning)]'
                          : 'text-[var(--accent-success)]'
                    }`}
                  >
                    {statusLabel}
                  </strong>
                </div>
              </div>
            </div>

            {user.status === 'suspended' && (
              <div className="rounded-lg border border-[var(--accent-warning)]/40 bg-[var(--accent-warning)]/10 p-3 text-xs text-[var(--text-primary)]">
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-warning)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">{copy.suspendedNotice}</p>
                    {user.suspendedReason && (
                      <p className="mt-1 text-[var(--text-secondary)]">
                        {user.suspendedReason}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onSimulateRestorePayment(user.email)}
                      className="mt-2 inline-flex min-h-[34px] items-center rounded-md bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                    >
                      {copy.restorePaymentBtn}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {user.authSource === 'firebase' && (
              <div className="space-y-2">
                <label className="block">
                  {locale === 'sv'
                    ? 'Skapa eller ändra ditt lösenord'
                    : 'Create or change your password'}
                  <input
                    className="experience-input"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  disabled={busy || newPassword.length < 12}
                  className="experience-button secondary"
                  onClick={async () => {
                    setBusy(true);
                    setError('');
                    try {
                      await setOwnPassword(newPassword);
                      setNewPassword('');
                      setNotice(
                        'Lösenordet uppdaterat. Adminåtkomst kräver fortfarande Google. / Password updated; admin access still requires Google.'
                      );
                    } catch (e) {
                      setError(authMessage(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Spara nytt lösenord / Save new password
                </button>
              </div>
            )}
            {canOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{copy.openAdminBtn}</span>
              </button>
            )}

            {user.status !== 'suspended' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchPlan('basic')}
                  className={`min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer ${
                    plan === 'basic'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t.auth.basicModeBtn}
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchPlan('pro')}
                  className={`min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer ${
                    plan === 'pro'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t.auth.proModeBtn}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onSignOut();
                onClose();
              }}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t.auth.signOutBtn}</span>
            </button>
          </div>
        ) : (
          <div className="mt-5">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleClick}
              className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] disabled:opacity-60 cursor-pointer"
            >
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{googleBtnLabel}</span>
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span>{orDividerLabel}</span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`min-h-[36px] rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {copy.tabSignIn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`min-h-[36px] rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {copy.tabRegister}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    {t.auth.nameLabel}
                  </span>
                  <input
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.auth.namePlaceholder}
                    className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  />
                </label>
              )}

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {t.auth.emailLabel}
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  {copy.passwordLabel}
                </span>
                <input
                  type="password"
                  autoComplete={mode==='register'?'new-password':'current-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={copy.passwordPlaceholder}
                  className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                />
              </label>

              {error && (
                <p className="text-xs font-medium text-[var(--accent-warning)]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 cursor-pointer"
              >
                {mode === 'login' ? copy.tabSignIn : copy.tabRegister}
              </button>
              <button
                type="button"
                className="text-sm underline"
                disabled={busy || !email.includes('@')}
                onClick={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    await resetMemberPassword(email.trim());
                    setNotice(
                      'Om adressen kan återställas skickas ett mejl. / If eligible, a password-reset email has been sent.'
                    );
                  } catch {
                    setNotice(
                      'Om adressen kan återställas skickas ett mejl. Kontrollera även anslutningen. / If eligible, check your email and connection.'
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Glömt lösenord? / Forgot password?
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
