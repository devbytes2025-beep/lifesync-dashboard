import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { useGamification } from '@/hooks/useGamification';
import { Award, Lock } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface BadgesDisplayProps {
  showAll?: boolean;
  maxDisplay?: number;
}

export const BadgesDisplay = ({ showAll = false, maxDisplay = 6 }: BadgesDisplayProps) => {
  const { allBadges, earnedBadges } = useGamification();

  const earnedBadgeIds = new Set(earnedBadges.map(eb => eb.badge_id));
  const displayBadges = showAll ? allBadges : allBadges.slice(0, maxDisplay);

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Award className="h-5 w-5 text-yellow-500" />
          Badges
        </h3>
        <span className="text-sm text-muted-foreground">
          {earnedBadges.length}/{allBadges.length}
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        <TooltipProvider>
          {displayBadges.map((badge, index) => {
            const isEarned = earnedBadgeIds.has(badge.id);
            
            return (
              <Tooltip key={badge.id}>
                <TooltipTrigger asChild>
                  <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05, type: 'spring' }}
                    className={cn(
                      "relative flex flex-col items-center justify-center p-3 rounded-xl cursor-pointer transition-all",
                      isEarned 
                        ? "bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-500/30" 
                        : "bg-muted/50 opacity-50 grayscale"
                    )}
                  >
                    <motion.span 
                      className="text-2xl"
                      animate={isEarned ? { 
                        scale: [1, 1.1, 1],
                        rotate: [0, 5, -5, 0]
                      } : {}}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      {badge.icon}
                    </motion.span>
                    {!isEarned && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-xl">
                        <Lock className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                    {isEarned && (
                      <motion.div 
                        className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-500"
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      />
                    )}
                  </motion.div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[200px]">
                  <div className="text-center">
                    <p className="font-semibold">{badge.name}</p>
                    <p className="text-xs text-muted-foreground">{badge.description}</p>
                    <p className="text-xs text-primary mt-1">+{badge.xp_reward} XP</p>
                    {!isEarned && (
                      <p className="text-xs text-orange-400 mt-1">
                        Goal: {badge.requirement_value} {badge.requirement_type}
                      </p>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </TooltipProvider>
      </div>
    </GlassCard>
  );
};
