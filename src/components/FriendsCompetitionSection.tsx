import {FriendInvitations} from './FriendInvitations';
import {FriendMessages} from './FriendMessages';
import { useMemo, useState } from 'react';
import { Flame, Send, Trash2, Trophy, UserPlus, Users } from 'lucide-react';
import { useI18n } from '../i18n';
import { FriendCompetitor } from '../services/socialRewardsStore';
import { AppUser, Locale } from '../types/calcomp';

interface FriendsCompetitionSectionProps {
  demo?:boolean;
  user: AppUser | null;
  userWeeklyWorkouts: number;
  userStreakDays: number;
  friends: FriendCompetitor[];
  onAddFriend: (name: string, email: string) => void;
  onRemoveFriend: (id: string) => void;
  onNudgeFriend: (id: string) => void;
  onOpenAuth: () => void;
}

const COMP_COPY: Record<
  Locale,
  {
    heading: string;
    subheading: string;
    youLabel: string;
    challengeTitle: string;
    challengeGoal: string;
    addTitle: string;
    namePlaceholder: string;
    emailPlaceholder: string;
    addBtn: string;
    loginGate: string;
    nudgeBtn: string;
    nudgedTag: string;
    colRank: string;
    colAthlete: string;
    colWorkouts: string;
    colStreak: string;
    colAction: string;
    removeAria: string;
    workoutsUnit: string;
    streakUnit: string;
  }
> = {
  en: {
    heading: 'Friends & weekly competition',
    subheading:
      'Add friends to compete on completed 15-minute workouts and daily consistency streaks.',
    youLabel: 'You',
    challengeTitle: 'Weekly challenge: 5 × 15 min',
    challengeGoal: 'Complete 5 sessions before Sunday to hold the top spot.',
    addTitle: 'Add a friend',
    namePlaceholder: 'Friend name',
    emailPlaceholder: 'friend@example.com',
    addBtn: 'Add friend',
    loginGate: 'Sign in to save friends & appear on the board',
    nudgeBtn: 'Challenge',
    nudgedTag: 'Sent',
    colRank: '#',
    colAthlete: 'Athlete',
    colWorkouts: 'This week',
    colStreak: 'Streak',
    colAction: 'Action',
    removeAria: 'Remove friend',
    workoutsUnit: 'sessions',
    streakUnit: 'd',
  },
  sv: {
    heading: 'Vänner & veckotävling',
    subheading:
      'Lägg till vänner och tävla i genomförda 15-minuters pass och träningssviter varje vecka.',
    youLabel: 'Du',
    challengeTitle: 'Veckans utmaning: 5 × 15 min',
    challengeGoal: 'Klara 5 pass före söndag för att ta förstaplatsen.',
    addTitle: 'Lägg till vän',
    namePlaceholder: 'Vännens namn',
    emailPlaceholder: 'van@exempel.se',
    addBtn: 'Lägg till',
    loginGate: 'Logga in för att lägga till vänner',
    nudgeBtn: 'Utmana',
    nudgedTag: 'Skickad',
    colRank: '#',
    colAthlete: 'Medlem',
    colWorkouts: 'Denna vecka',
    colStreak: 'Svit',
    colAction: 'Åtgärd',
    removeAria: 'Ta bort vän',
    workoutsUnit: 'pass',
    streakUnit: 'd',
  },
  fr: {
    heading: 'Amis & défi hebdomadaire',
    subheading:
      'Ajoutez des amis pour vous mesurer sur vos séances de 15 minutes et vos séries.',
    youLabel: 'Vous',
    challengeTitle: 'Défi de la semaine : 5 × 15 min',
    challengeGoal: 'Terminez 5 séances avant dimanche pour prendre la tête.',
    addTitle: 'Ajouter un ami',
    namePlaceholder: 'Nom',
    emailPlaceholder: 'ami@exemple.fr',
    addBtn: 'Ajouter',
    loginGate: 'Connectez-vous pour ajouter des amis',
    nudgeBtn: 'Défier',
    nudgedTag: 'Envoyé',
    colRank: '#',
    colAthlete: 'Athlète',
    colWorkouts: 'Semaine',
    colStreak: 'Série',
    colAction: 'Action',
    removeAria: 'Supprimer',
    workoutsUnit: 'séances',
    streakUnit: 'j',
  },
  de: {
    heading: 'Freunde & Wochenwettbewerb',
    subheading:
      'Füge Freunde hinzu und tritt jede Woche bei 15-Minuten-Workouts und Serien gegeneinander an.',
    youLabel: 'Du',
    challengeTitle: 'Wochenziel: 5 × 15 Min',
    challengeGoal: 'Schaffe 5 Einheiten vor Sonntag für Platz 1.',
    addTitle: 'Freund hinzufügen',
    namePlaceholder: 'Name',
    emailPlaceholder: 'freund@beispiel.de',
    addBtn: 'Hinzufügen',
    loginGate: 'Anmelden, um Freunde hinzuzufügen',
    nudgeBtn: 'Herausfordern',
    nudgedTag: 'Gesendet',
    colRank: '#',
    colAthlete: 'Athlet',
    colWorkouts: 'Diese Woche',
    colStreak: 'Serie',
    colAction: 'Aktion',
    removeAria: 'Entfernen',
    workoutsUnit: 'Einheiten',
    streakUnit: 'T',
  },
};

export function FriendsCompetitionSection({
  demo=false,
  user,
  userWeeklyWorkouts,
  userStreakDays,
  friends,
  onAddFriend,
  onRemoveFriend,
  onNudgeFriend,
  onOpenAuth,
}: FriendsCompetitionSectionProps) {
  const { locale } = useI18n();
  const copy = COMP_COPY[locale];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const leaderboard = useMemo(() => {
    const entries = [
      {
        id: '__you__',
        name: user?.displayName
          ? `${user.displayName} (${copy.youLabel})`
          : copy.youLabel,
        email: user?.email ?? '',
        weeklyWorkouts: userWeeklyWorkouts,
        streakDays: userStreakDays,
        isYou: true,
        lastNudgedAt: undefined as string | undefined,
      },
      ...friends.map((f) => ({
        id: f.id,
        name: f.name,
        email: f.email,
        weeklyWorkouts: f.weeklyWorkouts,
        streakDays: f.streakDays,
        isYou: false,
        lastNudgedAt: f.lastNudgedAt,
      })),
    ];

    return entries.sort((a, b) => {
      if (b.weeklyWorkouts !== a.weeklyWorkouts) {
        return b.weeklyWorkouts - a.weeklyWorkouts;
      }
      return b.streakDays - a.streakDays;
    });
  }, [friends, user, userWeeklyWorkouts, userStreakDays, copy.youLabel]);

  const yourRank = leaderboard.findIndex((e) => e.isYou) + 1;
  const userPct = Math.min(100, Math.round((userWeeklyWorkouts / 5) * 100));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.includes('@')) return;
    onAddFriend(name.trim(), email.trim().toLowerCase());
    setName('');
    setEmail('');
  }

  if(!demo)return <section id="vanner" className="scroll-mt-48"><div id="friend-messages" className="scroll-mt-48">{user?.authSource==='firebase'&&<div className="grid items-start gap-4 xl:grid-cols-2 mx-auto max-w-6xl p-4 sm:p-6"><FriendInvitations/><FriendMessages/></div>}</div></section>;
  return (
    <section
      id="vanner"
      className="scroll-mt-48 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/45 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              <Trophy
                className="h-6 w-6 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <span>{copy.heading}</span>
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
              {copy.subheading}
              <br />
              <strong>
                Local demo leaderboard — these are sample/manual competitors,
                not real verified results. Use Community for invitation-based
                challenges.
              </strong>
            </p>
          </div>
          <div className="font-mono-num text-sm font-bold text-[var(--accent-primary)]">
            Rank #{yourRank} / {leaderboard.length}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Weekly challenge + Add Friend */}
          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <p className="text-xs font-semibold text-[var(--accent-primary)]">
                {copy.challengeTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {copy.challengeGoal}
              </p>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-xs font-mono-num">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {userWeeklyWorkouts} / 5 {copy.workoutsUnit}
                  </span>
                  <span className="text-[var(--accent-success)] font-bold">
                    {userPct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                    style={{ width: `${userPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
                <UserPlus
                  className="h-4 w-4 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>{copy.addTitle}</span>
              </h3>
              {user ? (
                <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={copy.emailPlaceholder}
                    className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.addBtn}</span>
                  </button>
                </form>
              ) : (
                <div className="mt-3 space-y-3">
                  <p className="text-xs text-[var(--text-secondary)]">
                    {copy.loginGate}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    {copy.loginGate}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard Table */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-8">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-xs text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">{copy.colRank}</th>
                  <th className="px-4 py-3 font-semibold">{copy.colAthlete}</th>
                  <th className="px-4 py-3 font-semibold">
                    {copy.colWorkouts}
                  </th>
                  <th className="px-4 py-3 font-semibold">{copy.colStreak}</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    {copy.colAction}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {leaderboard.map((entry, idx) => {
                  const pct = Math.min(
                    100,
                    Math.round((entry.weeklyWorkouts / 5) * 100)
                  );
                  const nudged = Boolean(entry.lastNudgedAt);
                  return (
                    <tr
                      key={entry.id}
                      className={
                        entry.isYou ? 'bg-[var(--accent-soft)]/55' : ''
                      }
                    >
                      <td className="px-4 py-3.5 font-mono-num text-xs font-bold text-[var(--text-primary)]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {entry.name}
                        </p>
                        <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className={`h-full rounded-full ${
                              entry.isYou
                                ? 'bg-[var(--accent-primary)]'
                                : 'bg-[var(--accent-success)]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs font-bold text-[var(--text-primary)]">
                        {entry.weeklyWorkouts} {copy.workoutsUnit}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1">
                          <Flame
                            className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                            aria-hidden="true"
                          />
                          <span>
                            {entry.streakDays}
                            {copy.streakUnit}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {!entry.isYou && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onNudgeFriend(entry.id)}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                            >
                              <Send
                                className="h-3 w-3 text-[var(--accent-primary)]"
                                aria-hidden="true"
                              />
                              <span>
                                {nudged ? copy.nudgedTag : copy.nudgeBtn}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveFriend(entry.id)}
                              aria-label={copy.removeAria}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-warning)] cursor-pointer"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
