import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { Progress } from '@/components/ui/progress';
import { Zap, TrendingUp } from 'lucide-react';
import { useGamification } from '@/hooks/useGamification';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export const XPProgressCard = () => {
  const {
    gamification,
    gamificationLoading,
    xpProgress,
    currentLevelXP,
    xpForNextLevel,
    xpRemaining,
    level,
    tier,
    nextTier,
    earnedBadges,
    seasonXp,
    season,
  } = useGamification();

  if (gamificationLoading) {
    return (
      <GlassCard className="p-4">
        <Skeleton className="h-6 w-32 mb-4" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-20 w-full" />
      </GlassCard>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <GlassCard className="p-4 relative overflow-hidden">
        {/* Background decoration */}
        <motion.div 
          className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-primary/10"
          animate={{ 
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{ duration: 4, repeat: Infinity }}
        />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <motion.div 
                className="p-2 rounded-lg bg-primary/10"
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Zap className="h-5 w-5 text-primary" />
              </motion.div>
              <div>
                <h3 className="font-semibold text-sm">Experience Points</h3>
                <p className="text-xs text-muted-foreground">
                  {nextTier
                    ? `${nextTier.minLevel - level} level${nextTier.minLevel - level === 1 ? '' : 's'} to ${nextTier.name}`
                    : 'Legendary status reached'}
                </p>
              </div>
            </div>
            <motion.div 
              className="text-right"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.4 }}
            >
              <span className="text-2xl font-bold text-primary">{gamification?.total_xp || 0}</span>
              <span className="text-muted-foreground text-sm ml-1">XP</span>
            </motion.div>
          </div>

          {/* Tier badge */}
          <div className="mb-3 flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-3 py-1 text-xs font-semibold ring-1',
                tier.gradient,
                tier.ring,
                tier.text
              )}
            >
              <span>{tier.icon}</span> {tier.name} Tier
            </span>
            {season && (
              <span className="rounded-full bg-muted/60 px-3 py-1 text-xs text-muted-foreground">
                {season.name}: {seasonXp} XP
              </span>
            )}
          </div>

          {/* Level Progress */}
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="flex items-center gap-1">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                Level {level}
              </span>
              <span className="text-muted-foreground">
                {currentLevelXP}/{xpForNextLevel} XP
              </span>
            </div>
            <div className="relative">
              <Progress value={xpProgress} className="h-3" />
              <motion.div 
                className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-primary"
                animate={{ 
                  boxShadow: ['0 0 0 0 hsl(var(--primary)/0.4)', '0 0 0 8px hsl(var(--primary)/0)', '0 0 0 0 hsl(var(--primary)/0.4)']
                }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {xpRemaining} XP to level {level + 1}
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center p-2 rounded-lg bg-muted/50">
              <motion.p 
                className="text-lg font-bold text-primary"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {level}
              </motion.p>
              <p className="text-xs text-muted-foreground">Level</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-muted/50">
              <motion.p 
                className="text-lg font-bold text-orange-500"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
              >
                {earnedBadges.length}
              </motion.p>
              <p className="text-xs text-muted-foreground">Badges</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-muted/50">
              <motion.p 
                className="text-lg font-bold text-green-500"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}
              >
                {seasonXp}
              </motion.p>
              <p className="text-xs text-muted-foreground">Season XP</p>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
};
