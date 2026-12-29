import { test } from 'node:test';
import assert from 'node:assert/strict';
import { privateAccountError } from '../src/utils/privateAccountError';
test('private account startup diagnostics separate account rules, old backend, runtime IAM and Storage without leaking raw data', () => {
  for (const [stage, code, expected] of [
    ['account', 'permission-denied', /Firestore-regler/],
    ['backend', 'functions/invalid-argument', /readMemberData/],
    ['backend', 'functions/not-found', /latest community/],
    ['backend', 'functions/internal', /runtime/],
    ['backend', 'functions/unauthenticated', /Sign out/],
    ['photos', 'storage/unauthorized', /CORS/],
    ['photos', 'storage/object-not-found', /image objects/],
  ] as const) {
    const result = privateAccountError(
      {
        code,
        message: 'SECRET token private/person.jpg owner@example.invalid',
      },
      stage
    );
    assert.match(result.message, expected);
    assert.doesNotMatch(result.message, /SECRET|private\/person|owner@example/);
  }
  const unknown = privateAccountError(
    { code: 'untrusted user text' },
    'backend'
  );
  assert.equal(unknown.code, 'unknown');
  assert.doesNotMatch(unknown.message, /untrusted user text/);
});
