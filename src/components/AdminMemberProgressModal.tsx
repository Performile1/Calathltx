import { X } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ADMIN_COPY } from '../data/adminI18n';
import { useI18n } from '../i18n';
import { MemberRecord } from '../types/calcomp';

interface AdminMemberProgressModalProps {
  member: MemberRecord | null;
  onClose: () => void;
}

export function AdminMemberProgressModal({
  member,
  onClose,
}: AdminMemberProgressModalProps) {
  const { locale, t, formatNumber } = useI18n();
  const copy = ADMIN_COPY[locale].admin.members;

  if (!member) return null;

  const latest = member.progress[member.progress.length - 1];
  const first = member.progress[0];
  const weightDelta = latest && first ? latest.weightKg - first.weightKg : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-progress-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] p-5">
          <div>
            <p className="text-xs font-semibold text-[var(--accent-primary)]">
              {copy.progressTitle}
            </p>
            <h2
              id="member-progress-title"
              className="mt-0.5 font-display text-xl font-bold text-[var(--text-primary)]"
            >
              {member.displayName}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {member.email} · {member.plan.toUpperCase()} · {member.status}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.cancelBtn}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-xs text-[var(--text-muted)]">{copy.colWorkouts}</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {member.totalWorkouts}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-xs text-[var(--text-muted)]">{copy.readinessLabel}</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--accent-success)]">
                {member.readinessScore}/100
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-xs text-[var(--text-muted)]">{copy.streakLabel}</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {member.currentStreakDays}d
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-xs text-[var(--text-muted)]">{copy.weightTrend}</p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--accent-primary)]">
                {weightDelta > 0 ? '+' : ''}
                {formatNumber(weightDelta, 1)} kg
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">
              {copy.injuriesLabel}:{' '}
            </span>
            {member.injuries.length === 0
              ? copy.none
              : member.injuries.map((inj) => t.builder.injuries[inj]).join(', ')}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
                {copy.weightTrend}
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={member.progress}>
                    <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis
                      domain={['dataMin - 1', 'dataMax + 1']}
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="weightKg"
                      name={copy.weightTrend}
                      stroke="var(--accent-primary)"
                      fill="var(--accent-primary)"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
                {copy.workoutTrend}
              </h3>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={member.progress}>
                    <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="workouts"
                      name={copy.workoutTrend}
                      fill="var(--accent-success)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
              {copy.strengthTrend}
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={member.progress}>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="pushups"
                    name={copy.pushupsLabel}
                    stroke="#D96B43"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="squats"
                    name={copy.squatsLabel}
                    stroke="#2F855A"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="plankSec"
                    name={copy.plankLabel}
                    stroke="#E09F3E"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
