import { requireFirebaseConnection } from '../config/firebaseConnection';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  EmailAuthProvider,
  linkWithCredential,
  updatePassword,
} from 'firebase/auth';
import { auth } from '../firebase';
export async function passwordSignIn(email: string, password: string) {
  requireFirebaseConnection();
  const result = await signInWithEmailAndPassword(auth, email, password);
  if (!result.user.emailVerified) {
    await sendEmailVerification(result.user);
    throw new Error(
      'Verify your email from the verification link, then sign in again.'
    );
  }
  return result.user;
}
export async function registerMember(
  email: string,
  password: string,
  displayName: string
) {
  requireFirebaseConnection();
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName });
  try {
    await sendEmailVerification(result.user);
  } finally {
    await signOut(auth);
  }
  return result.user;
}
export async function resetMemberPassword(email: string) {
  requireFirebaseConnection();
  await sendPasswordResetEmail(auth, email);
}
export async function setOwnPassword(password: string) {
  const user = auth.currentUser;
  if (!user?.emailVerified || !user.email)
    throw new Error('Sign in with a verified account first.');
  if (user.providerData.some((p) => p.providerId === 'password'))
    await updatePassword(user, password);
  else
    await linkWithCredential(
      user,
      EmailAuthProvider.credential(user.email, password)
    );
}
export function authMessage(error: unknown) {
  const code = (error as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed')
    return 'Email/password sign-in must be enabled by the Firebase owner. Google sign-in remains available.';
  if (code === 'auth/requires-recent-login')
    return 'Sign in again, then retry this password change.';
  if (['auth/popup-blocked', 'auth/popup-closed-by-user'].includes(code))
    return 'Allow the Google popup and try again.';
  if (code === 'auth/unauthorized-domain')
    return 'This hostname is not enabled for sign-in. Use the production website or contact the owner.';
  if (code === 'auth/email-already-in-use')
    return 'Use your existing sign-in method or password reset. Do not create a duplicate account.';
  return 'Could not complete sign-in/account action. Check your details, email verification and connection.';
}
