export function AccountInitializationNotice({
  issue,
  busy,
  onRetry,
  onSignIn,
}: {
  issue: { code: string; message: string } | null;
  busy: boolean;
  onRetry: () => void;
  onSignIn: () => void;
}) {
  if (!issue && !busy) return null;
  return (
    <section
      className="experience-card m-4 space-y-3"
      aria-label="Firebase account setup"
    >
      <h2 className="font-bold">
        {busy
          ? 'Initializing your Firebase account…'
          : 'Google sign-in succeeded; account setup needs attention'}
      </h2>
      {issue && (
        <p role="alert">
          {issue.message}{' '}
          <span className="font-mono text-xs">({issue.code})</span>
        </p>
      )}
      <p className="text-sm">
        Project: calathltx · Firestore: (default). Retrying does not deploy
        rules or grant administrator access. An undeployed or denied ruleset
        still requires the Firebase owner.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="experience-button"
          disabled={busy}
          onClick={onRetry}
        >
          Retry account initialization
        </button>
        <button
          type="button"
          className="experience-button secondary"
          disabled={busy}
          onClick={onSignIn}
        >
          Sign in with Google again
        </button>
      </div>
      <a
        className="text-sm underline"
        href="https://github.com/Performile1/Calathltx/blob/main/docs/firebase-calathltx-setup.md"
        target="_blank"
        rel="noopener noreferrer"
      >
        Firebase owner activation instructions
      </a>
    </section>
  );
}
