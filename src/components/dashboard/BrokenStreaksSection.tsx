import { useState } from 'react';
import { motion } from 'framer-motion';
import { format, parseISO, isValid } from 'date-fns';
import { AlertTriangle, Flame, Calendar, ArrowRight, MessageSquare, Plus } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import { useBrokenStreaks } from '@/hooks/useBrokenStreaks';
import { StreakExplanationModal } from './StreakExplanationModal';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Safe date formatter
const safeFormatDate = (dateString: string, formatStr: string): string => {
  try {
    const date = parseISO(dateString);
    if (isValid(date)) {
      return format(date, formatStr);
    }
    // Fallback to Date constructor
    const fallbackDate = new Date(dateString);
    if (isValid(fallbackDate)) {
      return format(fallbackDate, formatStr);
    }
    return 'Invalid date';
  } catch {
    return 'Invalid date';
  }
};

export const BrokenStreaksSection = () => {
  const { data: brokenStreaks = [], isLoading } = useBrokenStreaks();
  const { user } = useAuth();
  const [explanationModal, setExplanationModal] = useState<{
    open: boolean;
    taskId: string;
    taskName: string;
    breakDate: string;
    existingExplanation?: string;
  }>({ open: false, taskId: '', taskName: '', breakDate: '' });

  // Fetch existing explanations
  const { data: explanations = {} } = useQuery({
    queryKey: ['streak-explanations', user?.id],
    queryFn: async () => {
      if (!user) return {};
      const { data } = await supabase
        .from('streak_break_explanations')
        .select('task_id, break_date, explanation')
        .eq('user_id', user.id);
      
      const map: Record<string, string> = {};
      data?.forEach(e => {
        map[`${e.task_id}-${e.break_date}`] = e.explanation;
      });
      return map;
    },
    enabled: !!user,
  });

  const openExplanationModal = (taskId: string, taskName: string, breakDate: string) => {
    const key = `${taskId}-${breakDate}`;
    setExplanationModal({
      open: true,
      taskId,
      taskName,
      breakDate,
      existingExplanation: explanations[key],
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
    >
      <GlassCard className="p-3 sm:p-4 hover:shadow-xl transition-all duration-300">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h3 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
            <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />
            Broken Streaks
          </h3>
          <Link to="/tasks">
            <motion.div whileHover={{ scale: 1.05, x: 5 }} whileTap={{ scale: 0.95 }}>
              <Button variant="ghost" size="sm" className="gap-1 text-xs sm:text-sm h-7 sm:h-8 px-2 sm:px-3">
                View Tasks <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
              </Button>
            </motion.div>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : brokenStreaks.length > 0 ? (
          <div className="space-y-2 sm:space-y-3">
            {brokenStreaks.map((streak, index) => {
              const explanationKey = `${streak.taskId}-${streak.breakDate}`;
              const hasExplanation = !!explanations[explanationKey];
              
              return (
                <motion.div
                  key={streak.taskId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-2 sm:p-3 rounded-lg bg-amber-500/10 border border-amber-500/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Flame className="h-4 w-4 text-amber-500 flex-shrink-0" />
                        <span className="font-medium text-sm truncate">{streak.taskName}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3 flex-shrink-0" />
                        <span>
                          Broke on {safeFormatDate(streak.breakDate, 'MMM d, yyyy')}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Lost a {streak.previousStreak}-day streak. Last completed on{' '}
                        {safeFormatDate(streak.lastCompletedDate, 'MMM d')}
                      </p>
                      
                      {/* Explanation section */}
                      {hasExplanation ? (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div 
                                className="mt-2 p-2 rounded bg-muted/50 cursor-pointer hover:bg-muted/70 transition-colors"
                                onClick={() => openExplanationModal(streak.taskId, streak.taskName, streak.breakDate)}
                              >
                                <p className="text-xs flex items-start gap-1.5">
                                  <MessageSquare className="h-3 w-3 mt-0.5 text-primary flex-shrink-0" />
                                  <span className="line-clamp-2">{explanations[explanationKey]}</span>
                                </p>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs">{explanations[explanationKey]}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="mt-2 h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                          onClick={() => openExplanationModal(streak.taskId, streak.taskName, streak.breakDate)}
                        >
                          <Plus className="h-3 w-3" />
                          Add explanation
                        </Button>
                      )}
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <span className="text-lg font-bold text-amber-500">
                        🔥 {streak.previousStreak}
                      </span>
                      <p className="text-xs text-muted-foreground">lost</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-4">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-2xl mb-2"
            >
              🎉
            </motion.div>
            <p className="text-muted-foreground text-xs sm:text-sm">
              Great job! No broken streaks. Keep it up!
            </p>
          </div>
        )}
      </GlassCard>

      <StreakExplanationModal
        open={explanationModal.open}
        onClose={() => setExplanationModal({ open: false, taskId: '', taskName: '', breakDate: '' })}
        taskId={explanationModal.taskId}
        taskName={explanationModal.taskName}
        breakDate={explanationModal.breakDate}
        existingExplanation={explanationModal.existingExplanation}
      />
    </motion.div>
  );
};
