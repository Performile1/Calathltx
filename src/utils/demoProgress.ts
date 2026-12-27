import type {
  AppUser,
  BodyMeasurement,
  Locale,
  UserPlan,
  WorkoutLog,
} from '../types/calcomp';
import type { FriendCompetitor } from '../services/socialRewardsStore';
import { getTodayIso } from '../services/gamificationStore';
import { offsetDay } from './workoutCalendar';

// Construct fresh sample objects. Never call loadUser/loadWorkouts/loadFriends or
// use real member records to populate a public/demo experience.
export function sampleWorkouts(today = getTodayIso()): WorkoutLog[] {
  return [1, 2, 3, 4].map((ago, index) => ({
    id: `demo-workout-${index}`,
    date: offsetDay(today, -ago),
    title: index % 2 ? 'Sample legs & core' : 'Sample push & core',
    mode: index === 2 ? 'emom' : 'circle',
    durationMin: 15,
    completed: true,
    exercises: [
      {
        id: 'pushup_incline',
        name: 'Incline Push-ups',
        repsOrSec: `${16 - index} reps`,
        rpe: 6,
      },
      {
        id: 'squat_bodyweight',
        name: 'Bodyweight Squat',
        repsOrSec: `${20 - index} reps`,
        rpe: 6,
      },
    ],
  }));
}
export function sampleMeasurements(today = getTodayIso()): BodyMeasurement[] {
  return [28, 21, 14, 7, 1].map((ago, index) => ({
    id: `demo-measurement-${index}`,
    date: offsetDay(today, -ago),
    weightKg: 78 - index * 0.5,
    waistCm: 88 - index * 0.5,
    chestCm: 98 + index * 0.25,
  }));
}
export function sampleFriends(): FriendCompetitor[] {
  return ['Sample Alex', 'Sample Sam', 'Sample Robin'].map((name, index) => ({
    id: `demo-friend-${index}`,
    name,
    email: `sample-${index}@example.invalid`,
    weeklyWorkouts: 5 - index,
    streakDays: 7 - index,
    totalMinutes: (5 - index) * 15,
  }));
}
export function sampleMember(plan: UserPlan, locale: Locale): AppUser {
  return {
    uid: 'demo-member',
    email: 'demo@example.invalid',
    displayName: 'Sample member',
    role: 'member',
    status: 'active',
    plan,
    authSource: 'local',
    theme: 'day',
    locale,
    updatedAt: '2026-01-01T00:00:00Z',
  };
}
