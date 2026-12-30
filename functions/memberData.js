import { date, text, integer } from './domain.js';
export const PRIVATE_DEFAULT = {
  profile: {
    weightKg: 76,
    heightCm: 178,
    age: 32,
    level: 'beginner',
    goal: 'strength',
    baseline: { pushups: 0, squats: 0, plankSec: 0 },
    preferredMode: 'circle',
    progressionPhase: 'week_1_2',
    injuries: [],
    injuryNotes: '',
    updatedAt: '',
  },
  workouts: [],
  measurements: [],
  photos: [],
};
const number = (v, min, max) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)
    throw new Error('Invalid member number');
  return v;
};
const optional = (v, max) => {
  // Callable transport encodes explicitly undefined optional fields as null.
  if (v == null || v === '') return '';
  if (typeof v !== 'string' || v.length > max)
    throw new Error(
      `Invalid optional member text (must be text, max ${max} characters)`
    );
  return v.trim();
};
const choice = (v, list) => {
  if (!list.includes(v)) throw new Error('Invalid member choice');
  return v;
};
export const memberId = (v) => {
  if (typeof v !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(v))
    throw new Error('Invalid member ID');
  return v;
};
const array = (v, max) => {
  if (!Array.isArray(v) || v.length > max)
    throw new Error('Invalid member collection size');
  return v;
};
function completionTime(value) {
  if (
    typeof value !== 'string' ||
    value.length > 40 ||
    !Number.isFinite(Date.parse(value))
  )
    throw new Error('Invalid onboarding completion timestamp');
  return value;
}
export function validateMemberData(input, uid, today) {
  const p = input?.profile;
  if (!p) throw new Error('Invalid member profile');
  const profile = {
    ...(p.onboardingCompletedAt === undefined
      ? {}
      : { onboardingCompletedAt: completionTime(p.onboardingCompletedAt) }),
    weightKg: number(p.weightKg, 20, 500),
    heightCm: number(p.heightCm, 80, 260),
    age: integer(p.age, 13, 120),
    level: choice(p.level, ['beginner', 'intermediate', 'advanced']),
    goal: choice(p.goal, ['strength', 'endurance', 'recomp', 'mobility']),
    baseline: {
      pushups: integer(p.baseline?.pushups, 0, 1000),
      squats: integer(p.baseline?.squats, 0, 1000),
      plankSec: integer(p.baseline?.plankSec, 0, 7200),
    },
    preferredMode: choice(p.preferredMode, ['circle', 'emom']),
    progressionPhase: choice(p.progressionPhase, [
      'week_1_2',
      'week_3_4',
      'week_5_plus',
    ]),
    injuries: array(p.injuries, 5).map((v) =>
      choice(v, [
        'injury_knee',
        'injury_shoulder',
        'injury_wrist',
        'injury_lower_back',
        'injury_neck',
      ])
    ),
    injuryNotes: optional(p.injuryNotes, 2000),
    updatedAt: optional(p.updatedAt, 40),
  };
  const dated = (d) => {
    date(d);
    if (d > today || d < '1900-01-01')
      throw new Error('Invalid future member date');
    return d;
  };
  const workouts = array(input.workouts, 1000).map((w) => ({
    id: memberId(w.id),
    date: dated(w.date),
    title: text(w.title, 140),
    mode: choice(w.mode, ['circle', 'emom']),
    durationMin: number(w.durationMin, 1, 180),
    completed: w.completed === true,
    notes: optional(w.notes, 1000),
    ...(['calendar','gym'].includes(w.source) ? {source:w.source}:{}),
    ...(w.bodyWeightKg == null
      ? {}
      : { bodyWeightKg: number(w.bodyWeightKg, 20, 500) }),
    exercises: array(w.exercises, 60).map((e) => ({
      id: memberId(e.id),
      name: text(e.name, 140),
      repsOrSec: text(e.repsOrSec, 100),
      rpe: number(e.rpe, 0, 10),
      ...(e.sets==null?{}:{sets:integer(e.sets,1,100)}),
      ...(e.reps==null?{}:{reps:integer(e.reps,1,1000)}),
      ...(e.loadKg==null?{}:{loadKg:number(e.loadKg,0,1000)}),
    })),
  }));
  const measurements = array(input.measurements, 1000).map((m) => ({
    id: memberId(m.id),
    date: dated(m.date),
    weightKg: number(m.weightKg, 20, 500),
    ...Object.fromEntries(
      ['waistCm', 'chestCm', 'armCm']
        .filter((k) => m[k] != null)
        .map((k) => [k, number(m[k], 1, 400)])
    ),
  }));
  const photos = array(input.photos, 100).map((p) => {
    const path = p.storagePath;
    if (
      typeof path !== 'string' ||
      !path.startsWith(`private-progress/${uid}/`) ||
      !/^[a-zA-Z0-9_-]+\.jpg$/.test(path.split('/').at(-1)) ||
      path.split('/').length !== 3
    )
      throw new Error('Invalid private photo path');
    return {
      id: memberId(p.id),
      date: dated(p.date),
      storagePath: path,
      downloadUrl: '',
      caption: optional(p.caption, 500),
      category: choice(p.category, ['front', 'side', 'back', 'form']),
      weightKg: number(p.weightKg, 20, 500),
    };
  });
  for (const list of [workouts, measurements, photos])
    if (new Set(list.map((v) => v.id)).size !== list.length)
      throw new Error('Invalid duplicate member record');
  const clean = { profile, workouts, measurements, photos };
  if (Buffer.byteLength(JSON.stringify(clean)) > 700000)
    throw new Error(
      'Invalid member data size; export/archive old entries first'
    );
  return clean;
}
export function memberGamification(data, today) {
  const logs = data.workouts.filter((w) => w.completed && w.date <= today),
    days = [...new Set(logs.map((w) => w.date))].sort();
  const before = (d) =>
    new Date(Date.parse(d + 'T00:00:00Z') - 86400000)
      .toISOString()
      .slice(0, 10);
  let best = 0,
    run = 0,
    last = '';
  for (const d of days) {
    run = last === before(d) ? run + 1 : 1;
    best = Math.max(best, run);
    last = d;
  }
  let cursor = days.includes(today) ? today : before(today),
    current = 0;
  while (days.includes(cursor)) {
    current++;
    cursor = before(cursor);
  }
  const trainedToday = days.includes(today),
    xp =
      logs.length * 100 +
      logs.reduce((n, w) => n + w.exercises.length * 15, 0) +
      data.measurements.length * 25 +
      Math.floor(best / 3) * 50 +
      (trainedToday ? 40 : 0);
  return {
    totalXp: xp,
    completedWorkouts: logs.length,
    currentStreak: current,
    bestStreak: best,
    lastWorkoutDate: days.at(-1) || null,
    milestones: [3, 5, 7, 14, 30].filter((n) => best >= n),
    source: 'self-reported-saved-logs',
    rewardPoints: 0,
  };
}
export function eligibleMemberNotices(
  notices,
  uid,
  state,
  challenges,
  today,
  now
) {
  const stats = memberGamification(state, today);
  return notices.filter((n) => {
    if (
      !n.enabled ||
      n.startsAt > today ||
      n.endsAt < today ||
      !['all', uid].includes(n.audienceUid)
    )
      return false;
    if (n.trigger === 'no-workout') return stats.completedWorkouts === 0;
    if (n.trigger === 'inactive')
      return (
        !!stats.lastWorkoutDate &&
        (Date.parse(today) - Date.parse(stats.lastWorkoutDate)) / 86400000 >=
          n.inactiveDays
      );
    if (n.trigger === 'milestone') return stats.milestones.length > 0;
    if (n.trigger === 'challenge')
      return challenges.some(
        (c) => c.creator !== uid && c.members.includes(uid) && c.endsAt > now
      );
    if (n.trigger === 'partner-gift') return n.audienceUid === uid && !!n.terms;
    return true;
  });
}
