import { DEFAULT_SURVEY as surveyDefaults } from '../../functions/signupSurvey.js';
export {
  DEFAULT_SURVEY,
  activeSurvey,
  questionVisible,
  visibleSurveyQuestions,
  validateSurveyAnswers,
} from '../../functions/signupSurvey.js';
export interface SurveyText {
  en: string;
  sv: string;
}
export interface SurveyQuestion {
  id: string;
  type: 'single' | 'multi' | 'text';
  required: boolean;
  label: SurveyText;
  options: { id: string; label: SurveyText }[];
  minChars: number;
  condition?: { questionId: string; optionId: string };
}
export interface SignupSurvey {
  id: string;
  revision: number;
  enabled: boolean;
  gateReward: boolean;
  placement: 'cta' | 'popup' | 'both';
  startsAt: string;
  endsAt: string;
  months: number;
  rewardMode: 'immediate' | 'week-checkin';
  title: SurveyText;
  intro: SurveyText;
  button: SurveyText;
  terms: SurveyText;
  questions: SurveyQuestion[];
}
export interface SurveyReceipt {
  campaignId: string;
  revision: number;
  submittedAt: number;
  rewardGranted: boolean;
  initialMonths: number;
  remainingMonths: number;
  checkedInAt: number | null;
  alreadySubmitted?: boolean;
}
export type SurveyAnswers = Record<string, string | string[]>;

export function surveyValidationMessage(
  error: unknown,
  swedish: boolean
): string {
  const message = error instanceof Error ? error.message : '';
  if (/Share a specific reason/.test(message))
    return swedish
      ? 'Skriv en kort och konkret orsak (minst några ord) så att svaret kan kvalificera. Platshållartext godtas inte.'
      : 'Share a quick, specific reason (at least a few words). Placeholder text is not accepted.';
  if (/Please select/.test(message))
    return swedish
      ? 'Välj ett svar – eller Osäker där det finns – för att fortsätta.'
      : 'Select an answer—or Not sure where available—to continue.';
  if (/Please answer/.test(message))
    return swedish
      ? 'Svara på frågan för att gå vidare.'
      : 'Please answer this question to continue.';
  return (
    message ||
    (swedish
      ? 'Ett par svar behöver en kort detalj innan enkäten kan skickas.'
      : 'A couple of answers still need a quick detail before submitting.')
  );
}

/** Add new standard questions without changing existing questions, settings or answer snapshots. */
export function addServiceDetailQuestions(config: SignupSurvey): SignupSurvey {
  const missing = (surveyDefaults.questions as SurveyQuestion[]).filter(
    (q) =>
      ['price_value', 'included'].includes(q.id) &&
      !config.questions.some((old) => old.id === q.id)
  );
  if (!missing.length) return config;
  if (config.questions.length + missing.length > 8)
    throw new Error(
      'Remove a question to make room (maximum 8). / Ta bort en fråga för att skapa plats (max 8).'
    );
  if (
    !config.questions.some(
      (q) =>
        q.id === 'tried' &&
        q.type !== 'text' &&
        q.options.some((o) => o.id === 'yes')
    )
  )
    throw new Error(
      'The standard questions need the earlier tried/yes choice. Add custom questions instead. / Standardfrågorna kräver tried/yes; lägg annars till egna frågor.'
    );
  return {
    ...config,
    questions: [...config.questions, ...structuredClone(missing)],
  };
}
