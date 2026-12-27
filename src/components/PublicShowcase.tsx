import { ProgressShowcase } from './ProgressShowcase';
import { useI18n } from '../i18n';
export function PublicShowcase() {
  const { locale } = useI18n();
  const sv = locale === 'sv';
  return (
    <section
      id="app-showcase"
      className="mx-auto max-w-6xl space-y-5 px-4 py-12"
    >
      <h2 className="text-3xl font-bold">
        {sv ? 'En titt in i appen' : 'A look inside the app'}
      </h2>
      <p>
        {sv
          ? 'Exempelvisning — inte dina träningsresultat. Logga in för din egen plan, framsteg och påminnelser.'
          : 'Illustrative preview — not your workout results. Sign in for your own plan, progress and reminders.'}
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          [
            sv ? 'Din dagliga plan' : 'Your daily plan',
            '15:00',
            sv
              ? 'Uppvärmning · träning · återhämtning'
              : 'Warm up · train · recover',
          ],
          [
            sv ? 'Följ dina framsteg' : 'Track your progress',
            '4 / 5',
            sv
              ? 'Exempel: veckomål, personbästa och träningslogg'
              : 'Example: weekly goals, personal records and workout log',
          ],
          [
            sv ? 'Hitta din rutin' : 'Build your routine',
            'XP +',
            sv
              ? 'Milstolpar, sviter och valfria påminnelser'
              : 'Milestones, streaks and optional reminders',
          ],
        ].map(([title, value, body]) => (
          <article key={title} className="experience-card">
            <p className="text-xs uppercase">
              {sv ? 'Appförhandsvisning' : 'App preview'}
            </p>
            <h3 className="my-2 text-lg font-bold">{title}</h3>
            <p className="my-4 text-4xl font-bold text-[var(--accent-primary)]">
              {value}
            </p>
            <p>{body}</p>
          </article>
        ))}
      </div>
      <div
        className="mx-auto max-w-sm rounded-[2rem] border-8 border-slate-800 bg-[var(--bg-surface)] p-5 shadow-xl"
        aria-label={
          sv
            ? 'Illustrerad appskärm — exempeldata'
            : 'Illustrative app screen — sample data'
        }
      >
        <div className="flex justify-between text-xs">
          <span>calathltx</span>
          <span>{sv ? 'EXEMPEL' : 'SAMPLE'}</span>
        </div>
        <h3 className="my-4 text-xl font-bold">
          {sv ? 'Redo för 15 minuter?' : 'Ready for 15 minutes?'}
        </h3>
        <div className="rounded-2xl bg-[var(--accent-soft)] p-6 text-center">
          <p className="text-xs">{sv ? 'Din timer' : 'Your timer'}</p>
          <p className="my-3 font-mono text-5xl font-bold">15:00</p>
          <p className="text-sm">40s / 20s · Circle / EMOM</p>
        </div>
        <p className="mt-4 text-sm">
          {sv ? 'Veckomål — exempel' : 'Weekly goal — sample'} · 2 / 4
        </p>
        <div className="my-2 h-2 rounded bg-slate-200">
          <div className="h-2 w-1/2 rounded bg-[var(--accent-primary)]" />
        </div>
        <div className="mt-5 flex justify-between border-t pt-3 text-xs">
          <span>{sv ? 'Träna' : 'Train'}</span>
          <span>{sv ? 'Övningar' : 'Exercises'}</span>
          <span>{sv ? 'Framsteg' : 'Progress'}</span>
        </div>
      </div>
      <ProgressShowcase />
      <p className="text-sm">
        {sv
          ? 'Jämför gäst, Basic och Pro utan konto:'
          : 'Compare guest, Basic and Pro without an account:'}
      </p>
      <div className="flex flex-wrap gap-3">
        {['guest', 'basic', 'pro'].map((mode) => (
          <a className="experience-button" href={`/?demo=${mode}`} key={mode}>
            {mode === 'guest'
              ? sv
                ? 'Gästdemo'
                : 'Guest demo'
              : `${mode === 'pro' ? 'Pro' : 'Basic'} demo`}
          </a>
        ))}
      </div>
      <p className="text-xs">
        {sv
          ? 'Demo är en isolerad exempelvy. Den ger ingen inloggning, betalstatus eller tillgång till delade tjänster.'
          : 'Demos are isolated sample views. They grant no account, paid entitlement or shared-service access.'}
      </p>
    </section>
  );
}
