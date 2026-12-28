import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
export function checkFirebaseTarget(client, deployment, functions, aliases) {
  const expected = {
    projectId: 'calathltx',
    appId: '1:192910872393:web:ba31128aac3e3317f65498',
    authDomain: 'calathltx.firebaseapp.com',
    messagingSenderId: '192910872393',
    storageBucket: 'calathltx.firebasestorage.app',
    firestoreDatabaseId: '(default)',
  };
  for (const [key, value] of Object.entries(expected))
    if (client[key] !== value)
      throw new Error(
        `Firebase target mismatch in ${key}. Refusing deployment.`
      );
  if ('apiKey' in client)
    throw new Error(
      'Keep the web API key in VITE_FIREBASE_API_KEY, not the checked-in target file.'
    );
  if (
    deployment.firestore?.length !== 1 ||
    deployment.firestore[0].database !== '(default)' ||
    deployment.firestore[0].rules !== 'firestore.rules'
  )
    throw new Error(
      'Firestore deployment must target only the configured (default) database.'
    );
  if (functions.databaseId !== '(default)')
    throw new Error('Cloud Function database target must be (default).');
  if (deployment.storage?.rules !== 'storage.rules')
    throw new Error('Unexpected Storage rules target.');
  if (aliases.projects?.default !== 'calathltx')
    throw new Error('Firebase CLI default project must be calathltx.');
  return 'Firebase targets agree: calathltx / (default) / calathltx.firebasestorage.app. This checks files only, not live resources or permissions.';
}

export function main(args = process.argv.slice(2)) {
  try {
    console.log(
      checkFirebaseTarget(
        read('firebase-applet-config.json'),
        read('firebase.json'),
        read('functions/database.json'),
        read('.firebaserc')
      )
    );
    if (!args.includes('--deploy')) return 0;
    if (!args.includes('--confirm-reviewed-rules'))
      throw new Error(
        'Review/test Firestore and Storage rules first. Deployment REPLACES targeted live rules. Re-run with --confirm-reviewed-rules only after owner review.'
      );
    console.log(
      'Deploying ONLY rules/Storage/community to calathltx; existing authenticated Firebase owner access is required. No data migration is performed.'
    );
    const result = spawnSync(
      'firebase',
      [
        'deploy',
        '--project',
        'calathltx',
        '--only',
        'functions:community,firestore:rules,storage',
      ],
      { cwd: root, stdio: 'inherit', shell: false }
    );
    if (result.error)
      throw new Error(
        'Firebase CLI could not start. Install firebase-tools and authenticate locally as the Firebase project owner.'
      );
    return result.status ?? 1;
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : 'Firebase target check failed.'
    );
    return 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main();
