import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCoachHandler, COACH_POLICY } from '../server/coach';
const req = (
  payload: any = { question: 'Help me meet my goal', locale: 'sv' },
  headers: Record<string, string> = {}
) =>
  new Request('https://example.test/api/coach', {
    method: 'POST',
    headers: {
      authorization: 'Bearer test-token',
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(payload),
  });
test('coach rejects unauthenticated, cross-origin, malformed or disabled calls before generating', async () => {
  let called = 0;
  const handler = createCoachHandler({
    enabled: () => true,
    generate: async () => {
      called++;
      return 'not reached';
    },
    fetcher: async () => {
      called++;
      throw Error('should not call');
    },
  });
  for (const [r, status] of [
    [new Request('https://example.test/api/coach'), 405],
    [req({}, { authorization: '' }), 401],
    [req({}, { origin: 'https://attacker.invalid' }), 403],
    [req({ locale: 'sv', question: '' }), 400],
    [req({ locale: 'sv', question: 'x'.repeat(9000) }), 413],
  ] as const)
    assert.equal((await handler(r)).status, status);
  assert.equal(called, 0);
  assert.equal(
    (
      await createCoachHandler({
        enabled: () => false,
        generate: async () => '',
      })(req())
    ).status,
    503
  );
});
test('coach enforces server authorization and quota before any model call, never accepts client context', async () => {
  let generated = 0;
  const rejected = createCoachHandler({
    enabled: () => true,
    generate: async () => {
      generated++;
      return '';
    },
    fetcher: async () =>
      Response.json({ error: { message: 'quota' } }, { status: 403 }),
  });
  assert.equal((await rejected(req())).status, 403);
  assert.equal(generated, 0);
  let forwarded = '',
    prompt = '';
  const allowed = createCoachHandler({
    enabled: () => true,
    fetcher: async (_url, init) => {
      forwarded = String(init?.body);
      return Response.json({
        result: {
          context: { weeklyWorkoutDays: 2, goal: { daysPerWeek: 3 } },
          model: 'google/gemini-2.5-flash-lite',
        },
      });
    },
    generate: async (_model, system, input) => {
      assert.equal(system, COACH_POLICY);
      prompt = input;
      return 'Rest is an option.';
    },
  });
  const result = await allowed(
    req({
      question: 'What next?',
      locale: 'sv',
      uid: 'victim',
      context: { weightKg: 1, secret: 'client-forged' },
    })
  );
  assert.equal(result.status, 200);
  assert.equal((await result.json()).readOnly, true);
  assert.doesNotMatch(prompt, /client-forged|test-token|victim|weightKg/);
  assert.doesNotMatch(forwarded, /victim|context|weightKg/);
  assert.match(prompt, /weeklyWorkoutDays/);
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
});
test('provider and Firebase failures expose no secrets and never imply saved changes', async () => {
  const h = createCoachHandler({
    enabled: () => true,
    fetcher: async () => {
      throw Error('private-secret token data');
    },
    generate: async () => '',
  });
  const response = await h(req());
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /private-secret/);
  assert.match(COACH_POLICY, /Recovery is progress/);
  assert.match(COACH_POLICY, /cannot write any data/);
});
