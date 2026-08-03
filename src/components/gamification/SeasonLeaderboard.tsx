import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, Crown } from 'lucide-react';
import { useGamification } from '@/hooks/useGamification';
import { tierForLevel } from '@/lib/gamification';
import { cn } from '@/lib/utils';

const rankStyle = (rank: number) => {
  if (rank === 1) return 'text-yellow-500';
  if (rank === 2) return 'text-slate-400';
  if (rank === 3) return 'text-amber-600';
  return 'text-muted-foreground';
};

export const SeasonLeaderboard = () => {
  const { leaderboard, leaderboardLoading, season } = useGamification();

  return (
    <GlassCard className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold">
          <Trophy className="h-5 w-5 text-yellow-500" />
          Season Leaderboard
        </h3>
        {season && (
          <span className="text-xs text-muted-foreground">{season.name}</span>
        )}
      </div>

      {leaderboardLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map(i => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : leaderboard.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No season points yet — complete a task to claim the top spot.
        </p>
      ) : (
        <ul className="space-y-2">
          {leaderboard.map((row, i) => {
            const tier = tierForLevel(row.level || 1);
            return (
              <motion.li
                key={row.user_id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2',
                  row.is_me ? 'bg-primary/10 ring-1 ring-primary/30' : 'bg-muted/40'
                )}
              >
                <span className={cn('w-6 text-center text-sm font-bold', rankStyle(Number(row.rank)))}>
                  {Number(row.rank) === 1 ? <Crown className="mx-auto h-4 w-4" /> : Number(row.rank)}
                </span>
                <Avatar className="h-8 w-8">
                  <AvatarImage src={row.avatar_url ?? undefined} alt={row.username} />
                  <AvatarFallback className="text-xs">
                    {row.username?.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {row.username} {row.is_me && <span className="text-xs text-primary">(you)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tier.icon} {tier.name} · Lv {row.level}
                  </p>
                </div>
                <span className="text-sm font-semibold text-primary">{row.xp} XP</span>
              </motion.li>
            );
          })}
        </ul>
      )}
    </GlassCard>
  );
};
