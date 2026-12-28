import type { Challenge } from '../types/community';
import type { WorkoutLog } from '../types/calcomp';
import {
  completedWorkoutDays,
  dayNumber,
  STREAK_MILESTONES,
} from './workoutCalendar';
export const NOTIFICATION_IDEAS = [
  ['announcement', 'Announcement / new content'],
  ['no-workout', 'No workout logged yet'],
  ['inactive', 'A few days since your last workout'],
  ['challenge', 'Real active challenge update'],
  ['partner-gift', 'Partner gift — specific member and terms required'],
  ['milestone', 'Consecutive-day milestone'],
  ['new-content', 'New exercise or article'],
  ['offer-expiring', 'Partner offer expiring'],
  ['recovery', 'Planned rest / recovery encouragement'],
] as const;
export interface NoticeCampaign {
  id?: string;
  title: string;
  body: string;
  trigger: string;
  audienceUid: string;
  startsAt: string;
  endsAt: string;
  enabled: boolean;
  path: string;
  inactiveDays: number;
  terms: string;
}
export function visibleCampaigns(
  campaigns: NoticeCampaign[],
  uid: string,
  workouts: WorkoutLog[],
  challenges: Challenge[],
  bestStreak: number,
  today: string,
  now = Date.now()
) {
  const days = [...completedWorkoutDays(workouts, today)].sort();
  return campaigns.filter((n) => {
    if (
      !n.enabled ||
      n.startsAt > today ||
      n.endsAt < today ||
      !['all', uid].includes(n.audienceUid)
    )
      return false;
    if (n.trigger === 'no-workout') return days.length === 0;
    if (n.trigger === 'inactive')
      return (
        days.length > 0 &&
        dayNumber(today)! - dayNumber(days.at(-1)!)! >= n.inactiveDays
      );
    if (n.trigger === 'challenge')
      return challenges.some(
        (c) => c.creator !== uid && c.endsAt > now && c.members.includes(uid)
      );
    if (n.trigger === 'milestone')
      return STREAK_MILESTONES.some((target) => bestStreak >= target);
    if (n.trigger === 'partner-gift') return n.audienceUid === uid && !!n.terms;
    return true;
  });
}
