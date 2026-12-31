import { mealText, type MealTextKey } from '../i18n/meals';
import { useI18n } from '../i18n';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { mealInsights } from '../utils/mealInsights';
import type { Meal } from '../types/wellness';
export function MealNutritionCharts({
  meals,
  start,
  days,
}: {
  meals: Meal[];
  start: string;
  days: 7 | 30;
}) {
  const { locale, formatNumber, formatDate } = useI18n(),
    mt = (key: MealTextKey) => mealText(locale, key),
    data = mealInsights(meals, start, days);
  const labels = {
    protein: mt('Protein'),
    carbohydrate: mt('Carbohydrate'),
    fat: mt('Fat'),
  };
  const format = (v: number | null) => (v == null ? '—' : formatNumber(v, 1));
  return (
    <section className="space-y-4" aria-label={mt('Nutrition overview')}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-bold">{mt('Your logged eating')}</h3>
        <span className="text-xs text-[var(--text-muted)]">
          {data.start} – {data.end}
        </span>
      </div>
      <p className="text-sm text-[var(--text-secondary)]">
        {mt(
          'Only meals marked eaten count, scaled to your logged portions. Planned recipes are excluded. Blank days mean no log, not zero food. Estimates, not medical assessment.'
        )}
      </p>
      <p className="text-xs text-[var(--text-muted)]">
        {mt(
          'This overview reflects your current meal draft. Save changes below and wait for server confirmation to retain them between sessions.'
        )}
      </p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
          <p className="text-xs">{mt('Eaten meals / days')}</p>
          <p className="text-xl font-bold">
            {data.eatenCount} / {data.loggedDays}
          </p>
        </div>
        {(['kcal', 'protein', 'fibre'] as const).map((k) => (
          <div
            key={k}
            className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3"
          >
            <p className="text-xs">
              {k === 'kcal'
                ? mt('Energy, logged days')
                : k === 'protein'
                  ? mt('Protein')
                  : mt('Fibre')}
            </p>
            <p className="text-xl font-bold">
              {data.known[k].completeDays ? format(data.known[k].sum) : '—'}{' '}
              <span className="text-xs">{k === 'kcal' ? 'kcal' : 'g'}</span>
            </p>
            {data.known[k].missingDays > 0 && (
              <p className="text-xs text-[var(--accent-warning)]">
                {mt('Incomplete: ')}
                {data.known[k].missingDays} {mt('day(s) missing values')}
              </p>
            )}
          </div>
        ))}
      </div>
      {!data.eatenCount ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-5 text-sm">
          {mt(
            'No eaten meals logged in this period. Open a meal, set portions and mark it eaten to start your charts.'
          )}{' '}
          {data.plannedCount > 0 &&
            `${data.plannedCount} ${mt('planned meals available.')}`}
        </div>
      ) : (
        <div className="grid gap-5">
          <div className="min-w-0 rounded-xl border border-[var(--border-subtle)] p-3">
            <h4 className="font-semibold text-sm mb-3">
              {mt('Energy by logged day (kcal)')}
            </h4>
            <div className="h-52 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.daily} accessibilityLayer>
                  <CartesianGrid
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => formatDate(String(v))}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  />
                  <YAxis
                    width={42}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  />
                  <Tooltip
                    labelFormatter={(v) => formatDate(String(v))}
                    formatter={(v) => [
                      `${format(Number(v))} kcal`,
                      mt('Energy'),
                    ]}
                    contentStyle={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar
                    dataKey="kcal"
                    name={mt('Energy')}
                    fill="var(--accent-primary)"
                    maxBarSize={44}
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="min-w-0 rounded-xl border border-[var(--border-subtle)] p-3">
            <h4 className="font-semibold text-sm mb-3">
              {mt('Protein, carbohydrate and fat per day (g)')}
            </h4>
            <div className="h-60 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.daily} accessibilityLayer>
                  <CartesianGrid
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => formatDate(String(v))}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  />
                  <YAxis
                    width={38}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  />
                  <Tooltip
                    labelFormatter={(v) => formatDate(String(v))}
                    formatter={(v) => `${format(Number(v))} g`}
                    contentStyle={{
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Legend />
                  {(['protein', 'carbohydrate', 'fat'] as const).map((k, i) => (
                    <Line
                      key={k}
                      dataKey={k}
                      name={labels[k]}
                      stroke={
                        [
                          'var(--accent-success)',
                          'var(--accent-primary)',
                          '#5588cc',
                        ][i]
                      }
                      strokeDasharray={
                        i === 1 ? '6 3' : i === 2 ? '2 3' : undefined
                      }
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer underline">
          {mt('View nutrition data and missing values')}
        </summary>
        <div className="overflow-x-auto mt-3">
          <table className="min-w-full text-left text-xs">
            <caption className="text-left mb-2">
              {mt(
                'Self-reported meals. — = not logged or incomplete nutrients.'
              )}
            </caption>
            <thead>
              <tr>
                {[
                  mt('Date'),
                  mt('Meals'),
                  'kcal',
                  mt('Protein (g)'),
                  mt('Carbs (g)'),
                  mt('Fat (g)'),
                  mt('Fibre (g)'),
                ].map((l) => (
                  <th
                    scope="col"
                    className="pr-3 py-2 whitespace-nowrap"
                    key={l}
                  >
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.daily.map((d) => (
                <tr
                  key={d.date}
                  className="border-t border-[var(--border-subtle)]"
                >
                  <th
                    scope="row"
                    className="pr-3 py-2 whitespace-nowrap font-normal"
                  >
                    {formatDate(d.date)}
                  </th>
                  <td>{d.count || '—'}</td>
                  {(
                    ['kcal', 'protein', 'carbohydrate', 'fat', 'fibre'] as const
                  ).map((k) => (
                    <td key={k} className="pr-3">
                      {format(d[k])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
