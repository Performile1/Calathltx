import { readFileSync, accessSync, constants } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkFirebaseTarget } from './firebase-target.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
export function validateCommunityCI(env, deployment) {
  if (
    env.GITHUB_ACTIONS !== 'true' ||
    env.GITHUB_REPOSITORY !== 'Performile1/Calathltx' ||
    env.GITHUB_REPOSITORY_ID !== '1514077227' ||
    env.GITHUB_REPOSITORY_OWNER_ID !== '229891863'
  )
    throw new Error(
      'Community deployment requires this exact GitHub repository and owner.'
    );
  if (
    env.GITHUB_REF !== 'refs/heads/main' ||
    !['push', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME)
  )
    throw new Error(
      'Only a main push or manual main run may deploy; never a PR or tag.'
    );
  if (env.FIREBASE_COMMUNITY_DEPLOY_ENABLED !== 'true')
    throw new Error(
      'Deployment disabled. Complete protected-environment and Google WIF setup before enabling.'
    );
  if (!/^[a-f0-9]{40}$/.test(env.GITHUB_SHA || ''))
    throw new Error('Missing exact deployment commit.');
  if (
    !Array.isArray(deployment.functions) ||
    deployment.functions.length !== 1 ||
    deployment.functions[0].source !== 'functions' ||
    deployment.functions[0].codebase !== 'community'
  )
    throw new Error(
      'Only the functions source and community codebase are allowed.'
    );
  // codebase:function syntax avoids accidentally deploying all functions in a codebase.
  return [
    'deploy',
    '--project',
    'calathltx',
    '--only',
    'functions:community:community',
    '--non-interactive',
  ];
}
export function main(args = process.argv.slice(2)) {
  try {
    if (args.length !== 1 || !['--check', '--deploy'].includes(args[0]))
      throw new Error(
        'Use --check or --deploy; arbitrary project/function arguments are not supported.'
      );
    const deployment = read('firebase.json');
    console.log(
      checkFirebaseTarget(
        read('firebase-applet-config.json'),
        deployment,
        read('functions/database.json'),
        read('.firebaserc')
      )
    );
    const argv = validateCommunityCI(process.env, deployment);
    if (args[0] === '--check') {
      console.log(
        'Community deployment guards passed. No cloud authentication or writes performed.'
      );
      return 0;
    }
    if (!process.env.GOOGLE_APPLICATION_CREDENTIALS)
      throw new Error(
        'Missing short-lived Google ADC credentials from the approved WIF job.'
      );
    accessSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, constants.R_OK);
    console.log(
      'Publishing only calathltx/community in the community codebase. No Firestore/Storage rules or data imports.'
    );
    const result = spawnSync('firebase', argv, {
      cwd: root,
      stdio: 'inherit',
      shell: false,
    });
    if (result.error) throw new Error('Pinned Firebase CLI could not start.');
    return result.status ?? 1;
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : 'Community deploy failed.'
    );
    return 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main();
