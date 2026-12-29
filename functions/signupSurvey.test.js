import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SURVEY,
  validateSurvey,
  validateSurveyAnswers,
  questionVisible,
  activeSurvey,
  surveyGrantMonths,
  canSurveyCheckIn,
} from './signupSurvey.js';
const config = () => validateSurvey(structuredClone(DEFAULT_SURVEY));
const yes = {
  tried: ['yes'],
  cancel: ['price'],
  reason: 'The monthly price was too high for my budget.',
  price: ['10to25'],
  barrier: ['time'],
  days: ['3to4'],
};
const no = { tried: ['no'], price: ['unsure'], barrier: ['form'], days: ['5'] };
test('survey defaults disabled and configuration bounds/unique IDs/earlier-option conditions enforced', () => {
  const c = config();
  assert.equal(c.enabled, false);
  assert.equal(c.gateReward, false);
  assert.equal(c.questions.length, 6);
  assert.equal(activeSurvey({ ...c, enabled: true }, '2027-01-01'), true);
  assert.equal(activeSurvey({ ...c, enabled: true }, '2027-04-01'), false);
  for (const patch of [
    { months: 4 },
    { months: 0 },
    { placement: 'banner' },
    { rewardMode: 'fake' },
    { endsAt: '2020-01-01' },
    { revision: -1 },
    { id: '../bad' },
    { questions: [] },
    { questions: Array(9).fill(c.questions[0]) },
    { questions: [c.questions[0], c.questions[0]] },
    {
      questions: [
        {
          ...c.questions[0],
          condition: { questionId: 'later', optionId: 'yes' },
        },
      ],
    },
    { gateReward: true, questions: [c.questions[0]] },
  ])
    assert.throws(() => validateSurvey({ ...c, ...patch }));
  const q = {
    ...c.questions[0],
    options: [c.questions[0].options[0], c.questions[0].options[0]],
  };
  assert.throws(() => validateSurvey({ ...c, questions: [q] }));
});
test('server answers enforce required options, skip irrelevant cancellation and reject short/placeholder reasons', () => {
  const c = config();
  assert.deepEqual(validateSurveyAnswers(c, yes), yes);
  assert.deepEqual(validateSurveyAnswers(c, no), no);
  assert.equal(questionVisible(c.questions[1], no), false);
  const hidden = validateSurveyAnswers(c, {
    ...no,
    cancel: ['price'],
    reason: 'a stale hidden note',
  });
  assert.equal(hidden.cancel, undefined);
  assert.equal(hidden.reason, undefined);
  for (const answers of [
    { ...yes, tried: [] },
    { ...yes, price: ['made-up'] },
    { ...yes, reason: 'short' },
    { ...yes, reason: 'xxxxxxxxxxxxxxxxxxxx' },
    { ...yes, reason: 'placeholder' },
    { ...yes, tried: ['yes', 'no'] },
    { ...yes, unknown: ['test'] },
    { ...yes, price: 'free' },
    { ...yes, days: [] },
  ])
    assert.throws(() => validateSurveyAnswers(c, answers));
  assert.deepEqual(validateSurveyAnswers(c, { ...yes, cancel: ['active'] }), {
    ...yes,
    cancel: ['active'],
  });
});
test('staged reward requires a previously server-granted receipt and seven elapsed days; already checked in cannot repeat', () => {
  const c = config();
  assert.equal(
    surveyGrantMonths({ ...c, months: 3, rewardMode: 'week-checkin' }),
    1
  );
  assert.equal(
    surveyGrantMonths({ ...c, months: 3, rewardMode: 'immediate' }),
    3
  );
  const receipt = {
    rewardGranted: true,
    remainingMonths: 2,
    submittedAt: 1000,
    checkedInAt: null,
  };
  const day7 = 1000 + 7 * 86400000;
  assert.equal(canSurveyCheckIn(receipt, day7 - 1), false);
  assert.equal(canSurveyCheckIn(receipt, day7), true);
  assert.equal(
    canSurveyCheckIn({ ...receipt, checkedInAt: day7 }, day7 + 10),
    false
  );
  assert.equal(
    canSurveyCheckIn({ ...receipt, rewardGranted: false }, day7),
    false
  );
  assert.equal(
    canSurveyCheckIn({ ...receipt, remainingMonths: 0 }, day7),
    false
  );
});
