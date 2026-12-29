import { text, integer, date } from './domain.js';
export const DEFAULT_SURVEY = {
  id: 'signup-survey-2027',
  revision: 0,
  enabled: false,
  gateReward: false,
  placement: 'cta',
  startsAt: '2026-12-29',
  endsAt: '2027-03-31',
  months: 3,
  rewardMode: 'week-checkin',
  title: { en: 'Help shape Calathltx', sv: 'Hjälp oss forma Calathltx' },
  intro: {
    en: 'Answer a few quick questions about your workout routine. No purchase required.',
    sv: 'Svara på några korta frågor om dina träningsvanor. Inget köp krävs.',
  },
  button: { en: 'Take the signup survey', sv: 'Svara på registreringsenkäten' },
  terms: {
    en: 'Verified email required. One survey reward per account; previous grants are not repeated. If enabled, month 1 is granted after complete answers; remaining months require a self-reported check-in after 7 days. No card or automatic renewal. Existing paid billing dates are unchanged pending provider review.',
    sv: 'Verifierad e-post krävs. En enkätbelöning per konto; tidigare bidrag upprepas inte. Om aktiverat ges månad 1 efter fullständiga svar; resterande månader kräver en självrapporterad incheckning efter 7 dagar. Inget kort eller automatisk förnyelse. Befintliga betalda debiteringsdatum ändras inte utan leverantörsgranskning.',
  },
  questions: [
    {
      id: 'tried',
      type: 'single',
      required: true,
      label: {
        en: 'Have you tried similar workout services?',
        sv: 'Har du testat liknande träningstjänster?',
      },
      options: [
        { id: 'yes', label: { en: 'Yes', sv: 'Ja' } },
        { id: 'no', label: { en: 'No', sv: 'Nej' } },
      ],
      minChars: 0,
    },
    {
      id: 'cancel',
      type: 'multi',
      required: true,
      label: {
        en: 'Why did you cancel? Choose Still using if you have not cancelled.',
        sv: 'Varför avslutade du? Välj Använder fortfarande om du inte har avslutat.',
      },
      options: [
        { id: 'price', label: { en: 'Too expensive', sv: 'För dyrt' } },
        {
          id: 'routine',
          label: { en: 'Hard to stay consistent', sv: 'Svårt att få rutin' },
        },
        {
          id: 'equipment',
          label: {
            en: 'Needed no-equipment sessions',
            sv: 'Saknade pass utan redskap',
          },
        },
        {
          id: 'progress',
          label: { en: 'Missing progression', sv: 'Ingen progression' },
        },
        { id: 'other', label: { en: 'Other', sv: 'Annat' } },
        {
          id: 'active',
          label: {
            en: 'Still using / not cancelled',
            sv: 'Använder fortfarande / har inte avslutat',
          },
        },
      ],
      condition: { questionId: 'tried', optionId: 'yes' },
      minChars: 0,
    },
    {
      id: 'reason',
      type: 'text',
      required: true,
      label: {
        en: 'Share a few words about your reason (or why you still use it).',
        sv: 'Skriv några ord om orsaken (eller varför du fortfarande använder tjänsten).',
      },
      options: [],
      condition: { questionId: 'tried', optionId: 'yes' },
      minChars: 15,
    },
    {
      id: 'price',
      type: 'single',
      required: true,
      label: {
        en: 'How much did you pay per month?',
        sv: 'Hur mycket betalade du per månad?',
      },
      options: [
        { id: 'free', label: { en: 'Free', sv: 'Gratis' } },
        { id: 'under10', label: { en: 'Under $10', sv: 'Under 100 kr' } },
        { id: '10to25', label: { en: '$10–$25', sv: '100–250 kr' } },
        { id: '25to50', label: { en: '$25–$50', sv: '250–500 kr' } },
        { id: '50plus', label: { en: '$50+', sv: '500+ kr' } },
        {
          id: 'unsure',
          label: {
            en: 'Not sure / not applicable',
            sv: 'Osäker / ej aktuellt',
          },
        },
      ],
      minChars: 0,
    },
    {
      id: 'price_value',
      type: 'single',
      required: true,
      label: {
        en: 'How did the price compare with what you received?',
        sv: 'Hur upplevde du priset i förhållande till vad du fick?',
      },
      condition: { questionId: 'tried', optionId: 'yes' },
      minChars: 0,
      options: [
        {
          id: 'cheap',
          label: { en: 'Cheap / good value', sv: 'Billigt / prisvärt' },
        },
        { id: 'fair', label: { en: 'Reasonable', sv: 'Rimligt' } },
        { id: 'expensive', label: { en: 'Expensive', sv: 'Dyrt' } },
        {
          id: 'very_expensive',
          label: { en: 'Very expensive', sv: 'Mycket dyrt' },
        },
        { id: 'free', label: { en: 'It was free', sv: 'Det var gratis' } },
        { id: 'unsure', label: { en: 'Not sure', sv: 'Osäker' } },
      ],
    },
    {
      id: 'included',
      type: 'multi',
      required: true,
      minChars: 0,
      label: {
        en: 'What was included in the services you tried? Select all that apply.',
        sv: 'Vad ingick i tjänsterna du provade? Välj alla som stämmer.',
      },
      condition: { questionId: 'tried', optionId: 'yes' },
      options: [
        {
          id: 'progression',
          label: {
            en: 'Progression / increasing difficulty',
            sv: 'Progression / ökande svårighetsgrad',
          },
        },
        {
          id: 'exercises',
          label: { en: 'Exercise library', sv: 'Övningsbibliotek' },
        },
        {
          id: 'plan',
          label: {
            en: 'Workout plan / weekly schedule',
            sv: 'Träningsplan / veckoschema',
          },
        },
        {
          id: 'technique',
          label: {
            en: 'Technique videos / form cues',
            sv: 'Teknikvideor / instruktioner',
          },
        },
        { id: 'timer', label: { en: 'Workout timer', sv: 'Träningstimer' } },
        {
          id: 'tracking',
          label: {
            en: 'Progress tracking / statistics',
            sv: 'Uppföljning / statistik',
          },
        },
        {
          id: 'coaching',
          label: { en: 'Coaching / community', sv: 'Coachning / gemenskap' },
        },
        {
          id: 'nutrition',
          label: {
            en: 'Nutrition / meal planning',
            sv: 'Kostråd / måltidsplanering',
          },
        },
        { id: 'other', label: { en: 'Other', sv: 'Annat' } },
        { id: 'unsure', label: { en: 'Not sure', sv: 'Osäker' } },
      ],
    },
    {
      id: 'barrier',
      type: 'multi',
      required: true,
      label: {
        en: 'What usually stops you from sticking with home workouts?',
        sv: 'Vad brukar hindra dig från att fortsätta med hemmaträning?',
      },
      options: [
        { id: 'time', label: { en: 'Time', sv: 'Tid' } },
        { id: 'bored', label: { en: 'Boredom', sv: 'Uttråkning' } },
        { id: 'form', label: { en: 'Unclear form', sv: 'Otydlig teknik' } },
        {
          id: 'progress',
          label: { en: 'No progression', sv: 'Ingen progression' },
        },
        { id: 'space', label: { en: 'Space', sv: 'Utrymme' } },
        { id: 'none', label: { en: 'Nothing / other', sv: 'Inget / annat' } },
      ],
      minChars: 0,
    },
    {
      id: 'days',
      type: 'single',
      required: true,
      label: {
        en: 'How many days a week can you realistically do 15 minutes?',
        sv: 'Hur många dagar i veckan kan du realistiskt avsätta 15 minuter?',
      },
      options: [
        { id: '3to4', label: { en: '3–4 days', sv: '3–4 dagar' } },
        { id: '5', label: { en: '5 days', sv: '5 dagar' } },
        { id: '6to7', label: { en: '6–7 days', sv: '6–7 dagar' } },
      ],
      minChars: 0,
    },
  ],
};
const id = (v) => {
  if (typeof v !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(v))
    throw new Error('Invalid survey ID');
  return v;
};
const localized = (v, max) => ({ en: text(v?.en, max), sv: text(v?.sv, max) });
export function validateSurvey(input) {
  const c = {
    id: id(input.id),
    revision: integer(input.revision, 0, 1000000),
    enabled: input.enabled === true,
    gateReward: input.gateReward === true,
    startsAt: date(input.startsAt),
    endsAt: date(input.endsAt),
    months: integer(input.months, 1, 3),
    placement: input.placement,
    rewardMode: input.rewardMode,
    title: localized(input.title, 180),
    intro: localized(input.intro, 1000),
    button: localized(input.button, 100),
    terms: localized(input.terms, 2500),
    questions: [],
  };
  if (
    c.endsAt < c.startsAt ||
    !['cta', 'popup', 'both'].includes(c.placement) ||
    !['immediate', 'week-checkin'].includes(c.rewardMode)
  )
    throw new Error('Invalid survey dates/placement/reward mode');
  if (
    !Array.isArray(input.questions) ||
    input.questions.length < 1 ||
    input.questions.length > 8
  )
    throw new Error('Use 1–8 survey questions');
  const ids = new Set();
  c.questions = input.questions.map((q) => {
    const question = {
      id: id(q.id),
      type: q.type,
      required: q.required === true,
      label: localized(q.label, 300),
      minChars: integer(q.minChars ?? 0, 0, 300),
      options: [],
    };
    if (ids.has(question.id) || !['single', 'multi', 'text'].includes(q.type))
      throw new Error('Invalid duplicate question/type');
    if (q.condition) {
      const prior = input.questions
        .slice(0, ids.size)
        .find((p) => p.id === q.condition.questionId);
      if (
        !prior ||
        prior.type === 'text' ||
        !prior.options.some((o) => o.id === q.condition.optionId)
      )
        throw new Error(
          'Invalid survey condition (must reference earlier option)'
        );
      question.condition = {
        questionId: id(q.condition.questionId),
        optionId: id(q.condition.optionId),
      };
    }
    ids.add(question.id);
    if (
      !Array.isArray(q.options) ||
      q.options.length > 10 ||
      (q.type !== 'text' && q.options.length < 2)
    )
      throw new Error('Use 2–10 options for choice questions');
    question.options =
      q.type === 'text'
        ? []
        : q.options.map((o) => ({
            id: id(o.id),
            label: localized(o.label, 150),
          }));
    if (
      new Set(question.options.map((o) => o.id)).size !==
      question.options.length
    )
      throw new Error('Invalid duplicate option');
    return question;
  });
  if (c.gateReward && c.questions.filter((q) => q.required).length < 3)
    throw new Error(
      'Use at least 3 required questions when rewards are enabled'
    );
  return c;
}
export function activeSurvey(c, today) {
  return c.enabled && c.startsAt <= today && c.endsAt >= today;
}
export function questionVisible(q, answers) {
  return (
    !q.condition ||
    (Array.isArray(answers[q.condition.questionId]) &&
      answers[q.condition.questionId].includes(q.condition.optionId))
  );
}
export function validateSurveyAnswers(c, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Invalid survey answers');
  if (Object.keys(input).some((key) => !c.questions.some((q) => q.id === key)))
    throw new Error('Invalid unknown answer');
  const answers = {};
  for (const q of c.questions) {
    if (!questionVisible(q, answers)) continue;
    const value = input[q.id];
    if (q.type === 'text') {
      const answer = typeof value === 'string' ? value.trim() : '';
      if (answer.length > 1000) throw new Error(`Invalid answer: ${q.id}`);
      if (q.required && !answer)
        throw new Error(`Please answer this question: ${q.id}`);
      if (
        answer &&
        (answer.length < q.minChars ||
          /^(.)\1{5,}$/u.test(answer) ||
          /^(test|asdf|qwerty|placeholder|n\/a)[.! ]*$/i.test(answer))
      )
        throw new Error(
          `Share a specific reason with at least ${q.minChars} characters: ${q.id}`
        );
      if (answer) answers[q.id] = answer;
    } else {
      if (
        value !== undefined &&
        (!Array.isArray(value) ||
          value.length > 10 ||
          value.some(
            (v) => typeof v !== 'string' || !q.options.some((o) => o.id === v)
          ))
      )
        throw new Error(`Invalid choice: ${q.id}`);
      const chosen = [...new Set(value ?? [])];
      if (
        (q.required && !chosen.length) ||
        (q.type === 'single' && chosen.length > 1)
      )
        throw new Error(`Please select an answer: ${q.id}`);
      answers[q.id] = chosen;
    }
  }
  return answers;
}
export function surveyGrantMonths(c) {
  return c.rewardMode === 'week-checkin' ? 1 : c.months;
}
export function canSurveyCheckIn(receipt, now) {
  return (
    receipt?.rewardGranted === true &&
    !receipt.checkedInAt &&
    receipt.remainingMonths > 0 &&
    now >= receipt.submittedAt + 7 * 86400000
  );
}

/** Conditions are evaluated from visible prior choices only (ignore stale hidden answers). */
export function visibleSurveyQuestions(config, answers) {
  const visible = [],
    effective = {};
  for (const question of config.questions) {
    if (!questionVisible(question, effective)) continue;
    visible.push(question);
    effective[question.id] = answers[question.id];
  }
  return visible;
}

/** Stable timestamp+document-ID cursor keeps answers beyond the latest 100 accessible. */
export async function listSurveyResponses(db, documentIdField, cursor) {
  let query = db
    .collection('signupSurveyResponses')
    .orderBy('submittedAt', 'desc')
    .orderBy(documentIdField, 'desc');
  if (cursor !== undefined && cursor !== null) {
    if (
      typeof cursor !== 'object' ||
      Array.isArray(cursor) ||
      !Number.isSafeInteger(cursor.submittedAt) ||
      cursor.submittedAt < 0 ||
      typeof cursor.uid !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(cursor.uid)
    )
      throw new Error('Invalid response cursor');
    query = query.startAfter(cursor.submittedAt, cursor.uid);
  }
  const page = await query.limit(101).get();
  const docs = page.docs.slice(0, 100),
    last = docs.at(-1);
  return {
    responses: docs.map((d) => ({ ...d.data(), uid: d.id })),
    nextCursor:
      page.docs.length > 100 && last
        ? { submittedAt: last.data().submittedAt, uid: last.id }
        : null,
  };
}
