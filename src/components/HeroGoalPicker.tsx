import type { FunnelGoal, Locale } from '../types/calcomp';

export const HERO_GOALS = {
  en: {
    title: 'What is your goal?',
    subtitle: 'Build a routine that fits you.',
    goals: {
      recomp: 'Manage my weight',
      mobility: 'Loosen up & move better',
      strength: 'Get stronger',
      endurance: 'Improve my stamina',
    },
    note: 'Your choice is saved to your training profile. Weight changes also depend on food, recovery and individual factors; results are not guaranteed.',
  },
  sv: {
    title: 'Vad är ditt mål?',
    subtitle: 'Hitta en rutin som passar dig.',
    goals: {
      recomp: 'Hantera min vikt',
      mobility: 'Bli mjukare & rörligare',
      strength: 'Bli starkare',
      endurance: 'Förbättra min kondition',
    },
    note: 'Ditt val sparas i träningsprofilen. Viktförändring påverkas också av mat, återhämtning och individuella faktorer; resultat kan inte garanteras.',
  },
  fr: {
    title: 'Quel est votre objectif ?',
    subtitle: 'Trouvez une routine qui vous convient.',
    goals: {
      recomp: 'Gérer mon poids',
      mobility: 'Gagner en mobilité',
      strength: 'Devenir plus fort',
      endurance: 'Améliorer mon endurance',
    },
    note: 'Votre choix est enregistré dans votre profil. Le poids dépend aussi de l’alimentation, de la récupération et de facteurs individuels. Les résultats ne sont pas garantis.',
  },
  de: {
    title: 'Was ist dein Ziel?',
    subtitle: 'Finde eine Routine, die zu dir passt.',
    goals: {
      recomp: 'Mein Gewicht managen',
      mobility: 'Beweglicher werden',
      strength: 'Stärker werden',
      endurance: 'Ausdauer verbessern',
    },
    note: 'Deine Auswahl wird im Trainingsprofil gespeichert. Gewicht hängt auch von Ernährung, Erholung und individuellen Faktoren ab. Ergebnisse sind nicht garantiert.',
  },
};
export function HeroGoalPicker({
  locale,
  goal,
  onSelect,
}: {
  locale: Locale;
  goal: FunnelGoal;
  onSelect: (goal: FunnelGoal) => void;
}) {
  const copy = HERO_GOALS[locale];
  return (
    <fieldset className="mt-6 space-y-2">
      <legend className="text-xl font-bold">{copy.title}</legend>
      <p className="text-sm text-[var(--text-secondary)]">{copy.subtitle}</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {(Object.keys(copy.goals) as FunnelGoal[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={goal === id}
            onClick={() => onSelect(id)}
            className={`min-h-12 rounded-xl border px-3 py-2 text-left text-sm font-semibold ${goal === id ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'}`}
          >
            {copy.goals[id]}
          </button>
        ))}
      </div>
      <p className="text-xs text-[var(--text-secondary)]">{copy.note}</p>
    </fieldset>
  );
}
