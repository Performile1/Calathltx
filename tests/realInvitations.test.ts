import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FriendsCompetitionSection } from '../src/components/FriendsCompetitionSection';
import { InvitationCard } from '../src/components/FriendInvitations';
import { AdminInvitationTemplate } from '../src/components/AdminInvitationTemplate';
import { DEFAULT_INVITATION_TEMPLATE } from '../src/utils/invitationTemplate';
test('real member views never render Jesper or any local/simulated competitor stats or add-friend form', () => {
  const props = {
    user: {
      uid: 'alice',
      authSource: 'firebase',
      email: 'alice@example.invalid',
      displayName: 'Alice',
      role: 'member',
      plan: 'basic',
      status: 'active',
      theme: 'day',
      locale: 'en',
    } as any,
    userWeeklyWorkouts: 0,
    userStreakDays: 14,
    friends: [
      {
        id: 'jesper',
        name: 'Jesper Herrloff',
        email: 'jesper@example.invalid',
        weeklyWorkouts: 2,
        streakDays: 6,
        totalMinutes: 30,
      },
    ],
    onAddFriend: () => {},
    onRemoveFriend: () => {},
    onNudgeFriend: () => {},
    onOpenAuth: () => {},
  };
  const real = renderToStaticMarkup(
    createElement(FriendsCompetitionSection, props)
  );
  assert.doesNotMatch(
    real,
    /Jesper|2 sessions|6d|14d|Local demo leaderboard|Add a friend|Rank #/
  );
  assert.match(real, /Invite a friend/);
  assert.match(real, /Personal message/);
  const demo = renderToStaticMarkup(
    createElement(FriendsCompetitionSection, { ...props, demo: true })
  );
  assert.match(demo, /Jesper/);
  assert.match(demo, /Local demo leaderboard/);
  assert.doesNotMatch(demo, /Invite a friend/);
});
test('invitation preview escapes personal text and CMS exposes design fields, image upload and email queue prerequisites', () => {
  const html = renderToStaticMarkup(
    createElement(InvitationCard, {
      template: DEFAULT_INVITATION_TEMPLATE,
      inviter: 'Alice',
      greeting: '<script>bad</script>',
    })
  );
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /Train with me/);
  const cms = renderToStaticMarkup(
    createElement(AdminInvitationTemplate, { onDirtyChange: () => {} })
  );
  assert.match(cms, /type="color"/);
  assert.match(cms, /type="file"/);
  assert.match(cms, /SMTP/);
  assert.match(cms, /queue/);
});

test('client invitation default preview matches server defaults without importing server-only code into browser', async () => {
  const server = await import('../functions/friendInvitations.js');
  assert.deepEqual(
    DEFAULT_INVITATION_TEMPLATE,
    server.DEFAULT_INVITATION_TEMPLATE
  );
  assert.equal(DEFAULT_INVITATION_TEMPLATE.emailEnabled, false);
});

test('mounted CMS template loads without invalid nested hooks and reports saved draft vs edited state', async () => {
  const { Window } = await import('happy-dom'),
    { act } = await import('react');
  const window = new Window({ url: 'https://example.invalid' });
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Event'])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: key === 'window' ? window : (window as any)[key],
    });
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  let saved: any = null;
  let dirty = false;
  try {
    await act(async () =>
      root.render(
        createElement(AdminInvitationTemplate, {
          onDirtyChange: (value) => {
            dirty = value;
          },
          loadTemplate: async () => ({ template: DEFAULT_INVITATION_TEMPLATE }),
          saveTemplate: async (template) => {
            saved = template;
          },
        })
      )
    );
    assert.equal(dirty, false);
    assert.match(host.textContent!, /Invitation design/);
    await act(async () => {
      const input = host.querySelector('textarea')!;
      Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value'
      )!.set!.call(input, 'New invitation title');
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    assert.equal(dirty, true);
    await act(async () => {
      host
        .querySelector('form')!
        .dispatchEvent(
          new window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    assert.equal(saved.title, 'New invitation title');
    assert.equal(dirty, false);
    assert.match(host.textContent!, /Template saved/);
  } finally {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
