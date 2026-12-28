// Firebase verifies these token claims before the callable handler runs.
// Generic admin claims/Firestore registry entries are deliberately insufficient.
export const CMS_OWNER_EMAIL = 'wigrund81@gmail.com';
export function isOwnerToken(token) {
  return (
    token?.email_verified === true &&
    token?.email === CMS_OWNER_EMAIL &&
    token?.firebase?.sign_in_provider === 'google.com'
  );
}
