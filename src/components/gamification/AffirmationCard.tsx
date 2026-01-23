import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { useAffirmations } from '@/hooks/useAffirmations';
import { Heart, Sparkles, Quote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export const AffirmationCard = () => {
  const { todayAffirmation, affirmationLoading, toggleLike, isLiked } = useAffirmations();

  if (affirmationLoading) {
    return (
      <GlassCard className="p-4">
        <Skeleton className="h-6 w-40 mb-3" />
        <Skeleton className="h-16 w-full" />
      </GlassCard>
    );
  }

  const affirmation = todayAffirmation?.affirmations;

  if (!affirmation) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      <GlassCard className="p-4 relative overflow-hidden gradient-bg text-white">
        {/* Animated sparkles */}
        <motion.div 
          className="absolute top-4 right-4"
          animate={{ 
            rotate: [0, 15, -15, 0],
            scale: [1, 1.2, 1]
          }}
          transition={{ duration: 3, repeat: Infinity }}
        >
          <Sparkles className="h-6 w-6 text-white/60" />
        </motion.div>
        
        <motion.div 
          className="absolute -bottom-4 -left-4 w-24 h-24 rounded-full bg-white/10"
          animate={{ 
            scale: [1, 1.2, 1],
          }}
          transition={{ duration: 4, repeat: Infinity }}
        />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              <Quote className="h-5 w-5 text-white/80" />
            </motion.div>
            <h3 className="font-semibold text-sm text-white/90">Today's Affirmation</h3>
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={affirmation.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-lg font-medium italic mb-4 leading-relaxed"
            >
              "{affirmation.text}"
            </motion.p>
          </AnimatePresence>

          <div className="flex items-center justify-between">
            <span className="text-xs text-white/60 capitalize px-2 py-1 rounded-full bg-white/10">
              {affirmation.category}
            </span>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleLike()}
              className={cn(
                "hover:bg-white/20 transition-colors",
                isLiked && "text-red-300"
              )}
            >
              <motion.div
                animate={isLiked ? { scale: [1, 1.3, 1] } : {}}
                transition={{ duration: 0.3 }}
              >
                <Heart className={cn("h-5 w-5", isLiked && "fill-current")} />
              </motion.div>
            </Button>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
};
