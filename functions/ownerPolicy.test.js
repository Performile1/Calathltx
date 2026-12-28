import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOwnerToken, CMS_OWNER_EMAIL } from './ownerPolicy.js';
test('only verified exact-email Google owner claims authorize privileged actions', () => {
  const owner = {
    email: CMS_OWNER_EMAIL,
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
  };
  assert.equal(isOwnerToken(owner), true);
  for (const token of [
    undefined,
    {},
    { ...owner, email_verified: false },
    { ...owner, email: 'other@example.invalid', admin: true },
    { ...owner, email: 'wigrund81@gmail.com.evil.invalid' },
    { ...owner, email: 'WIGRUND81@gmail.com' },
    { ...owner, firebase: undefined },
    { ...owner, firebase: { sign_in_provider: 'password' } },
    { ...owner, firebase: { sign_in_provider: 'custom' } },
    { admin: true, email_verified: true },
  ])
    assert.equal(isOwnerToken(token), false);
});
