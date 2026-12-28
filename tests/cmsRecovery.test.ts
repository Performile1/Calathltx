import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  withDeadline,
  initializationError,
} from '../src/utils/asyncRecovery.ts';
import { AccountInitializationNotice } from '../src/components/AccountInitializationNotice.tsx';
import { PartnerOfferImage } from '../src/components/PartnerOfferImage.tsx';
import { PartnerOfferImageEditor } from '../src/components/PartnerOfferImageEditor.tsx';

test('deadlines settle both success/failure and time out pending operations without hiding the error code', async () => {
  assert.equal(await withDeadline(Promise.resolve('ok'), 50, 'Timeout'), 'ok');
  const denied = Object.assign(new Error('private detail'), {
    code: 'permission-denied',
  });
  await assert.rejects(
    withDeadline(Promise.reject(denied), 50, 'Timeout'),
    (e) => e === denied
  );
  await assert.rejects(
    withDeadline(new Promise(() => {}), 5, 'Request timed out'),
    (e: unknown) => (e as { code: string }).code === 'deadline-exceeded'
  );
});
test('account initialization notices classify known errors without reflecting private/raw messages', () => {
  for (const code of [
    'permission-denied',
    'unavailable',
    'deadline-exceeded',
    'unauthenticated',
    'failed-precondition',
  ]) {
    const issue = initializationError({
      code,
      message: 'private-profile-and-token-marker',
    });
    assert.equal(issue.code, code);
    assert.doesNotMatch(issue.message, /private-profile-and-token-marker/);
    const html = renderToStaticMarkup(
      createElement(AccountInitializationNotice, {
        issue,
        busy: false,
        onRetry: () => {},
        onSignIn: () => {},
      })
    );
    assert.match(html, /Retry account initialization/);
    assert.ok(html.includes(code));
    assert.doesNotMatch(html, /private-profile-and-token-marker/);
  }
  assert.equal(
    initializationError({ code: 'unexpected-private-marker' }).code,
    'unknown'
  );
  assert.equal(
    initializationError({ code: 'firestore/permission-denied' }).code,
    'permission-denied'
  );
  assert.equal(
    renderToStaticMarkup(
      createElement(AccountInitializationNotice, {
        issue: null,
        busy: false,
        onRetry: () => {},
        onSignIn: () => {},
      })
    ),
    ''
  );
});
test('partner image controls expose upload, URL, alt, removal and draft-only preview safely', () => {
  const offer = {
    id: 'test',
    partner: 'Partner',
    title: 'Reward',
    cost: 100,
    terms: 'Terms',
    expiresAt: '2027-01-31',
    enabled: false,
    imageUrl: 'https://example.com/offer.png',
    imageAlt: 'Product image',
  };
  const html = renderToStaticMarkup(
    createElement(PartnerOfferImageEditor, {
      offer,
      onChange: () => {},
      onBusy: () => {},
    })
  );
  assert.match(html, /Upload partner offer image/);
  assert.match(html, /type="file"/);
  assert.match(html, /Image alt text/);
  assert.match(html, /Save shared settings to publish/);
  assert.match(html, /alt="Product image"/);
  assert.equal(
    renderToStaticMarkup(
      createElement(PartnerOfferImage, {
        url: 'javascript:alert(1)',
        alt: 'Unsafe',
      })
    ),
    ''
  );
  assert.equal(
    renderToStaticMarkup(createElement(PartnerOfferImage, { alt: 'No image' })),
    ''
  );
});
