import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MembershipSection } from '../src/components/MembershipSection.tsx';
import { CheckoutReview } from '../src/components/CheckoutReview.tsx';
import { CommunityProvider } from '../src/context/CommunityContext.tsx';
import {
  DEFAULT_PRICING_CONFIG,
  type RewardsState,
} from '../src/services/socialRewardsStore.ts';

const rewards: RewardsState = {
  cardAddedUpfront: false,
  paidMonths: 0,
  referralCode: 'demo',
  referrals: [],
  giftSubscriptions: [],
};
const props = {
  user: null,
  plan: 'basic' as const,
  pricing: DEFAULT_PRICING_CONFIG,
  rewards,
  onUpdateRewards: () => {},
  onStartFreeMonth: () => {},
  onSendReferral: () => {},
  onAcceptReferralDemo: () => {},
  onCreateGiftSubscription: () => {},
  onSelectPlanPreview: () => {},
  onOpenAuth: () => {},
  onOpenDocs: () => {},
};

test('landing plans never show the credit-card prompt or unverified card-added state', () => {
  for (const cardAddedUpfront of [false, true]) {
    const html = renderToStaticMarkup(
      createElement(CommunityProvider, {
        readOnly: true,
        children: createElement(MembershipSection, {
          ...props,
          rewards: { ...rewards, cardAddedUpfront },
        }),
      })
    );
    assert.doesNotMatch(
      html,
      /Add credit card during free month|Credit card added|lowest rate unlocked|No credit card added|role="switch"|type="checkbox"/
    );
    assert.match(html, /Go to Creem Checkout/);
    // A legacy local value must not change the landing rates as if it proved a card existed.
    if (cardAddedUpfront) assert.match(html, /\$54/);
  }
});
test('checkout review contains the localized option and explains provider confirmation without collecting card details', () => {
  for (const locale of ['en', 'sv', 'fr', 'de'] as const) {
    const html = renderToStaticMarkup(
      createElement(CheckoutReview, {
        locale,
        interval: 'monthly',
        pricing: DEFAULT_PRICING_CONFIG,
        onContinue: () => {},
        onClose: () => {},
      })
    );
    assert.match(html, /role="dialog"/);
    assert.match(html, /type="checkbox"/);
    assert.doesNotMatch(
      html,
      /Credit card added|lowest rate unlocked|autocomplete="cc-|name="cardNumber"/
    );
  }
  const en = renderToStaticMarkup(
    createElement(CheckoutReview, {
      locale: 'en',
      interval: 'yearly',
      pricing: { ...DEFAULT_PRICING_CONFIG, noCardSurchargeMonthly: 8 },
      onContinue: () => {},
      onClose: () => {},
    })
  );
  assert.match(en, /save \$8\/mo/);
  assert.match(en, /provider link determines the actual price/);
  assert.match(en, /does not start or extend a free month/);
});
