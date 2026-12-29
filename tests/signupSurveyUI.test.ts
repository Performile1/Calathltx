import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Window } from 'happy-dom';
import { SurveyForm } from '../src/components/SignupSurvey.tsx';
import {
  DEFAULT_SURVEY,
  type SignupSurvey,
} from '../src/utils/signupSurvey.ts';
import { ProductEditor } from '../src/components/ProductEditor.tsx';
import { EMPTY_PRODUCT, type Product } from '../src/utils/shop.ts';
import { AdminSignupSurvey } from '../src/components/AdminSignupSurvey.tsx';
async function harness() {
  const window = new Window({ url: 'https://example.com' });
  for (const key of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLInputElement',
    'Event',
    'MouseEvent',
  ])
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value:
        key === 'window'
          ? window
          : (window as unknown as Record<string, unknown>)[key],
    });
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import('react-dom/client');
  const host = window.document.createElement('div');
  window.document.body.append(host);
  const root = createRoot(host as unknown as Element);
  const close = async () => {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  };
  return { window, host, root, close };
}
test('survey UI conditionally skips cancellation for No, validates locally and submits only with consent and verified session', async () => {
  const h = await harness();
  let writes = 0;
  try {
    await act(async () =>
      h.root.render(
        createElement(SurveyForm, {
          config: DEFAULT_SURVEY as SignupSurvey,
          signedIn: true,
          onSignIn: async () => {},
          onSubmit: async () => {
            writes++;
            return {
              campaignId: 's',
              revision: 1,
              submittedAt: 1,
              rewardGranted: false,
              initialMonths: 0,
              remainingMonths: 0,
              checkedInAt: null,
            };
          },
        })
      )
    );
    assert.doesNotMatch(h.host.textContent!, /Why did you cancel/);
    const inputs = (name: string) => [
      ...h.host.querySelectorAll<
        InstanceType<typeof h.window.HTMLInputElement>
      >(`input[name="${name}"]`),
    ];
    await act(async () => inputs('tried')[0].click());
    assert.match(h.host.textContent!, /Why did you cancel/);
    await act(async () => inputs('tried')[1].click());
    assert.doesNotMatch(h.host.textContent!, /Why did you cancel/);
    for (const name of ['price', 'barrier', 'days'])
      await act(async () => inputs(name)[0].click());
    await act(async () =>
      h.host
        .querySelector('input[type=checkbox]:not([name])')!
        .dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }))
    );
    await act(async () =>
      h.host
        .querySelector('form')!
        .dispatchEvent(
          new h.window.Event('submit', { bubbles: true, cancelable: true })
        )
    );
    assert.equal(writes, 1);
    assert.match(h.host.textContent!, /Answers saved/);
    assert.doesNotMatch(h.host.textContent!, /months granted/);
  } finally {
    await h.close();
  }
});
test('survey and CMS disclose actual enforcement rather than household/IP or verified-workout guarantees', () => {
  const html = renderToStaticMarkup(
    createElement(SurveyForm, {
      config: { ...DEFAULT_SURVEY, gateReward: true } as SignupSurvey,
      signedIn: false,
      swedish: true,
      onSignIn: async () => {},
      onSubmit: async () => {
        throw new Error('Must not submit');
      },
    })
  );
  assert.match(html, /Google/);
  assert.match(html, /Ingen enhets-, IP- eller hushållskontroll/);
  assert.match(html, /självrapporterad/);
  const cms = renderToStaticMarkup(
    createElement(AdminSignupSurvey, { onDirtyChange: () => {} })
  );
  assert.match(cms, /Enable survey/);
  assert.match(cms, /Add question/);
  assert.match(cms, /CTA/);
  assert.match(cms, /Free months/);
});
test('primary product save publishes, explicit secondary save stays draft and incomplete products cannot publish', async () => {
  const h = await harness();
  const writes: Product[] = [];
  const draft: Product = {
    ...EMPTY_PRODUCT,
    title: 'Shirt',
    description: 'A reviewed product description',
    priceMinor: 2490,
    currency: 'EUR',
    status: 'draft',
    stock: 0,
    terms: 'Confirmed terms',
    leadTime: 'Confirmed delivery time',
    images: [{ url: '/shop-concepts/water-bottle.webp', alt: 'Example image' }],
  };
  try {
    await act(async () =>
      h.root.render(
        createElement(ProductEditor, {
          saved: { ...draft, id: 'shirt', revision: 1 },
          onDirtyChange: () => {},
          onSave: async (p) => {
            writes.push(p);
            return { ...p, id: 'shirt', revision: 2 };
          },
        })
      )
    );
    const submit = async (value: string) =>
      act(async () => {
        const button = h.host.querySelector(
          `button[type=submit][value="${value}"]`
        )!;
        const event = new h.window.Event('submit', {
          bubbles: true,
          cancelable: true,
        });
        Object.defineProperty(event, 'submitter', { value: button });
        h.host.querySelector('form')!.dispatchEvent(event);
      });
    assert.match(h.host.textContent!, /Save & publish/);
    await submit('draft');
    assert.equal(writes.at(-1)?.status, 'draft');
    await submit('published');
    assert.equal(writes.at(-1)?.status, 'published');
    assert.match(h.host.textContent!, /published in the shop/);
    await act(async () =>
      h.root.render(
        createElement(ProductEditor, {
          key: 'incomplete',
          onDirtyChange: () => {},
          onSave: async (p) => {
            writes.push(p);
            return { ...p, id: 'bad', revision: 1 };
          },
        })
      )
    );
    await submit('published');
    assert.equal(writes.length, 2);
    assert.ok(h.host.querySelector('[role=alert]'));
  } finally {
    await h.close();
  }
});

test('saved survey upgrade preserves custom questions/settings and old records, and adds new defaults only once', async () => {
  const { addServiceDetailQuestions } =
    await import('../src/utils/signupSurvey.ts');
  const base = structuredClone(DEFAULT_SURVEY) as SignupSurvey;
  base.questions = base.questions.filter(
    (q) => !['included', 'price_value'].includes(q.id)
  );
  base.enabled = true;
  base.revision = 12;
  base.questions[0].label.en = 'Custom question';
  const before = structuredClone(base),
    upgraded = addServiceDetailQuestions(base);
  assert.deepEqual(base, before);
  assert.equal(upgraded.enabled, true);
  assert.equal(upgraded.revision, 12);
  assert.equal(upgraded.questions[0].label.en, 'Custom question');
  assert.equal(upgraded.questions.length, 8);
  assert.equal(addServiceDetailQuestions(upgraded), upgraded);
  assert.throws(
    () =>
      addServiceDetailQuestions({
        ...base,
        questions: [...base.questions, { ...base.questions[0], id: 'extra' }],
      }),
    /maximum 8/
  );
  assert.throws(
    () =>
      addServiceDetailQuestions({
        ...base,
        questions: base.questions.filter((q) => q.id !== 'tried'),
      }),
    /tried\/yes/
  );
});

test('new service questions render only after Yes and preserve multiple included-feature answers on submit', async () => {
  const h = await harness();
  let submitted: Record<string, string | string[]> | null = null;
  try {
    await act(async () =>
      h.root.render(
        createElement(SurveyForm, {
          config: DEFAULT_SURVEY as SignupSurvey,
          signedIn: true,
          onSignIn: async () => {},
          onSubmit: async (answers) => {
            submitted = answers;
            return {
              campaignId: 's',
              revision: 1,
              submittedAt: 1,
              rewardGranted: false,
              initialMonths: 0,
              remainingMonths: 0,
              checkedInAt: null,
            };
          },
        })
      )
    );
    assert.doesNotMatch(h.host.textContent!, /How did the price compare/);
    const select = async (name: string, value: string) =>
      act(async () => {
        h.host
          .querySelector<InstanceType<typeof h.window.HTMLInputElement>>(
            `input[name="${name}"][value="${value}"]`
          )!
          .click();
      });
    await select('tried', 'yes');
    assert.match(h.host.textContent!, /How did the price compare/);
    assert.match(h.host.textContent!, /Exercise library/);
    await select('cancel', 'price');
    await select('price', '10to25');
    await select('price_value', 'expensive');
    await select('included', 'progression');
    await select('included', 'exercises');
    await select('barrier', 'time');
    await select('days', '5');
    await act(async () => {
      const input = h.host.querySelector('textarea')!;
      Object.getOwnPropertyDescriptor(
        h.window.HTMLTextAreaElement.prototype,
        'value'
      )!.set!.call(input, 'The monthly price was too high for my budget.');
      input.dispatchEvent(new h.window.Event('input', { bubbles: true }));
      h.host
        .querySelector<InstanceType<typeof h.window.HTMLInputElement>>(
          'input[type=checkbox]:not([name])'
        )!
        .click();
    });
    await act(async () => {
      h.host
        .querySelector('form')!
        .dispatchEvent(
          new h.window.Event('submit', { bubbles: true, cancelable: true })
        );
    });
    assert.ok(submitted);
    assert.deepEqual(submitted['included'], ['progression', 'exercises']);
    assert.deepEqual(submitted['price_value'], ['expensive']);
    assert.match(h.host.textContent!, /Answers saved/);
  } finally {
    await h.close();
  }
});

test('response history uses original question/option labels and retains records after pagination failures', async () => {
  const { SurveyResponseHistory, SurveyResponseDetails } =
    await import('../src/components/SurveyResponseHistory.tsx');
  const response = {
    uid: 'member-a',
    campaignId: 's',
    revision: 1,
    submittedAt: 1000,
    rewardGranted: false,
    initialMonths: 0,
    remainingMonths: 0,
    checkedInAt: null,
    answers: { price: ['10to25'], included: ['exercises', 'progression'] },
    questions: structuredClone(
      DEFAULT_SURVEY.questions
    ) as SignupSurvey['questions'],
  };
  response.questions.find((q) => q.id === 'included')!.label.en =
    'Original saved features question';
  const html = renderToStaticMarkup(
    createElement(SurveyResponseDetails, { response })
  );
  assert.match(html, /Original saved features question/);
  assert.match(html, /Exercise library, Progression/);
  assert.match(html, /\$10–\$25/);
  assert.match(html, /without a new reward/);
  const sv = renderToStaticMarkup(
    createElement(SurveyResponseDetails, { response, swedish: true })
  );
  assert.match(sv, /Övningsbibliotek/);
  assert.match(sv, /100–250 kr/);
  const h = await harness(),
    cursors: unknown[] = [];
  let failNext = false;
  try {
    await act(async () =>
      h.root.render(
        createElement(SurveyResponseHistory, {
          load: async (cursor) => {
            cursors.push(cursor);
            if (failNext) throw new Error('offline');
            return cursor
              ? {
                  responses: [
                    { ...response, uid: 'member-b', submittedAt: 500 },
                  ],
                  nextCursor: null,
                }
              : {
                  responses: [response],
                  nextCursor: { uid: 'member-a', submittedAt: 1000 },
                };
          },
        })
      )
    );
    const button = (text: string) =>
      [...h.host.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(text)
      )!;
    await act(async () => button('Load / refresh').click());
    assert.match(h.host.textContent!, /member-a/);
    assert.match(h.host.textContent!, /1 responses loaded/);
    failNext = true;
    await act(async () => button('Load next 100').click());
    assert.match(
      h.host.querySelector('[role=alert]')!.textContent!,
      /Unable to load/
    );
    assert.match(h.host.textContent!, /member-a/);
    assert.ok(button('Load next 100'));
    failNext = false;
    await act(async () => button('Load next 100').click());
    assert.match(h.host.textContent!, /member-b/);
    assert.match(h.host.textContent!, /2 responses loaded/);
    assert.deepEqual(cursors, [
      null,
      { uid: 'member-a', submittedAt: 1000 },
      { uid: 'member-a', submittedAt: 1000 },
    ]);
  } finally {
    await h.close();
  }
});
