import target from '../../firebase-applet-config.json';

export type FirebaseEnvironment = Partial<
  Record<
    | 'VITE_FIREBASE_API_KEY'
    | 'VITE_FIREBASE_PROJECT_ID'
    | 'VITE_FIREBASE_AUTH_DOMAIN'
    | 'VITE_FIREBASE_APP_ID'
    | 'VITE_FIREBASE_STORAGE_BUCKET'
    | 'VITE_FIREBASE_MESSAGING_SENDER_ID'
    | 'VITE_FIREBASE_DATABASE_ID',
    string
  >
>;
const IDENTITY_FIELDS = {
  VITE_FIREBASE_PROJECT_ID: 'projectId',
  VITE_FIREBASE_AUTH_DOMAIN: 'authDomain',
  VITE_FIREBASE_APP_ID: 'appId',
  VITE_FIREBASE_STORAGE_BUCKET: 'storageBucket',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'messagingSenderId',
  VITE_FIREBASE_DATABASE_ID: 'firestoreDatabaseId',
} as const;

/** The release targets one Firebase project. Reject mixed/old identity overrides
 * rather than combine an old project ID with the new app or bucket. Never return
 * environment values in diagnostics: only the variable names are safe to show. */
export function resolveFirebaseConnection(env: FirebaseEnvironment = {}) {
  const issues: string[] = [];
  const apiKey = env.VITE_FIREBASE_API_KEY?.trim() ?? '';
  if (!apiKey || /^(?:YOUR_|REPLACE_|MY_|CONFIGURE_|\.\.\.)/i.test(apiKey))
    issues.push(
      'Set VITE_FIREBASE_API_KEY from the calathltx web-app configuration.'
    );
  for (const [name, field] of Object.entries(IDENTITY_FIELDS) as [
    keyof typeof IDENTITY_FIELDS,
    (typeof IDENTITY_FIELDS)[keyof typeof IDENTITY_FIELDS],
  ][]) {
    const value = env[name]?.trim();
    if (value && value !== target[field])
      issues.push(
        `Remove or correct ${name}: it does not match this release’s Firebase target.`
      );
  }
  return {
    options: {
      apiKey,
      projectId: target.projectId,
      appId: target.appId,
      authDomain: target.authDomain,
      storageBucket: target.storageBucket,
      messagingSenderId: target.messagingSenderId,
    },
    databaseId: target.firestoreDatabaseId,
    ready: issues.length === 0,
    issues,
  };
}

export const firebaseConnection = resolveFirebaseConnection({
  VITE_FIREBASE_API_KEY: import.meta.env?.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_PROJECT_ID: import.meta.env?.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_APP_ID: import.meta.env?.VITE_FIREBASE_APP_ID,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env
    ?.VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_DATABASE_ID: import.meta.env?.VITE_FIREBASE_DATABASE_ID,
});
export function requireFirebaseConnection() {
  if (!firebaseConnection.ready)
    throw new Error(firebaseConnection.issues.join(' '));
}
