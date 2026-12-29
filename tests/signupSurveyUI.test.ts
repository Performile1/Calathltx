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
