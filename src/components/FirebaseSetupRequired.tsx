export function FirebaseSetupRequired({ issues }: { issues: string[] }) {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-5 py-16 text-[var(--text-primary)]">
      <h1 className="text-3xl font-bold">
        calathltx — Firebase connection setup required
      </h1>
      <p>
        This release connects to Firebase project <strong>calathltx</strong>,
        database <strong>(default)</strong>. No connection to the previous
        project is used.
      </p>
      <ul role="alert" className="list-disc space-y-2 pl-5">
        {issues.map((issue) => (
          <li key={issue}>{issue}</li>
        ))}
      </ul>
      <p>
        The site owner must set <code>VITE_FIREBASE_API_KEY</code> using the new
        project’s web-app configuration, then rebuild/redeploy. Vite variables
        are bundled into browser code: never enter a service-account key or
        OAuth client secret.
      </p>
      <p>
        No Firebase SDK or shared-service request is started by this setup
        screen. This message does not mean that the database, security rules,
        Storage or Cloud Function have been deployed.
      </p>
      <a
        className="inline-block underline"
        href="https://github.com/Performile1/Calathltx/blob/main/docs/firebase-calathltx-setup.md"
        target="_blank"
        rel="noopener noreferrer"
      >
        Connection, owner deployment and acceptance-test checklist
      </a>
    </main>
  );
}
