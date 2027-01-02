// XP curve + tier system — must stay in sync with the DB functions
// public.level_xp_required / public.xp_to_reach_level / public.level_from_xp

/** XP required to move from `level` to `level + 1`. */
export const levelXpRequired = (level: number) => 100 + Math.max(level - 1, 0) * 50;

/** Cumulative XP needed to reach `level`. */
export const xpToReachLevel = (level: number) =>
  100 * (level - 1) + 25 * (level - 1) * (level - 2);

export const levelFromXp = (xp: number) => {
  let level = 1;
  const total = Math.max(xp || 0, 0);
  while (total >= xpToReachLevel(level + 1) && level < 500) level += 1;
  return level;
};

export interface Tier {
  name: string;
  minLevel: number;
  icon: string;
  /** tailwind gradient classes (tokens only) */
  gradient: string;
  ring: string;
  text: string;
}

export const TIERS: Tier[] = [
  { name: 'Bronze', minLevel: 1, icon: '🥉', gradient: 'from-amber-700/30 to-amber-500/20', ring: 'ring-amber-600/40', text: 'text-amber-600' },
  { name: 'Silver', minLevel: 5, icon: '🥈', gradient: 'from-slate-400/30 to-slate-200/20', ring: 'ring-slate-400/40', text: 'text-slate-400' },
  { name: 'Gold', minLevel: 10, icon: '🥇', gradient: 'from-yellow-500/30 to-amber-300/20', ring: 'ring-yellow-500/40', text: 'text-yellow-500' },
  { name: 'Platinum', minLevel: 20, icon: '💎', gradient: 'from-cyan-400/30 to-teal-200/20', ring: 'ring-cyan-400/40', text: 'text-cyan-400' },
  { name: 'Diamond', minLevel: 35, icon: '🔷', gradient: 'from-sky-500/30 to-indigo-300/20', ring: 'ring-sky-500/40', text: 'text-sky-400' },
  { name: 'Legend', minLevel: 50, icon: '👑', gradient: 'from-fuchsia-500/30 to-purple-400/20', ring: 'ring-fuchsia-500/40', text: 'text-fuchsia-400' },
];

export const tierForLevel = (level: number): Tier =>
  [...TIERS].reverse().find(t => level >= t.minLevel) ?? { name: 'Bronze', minLevel: 1, icon: '🥉', gradient: 'from-amber-700/30 to-amber-500/20', ring: 'ring-amber-600/40', text: 'text-amber-600' };

export const nextTierForLevel = (level: number): Tier | null =>
  TIERS.find(t => t.minLevel > level) ?? null;

/** Everything the UI needs derived from a raw total XP value. */
export const describeProgress = (totalXp: number) => {
  const xp = Math.max(totalXp || 0, 0);
  const level = levelFromXp(xp);
  const levelStart = xpToReachLevel(level);
  const needed = levelXpRequired(level);
  const into = xp - levelStart;
  return {
    level,
    xpIntoLevel: into,
    xpForNextLevel: needed,
    xpRemaining: Math.max(needed - into, 0),
    progress: Math.min(100, Math.max(0, (into / needed) * 100)),
    tier: tierForLevel(level),
    nextTier: nextTierForLevel(level),
  };
};

export const streakMultiplierLabel = (streak: number) => {
  const bonus = Math.min(streak, 15) * 2;
  return bonus > 0 ? `+${bonus} streak XP` : null;
};
