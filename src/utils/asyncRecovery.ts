export function withDeadline<T>(
  work: Promise<T>,
  milliseconds: number,
  message: string
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          Object.assign(new Error(message), { code: 'deadline-exceeded' })
        ),
      milliseconds
    );
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
export function initializationError(error: unknown): {
  code: string;
  message: string;
} {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
      ? error.code.replace(/^firestore\//, '')
      : 'unknown';
  const known = [
    'permission-denied',
    'unavailable',
    'deadline-exceeded',
    'unauthenticated',
    'failed-precondition',
  ];
  const safeCode = known.includes(code) ? code : 'unknown';
  const details: Record<string, string> = {
    'permission-denied':
      'Firestore denied account initialization. Deploy/review the rules for project calathltx, database (default), and confirm your Google email is verified.',
    unavailable:
      'Firestore is unreachable. Check your network and that calathltx/(default) is available.',
    'deadline-exceeded':
      'Account initialization took too long. Check connectivity and deployed Firestore rules, then retry. A timeout does not prove that an earlier write failed.',
    unauthenticated:
      'The Firebase session is not authenticated. Sign in with Google again.',
    'failed-precondition':
      'Firestore could not initialize the account. Check that the calathltx (default) database is enabled and available.',
    unknown:
      'Firebase account initialization failed. Check the calathltx (default) database/rules and retry; Google sign-in alone does not initialize the account.',
  };
  return { code: safeCode, message: details[safeCode] };
}
