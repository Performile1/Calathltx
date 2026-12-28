import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveFirebaseConnection } from '../src/config/firebaseConnection.ts';
import { FirebaseSetupRequired } from '../src/components/FirebaseSetupRequired.tsx';
import { checkFirebaseTarget } from '../scripts/firebase-target.mjs';

// Non-credential test marker only: never call Firebase with this value.
const env = { VITE_FIREBASE_API_KEY: 'unit-test-marker-not-a-credential' };
const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));

test('new Firebase identity is complete and every deployment target uses calathltx/default', () => {
  const result = resolveFirebaseConnection(env);
  assert.equal(result.ready, true);
  assert.equal(result.options.projectId, 'calathltx');
  assert.equal(
    result.options.appId,
    '1:192910872393:web:ba31128aac3e3317f65498'
  );
  assert.equal(result.options.authDomain, 'calathltx.firebaseapp.com');
  assert.equal(result.options.storageBucket, 'calathltx.firebasestorage.app');
  assert.equal(result.options.messagingSenderId, '192910872393');
  assert.equal(result.databaseId, '(default)');
  assert.match(
    checkFirebaseTarget(
      read('firebase-applet-config.json'),
      read('firebase.json'),
      read('functions/database.json'),
      read('.firebaserc')
    ),
    /targets agree/
  );
  assert.equal('apiKey' in read('firebase-applet-config.json'), false);
});
test('missing/placeholder API keys and mixed-project overrides block app startup without disclosing values', () => {
  for (const apiKey of [
    undefined,
    '',
    ' ',
    'YOUR_API_KEY',
    'REPLACE_WITH_KEY',
    '...',
  ]) {
    const result = resolveFirebaseConnection({ VITE_FIREBASE_API_KEY: apiKey });
    assert.equal(result.ready, false);
    assert.match(result.issues.join(' '), /VITE_FIREBASE_API_KEY/);
  }
  for (const key of [
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_APP_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_DATABASE_ID',
  ] as const) {
    const bad = resolveFirebaseConnection({
      ...env,
      [key]: 'old-project-marker',
    });
    assert.equal(bad.ready, false);
    assert.ok(bad.issues.join(' ').includes(key));
    assert.doesNotMatch(
      bad.issues.join(' '),
      /old-project-marker|unit-test-marker/
    );
    // Resolved identity never silently switches away from the checked target.
    assert.equal(bad.options.projectId, 'calathltx');
  }
  assert.equal(
    resolveFirebaseConnection({
      ...env,
      VITE_FIREBASE_PROJECT_ID: ' calathltx ',
      VITE_FIREBASE_DATABASE_ID: '(default)',
    }).ready,
    true
  );
});
test('setup screen explains the missing value, no old project and no deployment-success claim', () => {
  const result = resolveFirebaseConnection();
  const html = renderToStaticMarkup(
    createElement(FirebaseSetupRequired, { issues: result.issues })
  );
  assert.match(html, /Firebase connection setup required/);
  assert.match(html, /VITE_FIREBASE_API_KEY/);
  assert.match(html, /No Firebase SDK or shared-service request/);
  assert.doesNotMatch(
    html,
    /unit-test-marker|gen-lang-client|ai-studio-calcomp/
  );
  const entry = readFileSync(
    new URL('../src/main.tsx', import.meta.url),
    'utf8'
  );
  assert.match(entry, /firebaseConnection.ready/);
  assert.match(entry, /lazy\(\(\) => import\('\.\/ApplicationRoot'\)\)/);
  assert.doesNotMatch(
    entry,
    /from '\.\/firebase'|from '\.\/App'|from '\.\/context\//
  );
});
test('owner deployment helper rejects target drift and cannot deploy without reviewed-rules acknowledgement', () => {
  const client = read('firebase-applet-config.json'),
    deployment = read('firebase.json'),
    functions = read('functions/database.json'),
    aliases = read('.firebaserc');
  assert.throws(() =>
    checkFirebaseTarget(
      { ...client, projectId: 'old-project' },
      deployment,
      functions,
      aliases
    )
  );
  assert.throws(() =>
    checkFirebaseTarget(
      client,
      {
        ...deployment,
        firestore: [{ database: 'wrong', rules: 'firestore.rules' }],
      },
      functions,
      aliases
    )
  );
  assert.throws(() =>
    checkFirebaseTarget(client, deployment, { databaseId: 'wrong' }, aliases)
  );
  assert.throws(() =>
    checkFirebaseTarget(client, deployment, functions, {
      projects: { default: 'wrong' },
    })
  );
  const result = spawnSync(
    process.execPath,
    ['scripts/firebase-target.mjs', '--deploy'],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' }
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /confirm-reviewed-rules/);
  assert.doesNotMatch(result.stdout, /Deploying ONLY/);
});
