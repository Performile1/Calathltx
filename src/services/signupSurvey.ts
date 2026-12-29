import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import type { SignupSurvey, SurveyReceipt } from '../utils/signupSurvey';
export function watchSignupSurvey(
  next: (config: SignupSurvey | null) => void,
  error: () => void
) {
  return onSnapshot(
    doc(db, 'settings/signupSurvey'),
    (s) => next(s.exists() ? (s.data() as SignupSurvey) : null),
    error
  );
}
export function watchSurveyReceipt(
  uid: string,
  next: (receipt: SurveyReceipt | null) => void,
  error: () => void
) {
  return onSnapshot(
    doc(db, 'signupSurveyResponses', uid),
    (s) => next(s.exists() ? (s.data() as SurveyReceipt) : null),
    error
  );
}
