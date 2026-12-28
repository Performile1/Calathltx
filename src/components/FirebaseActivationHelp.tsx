import { useState } from 'react';
import { signInWithGoogle } from '../firebase';
export function FirebaseActivationHelp() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <details className="experience-card space-y-3">
      <summary className="cursor-pointer font-semibold">
        Fix shared saving, uploads & community activation
      </summary>
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        <li>
          A Firebase project owner must deploy the repository’s Firestore rules
          to the configured calathltx (default) database, Storage rules to the
          configured bucket, and the community Cloud Function. A Vercel deployment does not
          do this.
        </li>
        <li>
          Enable Google sign-in and add this website’s domain to Firebase
          Authentication’s authorized domains. Use your existing Firebase
          project, not a new/default database.
        </li>
        <li>
          Sign in with a verified administrator. Firestore recognizes the
          existing owner, an admin custom claim, or the server-managed admins
          registry. Storage uploads require the existing owner or an admin
          custom claim; a local demo is never authorized.
        </li>
        <li>
          Create missing exercise records in Exercises, save shared settings in
          Growth & partners, then test a second member session. Grant the launch
          campaign only after reviewing its settings; activation does not issue
          rewards or alter billing automatically.
        </li>
      </ol>
      <a
        className="block underline"
        href="https://github.com/Performile1/Calathltx/blob/main/docs/firebase-calathltx-setup.md"
        target="_blank"
        rel="noopener noreferrer"
      >
        Owner setup commands and verification checklist
      </a>
      <button
        className="experience-button"
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await signInWithGoogle();
          } catch {
            setError(
              'Google sign-in failed. Check the authorized domain, provider setup and popup permissions.'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Signing in…' : 'Sign in with Google (real account)'}
      </button>
      {error && <p role="alert">{error}</p>}
      <p className="text-xs">
        Do not paste service-account keys or credentials into this form. Keep
        Firebase server credentials out of browser/Vite environment variables.
      </p>
    </details>
  );
}
