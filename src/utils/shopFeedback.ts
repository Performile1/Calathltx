export function shopAccessFeedback(
  error: unknown,
  swedish = false,
  admin = false
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code).replace(/^firestore\//, '')
      : 'unknown';
  const label = [
    'permission-denied',
    'unauthenticated',
    'unavailable',
    'deadline-exceeded',
    'failed-precondition',
  ].includes(code)
    ? code
    : 'unknown';
  if (!admin)
    return swedish
      ? `Butiken kunde inte laddas (${label}). Försök igen senare eller kontakta butiksägaren.`
      : `The shop could not load (${label}). Try again later or contact the store owner.`;
  if (label === 'permission-denied')
    return swedish
      ? 'Firestore nekade åtkomst till shopProducts (permission-denied). Kontrollera att den senaste kompletta firestore.rules är publicerad i calathltx → (default) och innehåller match /shopProducts/{productId}. Skrivning kräver verifierat Google-ägarkonto. En Vercel-publicering publicerar inte Firebase-regler.'
      : 'Firestore denied shopProducts access (permission-denied). Publish/review the latest complete firestore.rules in calathltx → (default), including match /shopProducts/{productId}. Writes require the verified Google owner. Vercel deployment does not publish Firebase rules.';
  if (label === 'unauthenticated')
    return swedish
      ? 'Google-sessionen behöver förnyas (unauthenticated). Logga in som verifierad ägare och försök igen.'
      : 'Renew your Google session (unauthenticated). Sign in as the verified owner and retry.';
  if (label === 'unknown')
    return swedish
      ? 'Åtgärden kunde inte slutföras (unknown). Kontrollera Google-ägarinloggning och shopProducts-regler, uppdatera produktlistan före nytt försök.'
      : 'The operation could not complete (unknown). Check verified Google owner access and shopProducts rules; refresh products before retrying.';
  return swedish
    ? `Butiken kunde inte nås (${label}). Kontrollera anslutningen och calathltx/(default). Uppdatera listan före nytt försök; en skrivning kan ha slutförts.`
    : `Shop service unavailable (${label}). Check connectivity and calathltx/(default). Refresh before retrying; a write may have completed.`;
}
