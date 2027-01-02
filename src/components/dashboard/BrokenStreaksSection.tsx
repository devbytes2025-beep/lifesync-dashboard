import { useState } from 'react';
import { motion } from 'framer-motion';
import { format, parseISO, isValid, differenceInDays, startOfDay } from 'date-fns';
import { AlertTriangle, Flame, Calendar, ArrowRight, MessageSquare, Plus, Skull } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/lib/router-compat';
import { useBrokenStreaks } from '@/hooks/useBrokenStreaks';
import { StreakExplanationModal } from './StreakExplanationModal';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const safeFormatDate = (dateString: string, formatStr: string): string => {
  try {
    const date = parseISO(dateString);
    if (isValid(date)) return format(date, formatStr);
    const fallbackDate = new Date(dateString);
    if (isValid(fallbackDate)) return format(fallbackDate, formatStr);
    return 'Invalid date';
  } catch {
    return 'Invalid date';
  }
};

// Terrifying/motivational comments based on miss count
const getScaryComment = (missCount: number, taskName: string): string => {
  if (missCount >= 10) return `💀 You've abandoned "${taskName}" ${missCount} times. Your future self is watching in horror.`;
  if (missCount >= 7) return `⚠️ ${missCount} misses on "${taskName}". Discipline is dying. Wake up!`;
  if (missCount >= 5) return `🔥 "${taskName}" missed ${missCount} times. Every skip makes quitting easier.`;
  if (missCount >= 3) return `😤 ${missCount} breaks on "${taskName}". One more and it becomes a pattern.`;
  if (missCount >= 2) return `⚡ "${taskName}" slipped ${missCount} times. Don't let it become a habit.`;
  return `👀 First break on "${taskName}". Get back on track NOW.`;
};

export const BrokenStreaksSection = () => {
  const { data: brokenStreaks = [], isLoading } = useBrokenStreaks();
  const { user } = useAuth();
  const [explanationModal, setExplanationModal] = useState<{
    open: boolean;
    taskId: string;
    taskName: string;
    breakDate: string;
    existingExplanation?: string | undefined;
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
      data?.forEach(e => { map[`${e.task_id}-${e.break_date}`] = e.explanation; });
      return map;
    },
    enabled: !!user,
  });

  // Fetch total miss counts per task (all streak break explanations + broken streak entries)
  const { data: totalMissCounts = {} } = useQuery({
    queryKey: ['total-miss-counts', user?.id],
    queryFn: async () => {
      if (!user) return {};
      
      // Get all tasks with their completion data to calculate total misses
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id, name, start_date, last_completed_at')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (!tasks) return {};

      const today = startOfDay(new Date());
      const counts: Record<string, number> = {};

      for (const task of tasks) {
        const startDate = parseISO(task.start_date);
        if (!isValid(startDate)) continue;

        const totalDaysSinceStart = differenceInDays(today, startDate);
        if (totalDaysSinceStart <= 0) continue;

        // Get all completions for this task
        const { data: completions } = await supabase
          .from('task_completions')
          .select('completed_date')
          .eq('task_id', task.id)
          .eq('user_id', user.id);

        const completedCount = completions?.length || 0;
        // Total misses = days since start minus completed days (excluding today)
        const missCount = Math.max(0, totalDaysSinceStart - completedCount);
        if (missCount > 0) counts[task.id] = missCount;
      }
      return counts;
    },
    enabled: !!user,
  });

  const openExplanationModal = (taskId: string, taskName: string, breakDate: string) => {
    const key = `${taskId}-${breakDate}`;
    setExplanationModal({ open: true, taskId, taskName, breakDate, existingExplanation: explanations[key] });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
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
              const missCount = totalMissCounts[streak.taskId] || 1;
              const scaryComment = getScaryComment(missCount, streak.taskName);
              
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
                        <span>Broke on {safeFormatDate(streak.breakDate, 'MMM d, yyyy')}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Lost a {streak.previousStreak}-day streak. Last completed on{' '}
                        {safeFormatDate(streak.lastCompletedDate, 'MMM d')}
                      </p>

                      {/* Total miss count */}
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <Skull className="h-3 w-3 text-red-500 flex-shrink-0" />
                        <span className="text-xs font-medium text-red-500">
                          Total misses: {missCount} day{missCount !== 1 ? 's' : ''}
                        </span>
                      </div>

                      {/* Scary motivational comment */}
                      <div className="mt-2 p-2 rounded-sm bg-red-500/10 border border-red-500/20">
                        <p className="text-xs text-red-400 font-medium leading-relaxed">{scaryComment}</p>
                      </div>
                      
                      {/* Explanation section */}
                      {hasExplanation ? (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div 
                                className="mt-2 p-2 rounded-sm bg-muted/50 cursor-pointer hover:bg-muted/70 transition-colors"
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
            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }} className="text-2xl mb-2">🎉</motion.div>
            <p className="text-muted-foreground text-xs sm:text-sm">Great job! No broken streaks. Keep it up!</p>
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
