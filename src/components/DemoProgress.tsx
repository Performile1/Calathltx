import { useState } from 'react';
import { WorkoutCalendar } from './WorkoutCalendar';
import { GamificationSection } from './GamificationSection';
import { ProgressionDashboard } from './ProgressionDashboard';
import { FriendsCompetitionSection } from './FriendsCompetitionSection';
import { useI18n } from '../i18n';
import { DEFAULT_PROFILE } from '../services/localStore';
import {
  computeGamification,
  getTodayIso,
} from '../services/gamificationStore';
import {
  sampleFriends,
  sampleMeasurements,
  sampleMember,
} from '../utils/demoProgress';
import { offsetDay } from '../utils/workoutCalendar';
import type {
  BodyMeasurement,
  ProgressPhoto,
  UserPlan,
  WorkoutLog,
} from '../types/calcomp';
import type { DailyReminderState } from '../hooks/useDailyReminder';

export function DemoProgress({
  plan,
  workouts,
  onLogWorkout,
  onDeleteWorkout,
}: {
  plan: UserPlan;
  workouts: WorkoutLog[];
  onLogWorkout: (entry: Omit<WorkoutLog, 'id'>) => void;
  onDeleteWorkout: (id: string) => void;
}) {
  const { locale } = useI18n();
  const [measurements, setMeasurements] =
    useState<BodyMeasurement[]>(sampleMeasurements);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [friends, setFriends] = useState(sampleFriends);
  const [profile, setProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    injuries: [],
  }));
  const [reminderSettings, setReminderSettings] = useState({
    enabled: false,
    reminderTime: '18:00',
  });
  const [notice, setNotice] = useState('');
  const summary = computeGamification(
    workouts,
    measurements.length,
    friends.length
  );
  const reminder: DailyReminderState = {
    settings: reminderSettings,
    permission: 'default',
    trainedToday: summary.trainedToday,
    bannerVisible: false,
    testFeedback: notice || null,
    enableOrToggle: async () => {
      setReminderSettings((s) => ({ ...s, enabled: !s.enabled }));
      setNotice(
        'Demo reminder setting changed only in memory. No browser permission requested and no notification scheduled.'
      );
    },
    setReminderTime: (reminderTime) =>
      setReminderSettings((s) => ({ ...s, reminderTime })),
    sendTestNow: async () =>
      setNotice('Demo test alert preview only — no real notification sent.'),
    dismissBannerToday: () => {},
  };
  return (
    <div className="space-y-4" data-demo-progress>
      <aside
        className="experience-card border border-[var(--accent-primary)]"
        role="note"
      >
        <h2 className="text-xl font-bold">
          {plan === 'pro' ? 'Pro' : 'Basic'} progress demo — sample data
        </h2>
        <p>
          Calendar, achievements, measurements and friends below are isolated
          examples. Edits stay on this page and reset when you leave. Exports
          contain sample data only. Reminder controls never schedule
          notifications. Photos are previewed in memory only, never uploaded;
          use a non-private test image. Friend challenges only change the sample
          board and never contact anyone.
        </p>
        <p className="mt-2 text-sm">
          Basic includes calendar, achievements, reminders, weight/workout
          history and the sample board. Pro additionally previews measurements,
          trend charts, personal records, photo albums and sample exports.
        </p>
      </aside>
      <WorkoutCalendar
        demo
        workouts={workouts}
        onLogWorkout={onLogWorkout}
        onDeleteWorkout={onDeleteWorkout}
      />
      <GamificationSection
        summary={summary}
        reminder={reminder}
        showNotifControls
      />
      <ProgressionDashboard
              onLogWorkout={onLogWorkout}
        demo
        plan={plan}
        profile={profile}
        workouts={workouts}
        measurements={measurements}
        photos={photos}
        onAddMeasurement={(entry) => {
          setMeasurements((items) => [
            ...items,
            { ...entry, id: crypto.randomUUID() },
          ]);
          setProfile((p) => ({ ...p, weightKg: entry.weightKg }));
        }}
        onAddPhoto={(photo) => {
          if (photos.length >= 3) {
            setNotice(
              'Demo photo limit: 3 in-memory images. Remove one to try another.'
            );
            return false;
          }
          setPhotos((items) => [
            ...items,
            { ...photo, id: crypto.randomUUID() },
          ]);
          return true;
        }}
        onDeletePhoto={(id) =>
          setPhotos((items) => items.filter((p) => p.id !== id))
        }
        onDeleteWorkout={onDeleteWorkout}
        onUpgradeClick={() =>
          setNotice(
            'Demo only: choose the Pro link above to compare features. No account or subscription is changed.'
          )
        }
      />
      <FriendsCompetitionSection demo
        user={sampleMember(plan, locale)}
        userWeeklyWorkouts={
          workouts.filter(
            (w) =>
              w.completed &&
              w.date >= offsetDay(getTodayIso(), -6) &&
              w.date <= getTodayIso()
          ).length
        }
        userStreakDays={summary.currentStreak}
        friends={friends}
        onAddFriend={(name) =>
          setFriends((items) => [
            ...items,
            {
              id: crypto.randomUUID(),
              name,
              email: 'sample-added@example.invalid',
              weeklyWorkouts: 0,
              streakDays: 0,
              totalMinutes: 0,
            },
          ])
        }
        onRemoveFriend={(id) =>
          setFriends((items) => items.filter((f) => f.id !== id))
        }
        onNudgeFriend={(id) => {
          setFriends((items) =>
            items.map((f) =>
              f.id === id ? { ...f, lastNudgedAt: new Date().toISOString() } : f
            )
          );
          setNotice(
            'Sample challenge marked on the demo board only. Nobody was contacted.'
          );
        }}
        onOpenAuth={() =>
          setNotice('Exit the demo to sign in to your real account.')
        }
      />
      <p role="status" className="experience-card">
        {notice}
      </p>
    </div>
  );
}
