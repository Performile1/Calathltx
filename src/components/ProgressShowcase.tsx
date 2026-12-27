import { useI18n } from '../i18n';
import { workoutMonthDays } from '../utils/workoutCalendar';

const COPY = {
  en: {
    title: 'See what your member dashboard includes',
    note: 'Illustrative sample — not your results. The live calendar, reminders, progress forms and friends tools are inside signed-in accounts. Try them safely in the member demos.',
    calendar: 'Workout calendar',
    month: 'Sample month',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    milestones: 'Consecutive-day milestones',
    calendarNote:
      'Automatic workout marks, manual entries and day-by-day history.',
    achievements: 'Streaks, XP & achievements',
    achievementNote:
      'Watch milestones unlock as you log completed workouts. Rest and recovery still matter.',
    reminder: 'Optional daily reminders',
    reminderNote:
      'Choose a time and receive a gentle workout check-in. No notifications are scheduled by this showcase.',
    progression: 'Progression log & insights',
    progressionNote:
      'Basic: weight and workout history. Pro: measurements, charts, personal records, photos and exports.',
    photos: 'Progress photos & before/after',
    photoNote: 'Pro photo albums with captions, dates and comparison history.',
    friends: 'Friends & weekly competition',
    friendsNote:
      'Explore a sample leaderboard in the demos. Real invitation challenges require activated shared services.',
    basic: 'Try Basic dashboard',
    pro: 'Try Pro dashboard',
    sample: 'SAMPLE DATA',
    weight: 'Illustrative weight trend — not a promised result',
    empty: 'No real member information is shown.',
  },
  sv: {
    title: 'Se vad din medlemssida innehåller',
    note: 'Illustrerat exempel — inte dina resultat. Kalender, påminnelser, framstegsformulär och vänverktyg finns för inloggade. Prova dem tryggt i medlemsdemona.',
    calendar: 'Träningskalender',
    month: 'Exempelmånad',
    days: ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'],
    milestones: 'Milstolpar för dagar i rad',
    calendarNote:
      'Automatiska passmarkeringar, manuella poster och historik dag för dag.',
    achievements: 'Sviter, XP & utmärkelser',
    achievementNote:
      'Se milstolpar låsas upp när du loggar genomförda pass. Vila och återhämtning är också viktiga.',
    reminder: 'Valfria dagliga påminnelser',
    reminderNote:
      'Välj en tid för en vänlig träningsfråga. Den här visningen schemalägger inga notiser.',
    progression: 'Progressionslogg & statistik',
    progressionNote:
      'Basic: vikt- och träningshistorik. Pro: mått, grafer, personbästa, foton och export.',
    photos: 'Progressfoton & före/efter',
    photoNote: 'Pro-fotoalbum med bildtexter, datum och jämförelsehistorik.',
    friends: 'Vänner & veckotävling',
    friendsNote:
      'Utforska en exempeltopplista i demona. Riktiga inbjudningsutmaningar kräver aktiverade delade tjänster.',
    basic: 'Prova Basic-medlemssidan',
    pro: 'Prova Pro-medlemssidan',
    sample: 'EXEMPELDATA',
    weight: 'Illustrerad vikttrend — inte ett utlovat resultat',
    empty: 'Ingen riktig medlemsinformation visas.',
  },
};
export function ProgressShowcase() {
  const { locale } = useI18n();
  const copy = COPY[locale === 'sv' ? 'sv' : 'en'];
  // Fixed illustration dates prevent this public card from reading real logs.
  const days = workoutMonthDays(2026, 11).filter((d) => d.inMonth);
  const marked = new Set([3, 4, 5, 6, 7, 15, 18, 22, 25]);
  return (
    <section
      className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6"
      aria-labelledby="progress-showcase-heading"
      data-progress-showcase
    >
      <p className="text-xs font-bold tracking-widest text-[var(--accent-primary)]">
        {copy.sample}
      </p>
      <h3 id="progress-showcase-heading" className="text-2xl font-bold">
        {copy.title}
      </h3>
      <p className="text-sm">{copy.note}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="experience-card space-y-3">
          <h4 className="font-bold">{copy.calendar}</h4>
          <p className="text-xs">{copy.month}</p>
          <div
            className="grid grid-cols-7 gap-1 text-center text-xs"
            aria-hidden="true"
          >
            {copy.days.map((d) => (
              <span key={d}>{d}</span>
            ))}
            <span />
            {days.map((d) => {
              const day = Number(d.date.slice(8));
              return (
                <span
                  key={d.date}
                  className={`min-h-9 rounded-lg p-2 ${marked.has(day) ? 'bg-emerald-100 text-emerald-950' : 'bg-[var(--bg-subtle)]'}`}
                >
                  {day}
                  {marked.has(day) ? ' ✓' : ''}
                </span>
              );
            })}
          </div>
          <p className="text-sm">{copy.calendarNote}</p>
          <p className="text-xs font-semibold">{copy.milestones}</p>
          <div className="flex flex-wrap gap-2">
            {[3, 5, 7, 14, 30].map((n) => (
              <span className="rounded-full border px-3 py-1 text-xs" key={n}>
                {n <= 5 ? '★' : '☆'} {n}
              </span>
            ))}
          </div>
        </article>
        <article className="experience-card space-y-3">
          <h4 className="font-bold">{copy.achievements}</h4>
          <p className="text-3xl font-bold text-[var(--accent-primary)]">
            675 XP <span className="text-xs">{copy.sample}</span>
          </p>
          <div
            className="h-3 rounded-full bg-[var(--bg-subtle)]"
            aria-hidden="true"
          >
            <div className="h-3 w-3/4 rounded-full bg-[var(--accent-primary)]" />
          </div>
          <p className="text-sm">{copy.achievementNote}</p>
          <h4 className="pt-3 font-bold">{copy.reminder}</h4>
          <p className="text-sm">{copy.reminderNote}</p>
          <p className="rounded-xl bg-[var(--bg-subtle)] p-3 text-sm">
            18:00 ·{' '}
            {locale === 'sv'
              ? 'Har du loggat ditt träningspass?'
              : 'Have you logged your workout?'}
          </p>
        </article>
        <article className="experience-card space-y-3">
          <h4 className="font-bold">{copy.progression}</h4>
          <p className="text-sm">{copy.progressionNote}</p>
          <svg
            viewBox="0 0 300 100"
            role="img"
            aria-label={copy.weight}
            className="h-24 w-full"
          >
            <path
              d="M10 20 L75 35 L145 30 L215 60 L290 70"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path d="M10 90 H290" stroke="currentColor" opacity="0.3" />
          </svg>
          <p className="text-xs">{copy.weight}</p>
          <h4 className="font-bold">{copy.photos}</h4>
          <p className="text-sm">{copy.photoNote}</p>
        </article>
        <article className="experience-card space-y-3">
          <h4 className="font-bold">{copy.friends}</h4>
          <p className="text-sm">{copy.friendsNote}</p>
          <ol className="space-y-2">
            {['Sample Alex', 'Sample Sam', 'Sample Robin'].map((name, i) => (
              <li
                className="flex justify-between rounded-lg bg-[var(--bg-subtle)] p-3 text-sm"
                key={name}
              >
                <span>
                  {i + 1}. {name}
                </span>
                <span>{5 - i} × 15 min</span>
              </li>
            ))}
          </ol>
          <p className="text-xs">{copy.empty}</p>
        </article>
      </div>
      <div className="flex flex-wrap gap-3">
        <a className="experience-button" href="/?demo=basic&tab=progress">
          {copy.basic}
        </a>
        <a
          className="experience-button secondary"
          href="/?demo=pro&tab=progress"
        >
          {copy.pro}
        </a>
      </div>
    </section>
  );
}
