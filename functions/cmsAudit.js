const tracked = new Set([
  'posts',
  'exerciseMedia',
  'shopProducts',
  'cmsImages',
  'settings',
]);
export function cmsAuditEvent(event) {
  const { collectionId, documentId } = event.params || {};
  if (!tracked.has(collectionId) || !event.data) return null;
  const before = event.data.before.exists,
    after = event.data.after.exists;
  return {
    actor: event.authId || 'system-or-unknown',
    authType: event.authType || 'unknown',
    action: after ? (before ? 'cms-updated' : 'cms-created') : 'cms-deleted',
    target: `${collectionId}/${documentId}`,
    at: Date.parse(event.time) || Date.now(),
    eventId: event.id,
  };
}
