import {
  openPrivateSession,
  closePrivateSession,
} from '../src/services/privateSession';
import { PRIVATE_DEFAULT } from '../functions/memberData.js';
import { stateValues } from '../src/services/memberPrivate';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemberDashboard } from '../src/components/MemberDashboard.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
registerHooks({
  load(url, context, next) {
    if (/\.(jpg|jpeg|png|webp)$/.test(url))
      return {
        format: 'module',
        source: `export default ${JSON.stringify(url)};`,
        shortCircuit: true,
      };
    return next(url, context);
  },
});
const { default: ApplicationRoot } = await import('../src/ApplicationRoot.tsx');
async function renderPage(
  url: string,
  member: boolean,
  realSession = false,
  setupComplete = true
) {
  const window = new Window({ url });
  for (const key of [
    'window',
    'document',
    'navigator',
    'localStorage',
    'HTMLElement',
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'window'
          ? window
          : (window as unknown as Record<string, unknown>)[key],
    });
  if (member)
    window.localStorage.setItem(
      'calcomp_user_v2',
      JSON.stringify({
        uid: 'local-member',
        email: 'member@example.invalid',
        displayName: 'Private Member',
        role: 'member',
        plan: 'pro',
        status: 'active',
        theme: 'day',
        locale: 'en',
      })
    );
  if (realSession)
    openPrivateSession(
      'real-member',
      {
        ...stateValues({
          ...structuredClone(PRIVATE_DEFAULT),
          profile: {
            ...PRIVATE_DEFAULT.profile,
            ...(setupComplete
              ? { onboardingCompletedAt: '2026-12-29T12:00:00Z' }
              : {}),
          },
        } as any),
        calcomp_user_v2: {
          uid: 'real-member',
          email: 'member@example.invalid',
          displayName: 'Private Member',
          authSource: 'firebase',
          role: 'member',
          plan: 'pro',
          theme: 'day',
          locale: 'en',
        },
      },
      () => {}
    );
  try {
    return renderToStaticMarkup(createElement(ApplicationRoot));
  } finally {
    closePrivateSession();
    await window.happyDOM.close();
  }
}
test('homepage remains a public presentation even for signed-in members: no timer, profile editor or personal tools', async () => {
  for (const signedIn of [true, false]) {
    const html = await renderPage('https://example.com/', signedIn);
    assert.match(html, /A look inside the app/);
    assert.match(html, /SAMPLE DATA/);
    assert.match(html, /Guides &amp; articles/);
    assert.match(html, /Dashboard/);
    for (const privateText of [
      'Your daily focus',
      'Today ·',
      'Built-in 15-minute timer',
      'Mark workout completed',
      'Create a real friend challenge',
      'Send test alert',
      'Log bodyweight &amp; measurements',
      'Add a friend',
      'value="76"',
    ])
      assert.ok(!html.includes(privateText), privateText);
    assert.doesNotMatch(
      html,
      /id="workout-calendar"|id="schema"|id="timer"|name="friend@example.com"|Next month discount|paid month \(demo\)|Account · Basic/
    );
  }
});
test('Dashboard requires sign-in; member dashboard contains live plan, timer, calendar and community instead of marketing hero', async () => {
  const guest = await renderPage('https://example.com/?page=dashboard', false);
  assert.match(guest, /Sign in to use your workout tools/);
  assert.doesNotMatch(
    guest,
    /id="timer"|id="schema"|id="workout-calendar"|Create a real friend challenge/
  );
  const localOnly = await renderPage(
    'https://example.com/?page=dashboard',
    true
  );
  assert.match(localOnly, /Sign in to use your workout tools/);
  const member = await renderPage(
    'https://example.com/?page=dashboard',
    true,
    true
  );
  for (const text of [
    'Dashboard sections',
    'Built-in 15-minute timer',
    'Workout calendar',
    'Streaks, XP',
    'Progression log',
    'Create a real friend challenge',
    'Daily workout reminders',
    'Log bodyweight',
  ])
    assert.ok(member.includes(text), text);
  assert.doesNotMatch(
    member,
    /Real bodyweight strength in 15 minutes a day|A look inside the app|calathltx.com Admin CMS/
  );
});
test('Dashboard boundary never evaluates gated children for guests and preserves section anchors for members', () => {
  const Child = () => {
    throw new Error('Guest must not render this');
  };
  assert.doesNotThrow(() =>
    renderToStaticMarkup(
      createElement(MemberDashboard, {
        signedIn: false,
        onSignIn: () => {},
        children: createElement(Child),
      })
    )
  );
  const html = renderToStaticMarkup(
    createElement(MemberDashboard, {
      signedIn: true,
      onSignIn: () => {},
      children: createElement('p', null, 'Member tools'),
    })
  );
  assert.match(html, /view=training/);
  assert.match(html, /view=progress/);
  assert.match(html, /view=community/);
});

test('privacy is linked in actual website and installed-app footer without requiring login', async () => {
  for (const url of [
    'https://example.com/',
    'https://example.com/?page=shop',
    'https://example.com/?page=dashboard',
    'https://example.com/?mode=app',
  ]) {
    const html = await renderPage(url, false);
    assert.match(
      html,
      /<footer[^>]*>[\s\S]*href="\/\?page=privacy"[\s\S]*<\/footer>/
    );
    assert.doesNotMatch(html, /Privat medlemskonto|Private member account/);
  }
});

test('real signed-in Dashboard starts with achievements/reminders, then progression and friends; all quick menu targets exist exactly once', async () => {
  const { DASHBOARD_SECTIONS } =
    await import('../src/components/DashboardQuickNav');
  const html = await renderPage(
    'https://example.com/?page=dashboard',
    false,
    true
  );
  const sections = [
    'gamification',
    'workout-reminders',
    'progression',
    'vanner',
    'schema',
    'timer',
    'ovningar',
    'workout-calendar',
    'medlemskap',
  ];
  let previous = -1;
  for (const id of sections) {
    const at = html.indexOf(`id="${id}"`);
    assert.ok(at > previous, `${id} must follow earlier Dashboard content`);
    previous = at;
  }
  for (const [id] of DASHBOARD_SECTIONS) {
    assert.equal(
      (html.match(new RegExp(`id="${id}"`, 'g')) || []).length,
      1,
      `${id} exists once`
    );
    // Legacy section IDs remain mounted for deep links; page visibility is tested separately.
  }
  assert.match(html, /Choose a page/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /data-dashboard-view="progress"/);
  assert.match(html, /Edit profile|edit profile/);
  const guest = await renderPage('https://example.com/?page=dashboard', false);
  assert.doesNotMatch(
    guest,
    /Jump to section|href="#gamification"|id="gamification"/
  );
});

test('a verified private session without a completed plan shows onboarding before any member dashboards', async () => {
  const html = await renderPage(
    'https://example.com/?page=dashboard',
    false,
    true,
    false
  );
  assert.match(html, /Welcome! Build your personal plan/);
  assert.match(html, /Step 1 of 8/);
  assert.doesNotMatch(
    html,
    /Dashboard sections|Built-in 15-minute timer|Progression log &amp; insights|id="gamification"|id="meal-planner"/
  );
});
test('incomplete installed-app account uses the same first-plan screen rather than starting a default workout', async () => {
  const html = await renderPage(
    'https://example.com/?mode=app',
    false,
    true,
    false
  );
  assert.match(html, /Welcome! Build your personal plan/);
  assert.match(html, /Step 1 of 8/);
  assert.doesNotMatch(html, /Built-in 15-minute timer|id="timer"/);
});

test('completed member pages separate overview, training, progress and meals without deleting mounted histories', async () => {
  for (const [view, shown, hidden] of [
    ['overview', 'gamification', 'progression'],
    ['progress', 'progression', 'gamification'],
    ['training', 'timer', 'progression'],
    ['meals', 'meal-planner', 'timer'],
    ['membership', 'medlemskap', 'timer'],
  ]) {
    const html = await renderPage(
      `https://example.com/?page=dashboard&view=${view}`,
      false,
      true
    );
    const window = new Window();
    try {
      window.document.body.innerHTML = html;
      const visible = (id: string) => {
        const element = window.document.getElementById(id);
        assert.ok(element, `${id} stays mounted`);
        return !element.closest('[hidden]');
      };
      assert.equal(visible(shown), true, `${view} shows ${shown}`);
      assert.equal(visible(hidden), false, `${view} hides ${hidden}`);
      assert.equal(
        window.document.querySelectorAll('nav a[aria-current="page"]').length,
        1
      );
    } finally {
      await window.happyDOM.close();
    }
  }
});
