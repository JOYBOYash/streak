export type ChallengeBadgeTierId =
  | 'novice'
  | 'cruiser'
  | 'breaker'
  | 'pro'
  | 'legend';

export type ChallengeBadgeTier = {
  id: ChallengeBadgeTierId;
  name: string;
  tag: string;
  minDays: number;
  subtitle: string;
  accent: string;
  accentLight: string;
  accentDark: string;
  rim: string;
  glow: string;
};

/**
 * Escalating collectible badge & stamp tiers earned across the 21-day
 * Outlast Jan 12 challenge. Each badge upgrades both the unlock celebration
 * and the visual stamp printed on shared selfie check-in cards.
 */
export const CHALLENGE_BADGES: ChallengeBadgeTier[] = [
  {
    id: 'novice',
    name: 'Novice',
    tag: '#FIRSTSPARK',
    minDays: 1,
    subtitle: 'Week 1 · You started showing up.',
    accent: '#D9864C',
    accentLight: '#FFB67E',
    accentDark: '#7A3D16',
    rim: '#FFD2AF',
    glow: 'rgba(217, 134, 76, 0.38)',
  },
  {
    id: 'cruiser',
    name: 'Cruiser',
    tag: '#LOCKEDIN',
    minDays: 7,
    subtitle: 'Week 2 · One full week unbroken.',
    accent: '#CBD5E1',
    accentLight: '#F8FAFC',
    accentDark: '#475569',
    rim: '#FFFFFF',
    glow: 'rgba(203, 213, 225, 0.34)',
  },
  {
    id: 'breaker',
    name: 'Wall Breaker',
    tag: '#OUTLASTEDJAN12',
    minDays: 12,
    subtitle: "Quitter's Day · You broke the wall.",
    accent: '#FF6B1A',
    accentLight: '#FFD166',
    accentDark: '#9A2E06',
    rim: '#FFE299',
    glow: 'rgba(255, 107, 26, 0.5)',
  },
  {
    id: 'pro',
    name: 'Pro',
    tag: '#CRUSHINGTHESTREAK',
    minDays: 14,
    subtitle: 'Week 3 · Unstoppable daily momentum.',
    accent: '#F5B82E',
    accentLight: '#FFF099',
    accentDark: '#8F5B04',
    rim: '#FFF5B8',
    glow: 'rgba(245, 184, 46, 0.45)',
  },
  {
    id: 'legend',
    name: 'Legend',
    tag: '#CHALLENGESMASHER',
    minDays: 21,
    subtitle: '21 / 21 · Habit locked in for life.',
    accent: '#FF6B1A',
    accentLight: '#FFFFFF',
    accentDark: '#262626',
    rim: '#FFB838',
    glow: 'rgba(255, 140, 50, 0.58)',
  },
];

export function currentBadgeTier(checkedCount: number): ChallengeBadgeTier {
  let picked = CHALLENGE_BADGES[0];
  for (const tier of CHALLENGE_BADGES) {
    if (checkedCount >= tier.minDays) {
      picked = tier;
    }
  }
  return picked;
}

export function nextBadgeTier(checkedCount: number): ChallengeBadgeTier | null {
  return CHALLENGE_BADGES.find((tier) => checkedCount < tier.minDays) ?? null;
}

export function unlockedBadgeTiers(checkedCount: number): ChallengeBadgeTier[] {
  return CHALLENGE_BADGES.filter((tier) => checkedCount >= tier.minDays);
}

/** Returns a badge only if logging increased the user across a new tier threshold. */
export function newlyUnlockedBadge(
  prevCount: number,
  nextCount: number,
): ChallengeBadgeTier | null {
  const newly = CHALLENGE_BADGES.filter(
    (tier) => prevCount < tier.minDays && nextCount >= tier.minDays,
  );
  return newly.length > 0 ? newly[newly.length - 1] : null;
}
