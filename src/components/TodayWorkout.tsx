import { useState } from 'react';
import { useI18n } from '../i18n';
import { ScheduledDay } from '../types/calcomp';
import { ShareAchievement } from './ShareAchievement';

export function TodayWorkout({
  day,
  onStart,
  weeklyCount,
}: {
  day: ScheduledDay;
  onStart: () => void;
  weeklyCount: number;
}) {
  const { t } = useI18n();
  const [readiness, setReadiness] = useState('ready');
  const [started, setStarted] = useState(false);
  const name = t.builder.days[day.dayKey];
  return (
    <section className="px-4 py-6" aria-labelledby="today-heading">
      <div className="experience-card mx-auto max-w-6xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[var(--accent-primary)]">
          Your daily focus
        </p>
        <h2 id="today-heading" className="font-display text-2xl font-bold">
          Today · {name?.title || '15-minute movement'}
        </h2>
        <label className="block">
          How do you feel?
          <select
            className="experience-input"
            value={readiness}
            onChange={(e) => {
              setReadiness(e.target.value);
              setStarted(false);
            }}
          >
            <option value="ready">Ready to train</option>
            <option value="tired">Tired — keep it easy</option>
            <option value="pain">Pain or feeling unwell — rest</option>
          </select>
        </label>
        <p>
          {readiness === 'pain'
            ? 'Rest instead of training through pain. Seek qualified advice for persistent or concerning symptoms.'
            : readiness === 'tired'
              ? 'Choose easier variations, reduce your effort, or take a rest day. Your schedule is not automatically changed.'
              : day.isRestDay
                ? 'Your plan has a recovery day. Rest counts as following the plan.'
                : 'One focused 15-minute session. Warm up, use controlled form and stop if it hurts.'}
        </p>
        <button
          type="button"
          className="experience-button"
          disabled={readiness === 'pain' || day.isRestDay}
          onClick={() => {
            setStarted(true);
            onStart();
          }}
        >
          Start today’s workout
        </button>
        {started && <p role="status">Your workout timer has started below.</p>}
        {weeklyCount > 0 && (
          <ShareAchievement
            text={`I completed ${weeklyCount} calathltx workouts this week. Join me for 15 minutes!`}
            label="Share my progress"
          />
        )}
        <p className="text-sm">
          <a href="/?mode=site#blogg" className="underline">
            Read about food, sleep & recovery
          </a>
        </p>
      </div>
    </section>
  );
}
