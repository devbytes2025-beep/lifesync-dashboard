import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { format, subDays, parseISO, differenceInDays } from 'date-fns';

interface BrokenStreak {
  taskId: string;
  taskName: string;
  breakDate: string;
  lastCompletedDate: string;
  previousStreak: number;
}

export const useBrokenStreaks = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['broken-streaks', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Get all active tasks with streak info
      const { data: tasks, error: tasksError } = await supabase
        .from('tasks')
        .select('id, name, streak_count, best_streak, last_completed_at')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (tasksError) throw tasksError;

      const brokenStreaks: BrokenStreak[] = [];
      const today = new Date();
      const yesterday = subDays(today, 1);

      for (const task of tasks || []) {
        // If task has a best_streak > current streak AND last_completed is more than 1 day ago
        // That means streak was broken
        if (task.last_completed_at && task.best_streak && task.best_streak > (task.streak_count || 0)) {
          const lastCompleted = new Date(task.last_completed_at);
          const daysSinceLastComplete = differenceInDays(today, lastCompleted);
          
          // If last completed more than 1 day ago and we had a streak before
          if (daysSinceLastComplete > 1) {
            // The break date is the day after last completion
            const breakDate = subDays(lastCompleted, -1);
            
            brokenStreaks.push({
              taskId: task.id,
              taskName: task.name,
              breakDate: format(breakDate, 'yyyy-MM-dd'),
              lastCompletedDate: format(lastCompleted, 'yyyy-MM-dd'),
              previousStreak: task.best_streak,
            });
          }
        }
      }

      // Sort by most recent break first
      return brokenStreaks.sort((a, b) => 
        new Date(b.breakDate).getTime() - new Date(a.breakDate).getTime()
      ).slice(0, 5); // Limit to 5 most recent
    },
    enabled: !!user,
  });
};
