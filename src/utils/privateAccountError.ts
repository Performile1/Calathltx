export type PrivateAccountStage = 'account' | 'backend' | 'photos';
/** Never surface raw SDK/backend messages, emails, tokens or photo paths. */
export function privateAccountError(
  error: unknown,
  stage: PrivateAccountStage
) {
  const raw =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
      ? error.code
      : '';
  const plain = raw.replace(/^(functions|firestore|storage|auth)\//, '');
  const code = [
    'permission-denied',
    'unauthenticated',
    'failed-precondition',
    'unavailable',
    'deadline-exceeded',
    'not-found',
    'invalid-argument',
    'internal',
    'unknown',
    'unauthorized',
    'object-not-found',
    'retry-limit-exceeded',
  ].includes(plain)
    ? plain
    : 'unknown';
  const step =
    stage === 'account'
      ? 'Kontodokument / Account document'
      : stage === 'backend'
        ? 'Privat serverfunktion / Private backend'
        : 'Privata bilder / Private photos';
  let advice = '';
  if (code === 'unauthenticated')
    advice =
      'Logga ut och logga in igen med ditt verifierade konto. / Sign out and sign in with your verified account again.';
  else if (stage === 'account')
    advice =
      'Kontrollera Firestore-reglerna för calathltx/(default). / Check account Firestore rules for calathltx/(default).';
  else if (stage === 'backend') {
    if (['not-found', 'invalid-argument', 'failed-precondition'].includes(code))
      advice =
        'Publicera senaste community-funktionen: äldre versioner kan sakna readMemberData. / Deploy the latest community function; older versions may not support readMemberData.';
    else if (['permission-denied', 'internal', 'unknown'].includes(code))
      advice =
        'Kontrollera community-loggar och runtime-kontots Auth-/Firestore-behörigheter. Detta löses inte säkert genom att öppna Firestore-reglerna. / Check community logs and runtime Auth/Firestore IAM; do not open client rules as a workaround.';
    else
      advice =
        'Kontrollera nätverk och att community är publicerad i us-central1 för calathltx. / Check connection and community deployment in us-central1 for calathltx.';
  } else
    advice =
      'Kontrollera privata bildfiler, Storage-regler och bucketens CORS. / Check private image objects, Storage rules and bucket CORS.';
  return {
    stage,
    code,
    message: `${step} (${code}). ${advice} Ingen lokal demodata laddades. / No local demo data was loaded.`,
  };
}
