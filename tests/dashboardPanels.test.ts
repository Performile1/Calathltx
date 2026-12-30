import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { Users } from 'lucide-react';
import {
  DashboardPanel,
  revealDashboardTarget,
} from '../src/components/DashboardPanel';
import { FriendInvitations } from '../src/components/FriendInvitations';
import { FriendConnectCard } from '../src/components/FriendMessages';
test('friend cards use shared surfaces, semantic icons, labels and safe preview actions', () => {
  const invite = renderToStaticMarkup(
    createElement(FriendInvitations, { preview: true })
  );
  assert.match(invite, /experience-card/);
  assert.match(invite, /Invite a friend/);
  assert.match(invite, /Friend email/);
  assert.match(invite, /Personal message/);
  assert.match(invite, /no invitations are sent/);
  assert.match(invite, /disabled/);
  assert.doesNotMatch(invite, /Bjud in en vän \/ Invite a friend/);
  const connect = renderToStaticMarkup(
    createElement(FriendConnectCard, {
      uid: 'example-member',
      target: '',
      onTarget: () => {},
      busy: false,
      onRequest: () => {},
      onRefresh: () => {},
      preview: true,
    })
  );
  assert.match(connect, /Friends &amp; messages/);
  assert.match(connect, /Copy member ID/);
  assert.match(connect, /no contact or request is created/);
  assert.doesNotMatch(connect, /2 sessions|6d/);
});
test('closed dashboard panels keep drafts mounted, menu reveal opens nested details, errors become visible', async () => {
  const window = new Window({ url: 'https://example.test/?page=dashboard' });
  for (const k of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
    'MutationObserver',
  ])
    Object.defineProperty(globalThis, k, {
      configurable: true,
      value: k === 'window' ? window : (window as any)[k],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let unmounts = 0;
  const { useEffect } = await import('react');
  function Editor() {
    const [text, setText] = useState('');
    useEffect(
      () => () => {
        unmounts++;
      },
      []
    );
    return createElement(
      'label',
      null,
      'Draft',
      createElement('input', {
        id: 'nested-target',
        value: text,
        onChange: (e) => setText(e.target.value),
      })
    );
  }
  const render = (error = false) =>
    act(async () =>
      root.render(
        createElement(DashboardPanel, {
          title: 'Friends',
          description: 'Connect',
          icon: Users,
          children: createElement(
            'div',
            null,
            createElement(
              'details',
              null,
              createElement('summary', null, 'Nested'),
              createElement(Editor)
            ),
            error ? createElement('p', { role: 'alert' }, 'Save failed') : null
          ),
        })
      )
    );
  try {
    await render();
    const details = host.querySelector('details')!;
    assert.equal(details.open, false);
    const input = host.querySelector('input')!;
    await act(async () => {
      revealDashboardTarget('nested-target', true);
    });
    assert.equal(details.open, true);
    assert.equal(host.querySelector('details details')!.hasAttribute('open'), true);
    assert.equal(window.document.activeElement, input);
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )!.set!.call(input, 'Keep this draft');
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    details.open = false;
    await render();
    assert.equal(host.querySelector('input')!.value, 'Keep this draft');
    assert.equal(unmounts, 0);
    await render(true);
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(details.open, true);
    assert.match(details.textContent!, /Save failed/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
