export const FIRESTORE_SCHEMA_SNIPPET = `users/{uid}
  { email, plan: 'basic' | 'pro', creemCustomerId?, creemSubscriptionId?, theme: 'day' | 'night', locale: 'en' | 'fr' | 'de' | 'sv', updatedAt }

users/{uid}/profile/main
  { weightKg, heightCm, age, level, injuries: string[], injuryNotes }

users/{uid}/workouts/{workoutId}
  { date, mode: 'circle' | 'emom', durationMin, exercises: [{ id, name, repsOrSec, rpe }], completed }

users/{uid}/progressPhotos/{photoId}
  { date, storagePath, downloadUrl, caption, category: 'front' | 'side' | 'back' | 'form', weightKg }`;

export const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(uid) {
      return isSignedIn() && request.auth.uid == uid;
    }

    function isPro(uid) {
      return get(/databases/$(database)/documents/users/$(uid)).data.plan == 'pro';
    }

    match /users/{uid} {
      allow get: if isOwner(uid);
      // Client cannot self-assign plan: 'pro' or modify Creem fields.
      allow create: if isOwner(uid)
        && request.resource.data.keys().hasOnly(['email', 'plan', 'theme', 'locale', 'updatedAt'])
        && request.resource.data.plan == 'basic';
      allow update: if isOwner(uid)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['theme', 'locale', 'updatedAt']);

      match /profile/main {
        allow read, write: if isOwner(uid);
      }

      match /workouts/{workoutId} {
        allow read, write: if isOwner(uid);
      }

      match /progressPhotos/{photoId} {
        allow read: if isOwner(uid);
        allow create, update, delete: if isOwner(uid) && isPro(uid);
      }
    }
  }
}`;

export const STORAGE_RULES_SNIPPET = `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    function isOwner(uid) {
      return request.auth != null && request.auth.uid == uid;
    }

    // Set custom claim "plan: 'pro'" from your Creem Webhook Cloud Function
    // or verify via Firestore cross-service rule.
    function isPro(uid) {
      return request.auth.token.plan == 'pro'
        || firestore.get(/databases/(default)/documents/users/$(uid)).data.plan == 'pro';
    }

    match /users/{uid}/progressPhotos/{photoId} {
      allow read: if isOwner(uid);
      allow write: if isOwner(uid)
        && isPro(uid)
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
      allow delete: if isOwner(uid);
    }
  }
}`;
