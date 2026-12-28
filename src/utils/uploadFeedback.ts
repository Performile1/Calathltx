export function imageUploadFeedback(error: unknown): {
  message: string;
  blocked: boolean;
} {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';
  if (code === 'storage/unauthorized')
    return {
      blocked: true,
      message:
        'Image storage denied this upload. Firestore exercise saving and Storage uploads use different rules. The Firebase owner must publish storage.rules to calathltx.firebasestorage.app and confirm your verified Google account is the configured owner or has an admin claim. Remaining uploads are paused; fix access before retrying. No image from this attempt was added to the gallery.',
    };
  if (
    code === 'storage/unauthenticated' ||
    code === 'cms/upload-admin-required'
  )
    return {
      blocked: true,
      message:
        'Sign in with the verified Google owner account or a Storage admin claim. A Firestore registry admin or local owner preview alone cannot upload. After access is fixed, retry the queued images.',
    };
  return {
    blocked: false,
    message:
      error instanceof Error
        ? error.message
        : 'Upload failed. Refresh the gallery before retrying; an uploaded file or pending registration may still exist.',
  };
}
