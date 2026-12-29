import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { CampaignNoticeList } from '../src/components/MemberNotifications';
import { Conversation } from '../src/components/FriendMessages';
const campaign = {
  id: 'test',
  title: 'Published message',
  body: '<script>alert(1)</script>',
  enabled: true,
  trigger: 'announcement',
  audienceUid: 'all',
  startsAt: '2026-01-01',
  endsAt: '2027-01-01',
  inactiveDays: 3,
  path: '/?page=dashboard',
  terms: '',
};
test('campaign notification box is absent without messages including initial loading, but a real load error stays visible', () => {
  for (const loading of [true, false])
    assert.equal(
      renderToStaticMarkup(
        createElement(CampaignNoticeList, {
          items: [],
          loading,
          onDismiss: () => {},
        })
      ),
      ''
    );
  const denied = renderToStaticMarkup(
    createElement(CampaignNoticeList, {
      items: [],
      error: 'Inbox unavailable',
      onDismiss: () => {},
    })
  );
  assert.match(denied, /role="alert"/);
  assert.match(denied, /Inbox unavailable/);
  assert.doesNotMatch(denied, /No messages right now|server uses/);
  const html = renderToStaticMarkup(
    createElement(CampaignNoticeList, {
      items: [campaign],
      onDismiss: () => {},
    })
  );
  assert.match(html, /Published message/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(
    html,
    /<script>|No messages right now|Notiser i appen väljs/
  );
});
test('dismissing last campaign removes whole box instead of leaving a technical empty panel', async () => {
  const window = new Window({ url: 'https://example.invalid' });
  for (const k of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'Event',
    'MouseEvent',
  ])
    Object.defineProperty(globalThis, k, {
      configurable: true,
      value: k === 'window' ? window : (window as any)[k],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const { useState } = await import('react');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  function Harness() {
    const [items, setItems] = useState([campaign]);
    return createElement(CampaignNoticeList, {
      items,
      onDismiss: () => setItems([]),
    });
  }
  try {
    await act(async () => root.render(createElement(Harness)));
    assert.match(host.textContent!, /Published message/);
    await act(async () => host.querySelector('button')!.click());
    assert.equal(host.innerHTML, '');
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
test('friend composer enforces 2000-character limit and accepted-friendship UI gate, discloses owner access and no end-to-end encryption', () => {
  const closed = renderToStaticMarkup(
    createElement(Conversation, {
      uid: 'alice',
      friendUid: 'bob',
      allowed: false,
    })
  );
  assert.match(closed, /accepted friendship/);
  assert.match(closed, /disabled=""/);
  assert.match(closed, /maxLength="2000"/i);
  assert.match(closed, /Not end-to-end encrypted/);
  assert.match(closed, /verified site owner/);
  const active = renderToStaticMarkup(
    createElement(Conversation, {
      uid: 'alice',
      friendUid: 'bob',
      allowed: true,
    })
  );
  assert.match(active, /Your message/);
  assert.doesNotMatch(active, /Sending requires accepted/);
});
