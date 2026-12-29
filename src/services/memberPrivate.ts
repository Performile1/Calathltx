import { getBlob, getStorage, ref, uploadBytes } from 'firebase/storage';
import { auth } from '../firebase';
import { communityAction } from './community';
import type {
  ProgressPhoto,
  UserProfile,
  WorkoutLog,
  BodyMeasurement,
} from '../types/calcomp';
export interface MemberState {
  profile: UserProfile;
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  photos: ProgressPhoto[];
}
export interface MemberData {
  state: MemberState;
  revision: number;
  gamification: Record<string, unknown>;
}
export const readMember = (uid?: string) =>
  communityAction<MemberData>('readMemberData', uid ? { uid } : {});
const asDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Private photo could not load'));
    reader.readAsDataURL(blob);
  });
export async function hydratePhotos(state: MemberState) {
  return {
    ...state,
    photos: await Promise.all(
      state.photos.map(async (p) => ({
        ...p,
        downloadUrl: await asDataUrl(
          await getBlob(ref(getStorage(auth.app), p.storagePath))
        ),
      }))
    ),
  };
}
const uploadedPaths=new Map<string,string>();
export async function persistMember(
  uid: string,
  state: MemberState,
  revision: number
) {
  if (auth.currentUser?.uid !== uid)
    throw new Error('Account changed; no save performed.');
  const photos = await Promise.all(
    state.photos.map(async (p) => {
      const uploadKey=`${uid}:${p.id}`;
      let storagePath = uploadedPaths.get(uploadKey)||p.storagePath;
      if (
        p.downloadUrl.startsWith('data:image/jpeg;base64,') &&
        !storagePath.startsWith(`private-progress/${uid}/`)
      ) {
        storagePath = `private-progress/${uid}/${crypto.randomUUID()}.jpg`;
        const blob = await (await fetch(p.downloadUrl)).blob();
        await uploadBytes(ref(getStorage(auth.app), storagePath), blob, {
          contentType: 'image/jpeg',
        });
        uploadedPaths.set(uploadKey,storagePath);
      }
      return { ...p, storagePath, downloadUrl: '' };
    })
  );
  if (auth.currentUser?.uid !== uid)
    throw new Error('Account changed; no metadata save performed.');
  const result = await communityAction<{
    revision: number;
    gamification: Record<string, unknown>;
  }>('saveMemberData', { state: { ...state, photos }, revision });
  return { ...result, photos };
}
export const SESSION_KEYS = {
  profile: 'calcomp_profile_v2',
  workouts: 'calcomp_workouts_v2',
  measurements: 'calcomp_measurements_v1',
  photos: 'calcomp_photos_v1',
};
export const sessionState = (values: Record<string, unknown>): MemberState =>
  Object.fromEntries(
    Object.entries(SESSION_KEYS).map(([k, v]) => [k, values[v]])
  ) as unknown as MemberState;
export const stateValues = (state: MemberState) =>
  Object.fromEntries(
    Object.entries(SESSION_KEYS).map(([k, v]) => [
      v,
      state[k as keyof MemberState],
    ])
  );
