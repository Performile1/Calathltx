import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readFileSync,
  mkdtempSync,
  writeFileSync,
  existsSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateCommunityCI } from '../scripts/community-ci.mjs';
const env = {
  GITHUB_ACTIONS: 'true',
  GITHUB_REPOSITORY: 'Performile1/Calathltx',
  GITHUB_REPOSITORY_ID: '1514077227',
  GITHUB_REPOSITORY_OWNER_ID: '229891863',
  GITHUB_REF: 'refs/heads/main',
  GITHUB_EVENT_NAME: 'push',
  GITHUB_SHA: 'a'.repeat(40),
  FIREBASE_COMMUNITY_DEPLOY_ENABLED: 'true',
};
const config = { functions: [{ source: 'functions', codebase: 'community' }] };
test('community CI defaults fail closed and accepts only reviewed main GitHub events from the exact repository', () => {
  assert.deepEqual(validateCommunityCI(env, config), [
    'deploy',
    '--project',
    'calathltx',
    '--only',
    'functions:community:community',
    '--non-interactive',
  ]);
  assert.doesNotThrow(() =>
    validateCommunityCI(
      { ...env, GITHUB_EVENT_NAME: 'workflow_dispatch' },
      config
    )
  );
  for (const patch of [
    { GITHUB_ACTIONS: 'false' },
    { GITHUB_REPOSITORY: 'attacker/Calathltx' },
    { GITHUB_REPOSITORY_ID: '1' },
    { GITHUB_REPOSITORY_OWNER_ID: '1' },
    { GITHUB_REF: 'refs/pull/1/merge' },
    { GITHUB_REF: 'refs/tags/main' },
    { GITHUB_EVENT_NAME: 'pull_request' },
    { GITHUB_EVENT_NAME: 'pull_request_target' },
    { GITHUB_EVENT_NAME: 'workflow_run' },
    { GITHUB_SHA: 'main' },
    { FIREBASE_COMMUNITY_DEPLOY_ENABLED: '' },
    { FIREBASE_COMMUNITY_DEPLOY_ENABLED: 'false' },
  ])
    assert.throws(() => validateCommunityCI({ ...env, ...patch }, config));
  for (const functions of [
    [],
    [{ source: 'other', codebase: 'community' }],
    [{ source: 'functions', codebase: 'other' }],
    [...config.functions, ...config.functions],
  ])
    assert.throws(() => validateCommunityCI(env, { functions }));
});
test('workflow grants Google token access only to gated main deployment and never PR tests', () => {
  const workflow = readFileSync(
    new URL('../docs/github-actions/firebase-community.yml', import.meta.url),
    'utf8'
  );
  const [testJob, deployJob] = workflow.split('\n  deploy:');
  assert.ok(deployJob);
  assert.doesNotMatch(
    testJob,
    /id-token:|google-github-actions\/auth|pull_request_target|FIREBASE_TOKEN/
  );
  for (const guard of [
    "github.ref == 'refs/heads/main'",
    "github.event_name == 'push'",
    "github.event_name == 'workflow_dispatch'",
    "vars.FIREBASE_COMMUNITY_DEPLOY_ENABLED == 'true'",
    'needs: test',
    'name: firebase-production',
    'cancel-in-progress: false',
    'id-token: write',
    'persist-credentials: false',
  ])
    assert.ok(deployJob.includes(guard));
  assert.match(deployJob, /firebase-tools@16\.0\.1/);
  assert.ok(
    deployJob.indexOf('npm ci') <
      deployJob.indexOf('uses: google-github-actions/auth@')
  );
  assert.ok(
    deployJob.indexOf('node scripts/community-ci.mjs --check') <
      deployJob.indexOf('uses: google-github-actions/auth@')
  );
  for (const match of workflow.matchAll(/uses: ([^\s]+)/g))
    assert.match(match[1], /@[a-f0-9]{40}$/);
  assert.doesNotMatch(
    deployJob,
    /--force|credentials_json|upload-artifact|login:ci/
  );
  assert.match(
    readFileSync(new URL('../.gitignore', import.meta.url), 'utf8'),
    /gha-creds-\*\.json/
  );
});

test('real CI entrypoint refuses PRs, disabled runs and missing ADC before a Firebase executable is invoked', () => {
  const dir = mkdtempSync(join(tmpdir(), 'community-ci-deny-')),
    marker = join(dir, 'called');
  try {
    writeFileSync(join(dir, 'firebase'), `#!/bin/sh\ntouch "${marker}"\n`, {
      mode: 0o700,
    });
    const script = fileURLToPath(
      new URL('../scripts/community-ci.mjs', import.meta.url)
    );
    for (const patch of [
      { GITHUB_EVENT_NAME: 'pull_request' },
      { FIREBASE_COMMUNITY_DEPLOY_ENABLED: '' },
      { GOOGLE_APPLICATION_CREDENTIALS: '' },
    ]) {
      const result = spawnSync(process.execPath, [script, '--deploy'], {
        env: {
          ...process.env,
          ...env,
          GOOGLE_APPLICATION_CREDENTIALS: '',
          PATH: dir,
          ...patch,
        },
        encoding: 'utf8',
      });
      assert.equal(result.status, 1);
      assert.equal(existsSync(marker), false);
    }
    const invalid = spawnSync(
      process.execPath,
      [script, '--project', 'other'],
      { encoding: 'utf8' }
    );
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /arbitrary project/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
