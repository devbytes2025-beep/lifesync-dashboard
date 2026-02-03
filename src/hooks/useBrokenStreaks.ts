import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { format, subDays, differenceInDays, isValid, parseISO, startOfDay, isSameDay } from 'date-fns';

interface BrokenStreak {
  taskId: string;
  taskName: string;
  breakDate: string;
  lastCompletedDate: string;
  previousStreak: number;
}

// Safe date parser that handles various formats
const safeParseDate = (dateString: string | null | undefined): Date | null => {
  if (!dateString) return null;
  
  try {
    // Try parsing as ISO first
    let date = parseISO(dateString);
    if (isValid(date)) return date;
    
    // Fallback to Date constructor
    date = new Date(dateString);
    if (isValid(date)) return date;
    
    return null;
  } catch {
    return null;
  }
};

export const useBrokenStreaks = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['broken-streaks', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Get all active tasks
      const { data: tasks, error: tasksError } = await supabase
        .from('tasks')
        .select('id, name, streak_count, best_streak, last_completed_at, start_date')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (tasksError) throw tasksError;

      // Get yesterday's date for comparison
      const today = startOfDay(new Date());
      const yesterday = subDays(today, 1);
      const yesterdayStr = format(yesterday, 'yyyy-MM-dd');

      // Get all completions from yesterday
      const { data: yesterdayCompletions, error: completionsError } = await supabase
        .from('task_completions')
        .select('task_id')
        .eq('user_id', user.id)
        .eq('completed_date', yesterdayStr);

      if (completionsError) throw completionsError;

      const yesterdayCompletedTaskIds = new Set(yesterdayCompletions?.map(c => c.task_id) || []);

      const brokenStreaks: BrokenStreak[] = [];

      for (const task of tasks || []) {
        // Check if task was created before yesterday (so it should have been done yesterday)
        const taskStartDate = safeParseDate(task.start_date);
        if (!taskStartDate || taskStartDate >= yesterday) continue;

        // Check if task was NOT completed yesterday
        if (!yesterdayCompletedTaskIds.has(task.id)) {
          // This task had a streak broken yesterday
          const lastCompleted = safeParseDate(task.last_completed_at);
          
          // Only show if they had some progress (last_completed exists and wasn't too long ago)
          if (lastCompleted) {
            const daysSinceLastComplete = differenceInDays(today, lastCompleted);
            
            // Show if task was completed in the last 7 days but missed yesterday
            if (daysSinceLastComplete > 1 && daysSinceLastComplete <= 7) {
              brokenStreaks.push({
                taskId: task.id,
                taskName: task.name,
                breakDate: yesterdayStr,
                lastCompletedDate: format(lastCompleted, 'yyyy-MM-dd'),
                previousStreak: task.best_streak || task.streak_count || 1,
              });
            }
          }
        }
      }

      // Also check for tasks where best_streak > current streak (historical breaks)
      for (const task of tasks || []) {
        const alreadyAdded = brokenStreaks.some(s => s.taskId === task.id);
        if (alreadyAdded) continue;

        if (task.last_completed_at && task.best_streak && task.best_streak > (task.streak_count || 0)) {
          const lastCompleted = safeParseDate(task.last_completed_at);
          
          if (!lastCompleted) continue;
          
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

      // Sort by most recent break first and remove duplicates
      const uniqueStreaks = brokenStreaks.reduce((acc, streak) => {
        if (!acc.find(s => s.taskId === streak.taskId)) {
          acc.push(streak);
        }
        return acc;
      }, [] as BrokenStreak[]);

      return uniqueStreaks.sort((a, b) => 
        new Date(b.breakDate).getTime() - new Date(a.breakDate).getTime()
      ).slice(0, 5); // Limit to 5 most recent
    },
    enabled: !!user,
  });
};
