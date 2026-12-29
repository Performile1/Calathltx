import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrivateSaveNotice } from '../src/components/PrivateSaveNotice';
const callbacks = { onRetry: () => {}, onExport: () => {} };
test('idle private account does not show a banner or duplicate privacy link; save feedback and recovery remain', () => {
  assert.equal(
    renderToStaticMarkup(
      createElement(PrivateSaveNotice, { ...callbacks, status: '', error: '' })
    ),
    ''
  );
  const saving = renderToStaticMarkup(
    createElement(PrivateSaveNotice, {
      ...callbacks,
      status: 'Saving private data',
      error: '',
    })
  );
  assert.match(saving, /role="status"/);
  assert.match(saving, /Saving private data/);
  assert.doesNotMatch(saving, /href=|Private member account|Retry save/);
  const error = renderToStaticMarkup(
    createElement(PrivateSaveNotice, {
      ...callbacks,
      status: 'Unsaved changes',
      error: 'Save failed',
    })
  );
  assert.match(error, /role="alert"/);
  assert.match(error, /Retry save/);
  assert.match(error, /Export unsaved changes/);
  assert.doesNotMatch(error, /page=privacy/);
});
