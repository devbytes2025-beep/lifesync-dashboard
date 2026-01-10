import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { startOfMonth, endOfMonth, format } from 'date-fns';

export const useDashboardData = () => {
  const { user } = useAuth();

  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ['dashboard-tasks', user?.id],
    queryFn: async () => {
      if (!user) return { completed: 0, bestStreak: 0, topStreaks: [] };

      const today = format(new Date(), 'yyyy-MM-dd');

      // Get task completions for today
      const { data: completions } = await supabase
        .from('task_completions')
        .select('id')
        .eq('user_id', user.id)
        .eq('completed_date', today);

      // Get tasks with best streaks
      const { data: tasks } = await supabase
        .from('tasks')
        .select('name, streak_count, best_streak')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('streak_count', { ascending: false })
        .limit(5);

      const bestStreak = tasks?.reduce((max, t) => Math.max(max, t.streak_count || 0), 0) || 0;

      return {
        completed: completions?.length || 0,
        bestStreak,
        topStreaks: tasks || [],
      };
    },
    enabled: !!user,
  });

  const { data: todosData, isLoading: todosLoading } = useQuery({
    queryKey: ['dashboard-todos', user?.id],
    queryFn: async () => {
      if (!user) return { pending: 0 };

      const { data } = await supabase
        .from('todos')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_completed', false);

      return { pending: data?.length || 0 };
    },
    enabled: !!user,
  });

  const { data: expensesData, isLoading: expensesLoading } = useQuery({
    queryKey: ['dashboard-expenses', user?.id],
    queryFn: async () => {
      if (!user) return { monthlyTotal: 0, byCategory: [] };

      const now = new Date();
      const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
      const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd');

      const { data } = await supabase
        .from('expenses')
        .select('amount, category')
        .eq('user_id', user.id)
        .gte('expense_date', monthStart)
        .lte('expense_date', monthEnd);

      const monthlyTotal = data?.reduce((sum, e) => sum + Number(e.amount), 0) || 0;

      // Group by category
      const categoryMap = new Map<string, number>();
      data?.forEach((e) => {
        const current = categoryMap.get(e.category) || 0;
        categoryMap.set(e.category, current + Number(e.amount));
      });

      const byCategory = Array.from(categoryMap.entries()).map(([category, amount]) => ({
        category,
        amount,
      }));

      return { monthlyTotal, byCategory };
    },
    enabled: !!user,
  });

  const { data: moodData, isLoading: moodLoading } = useQuery({
    queryKey: ['dashboard-mood', user?.id],
    queryFn: async () => {
      if (!user) return { todayMood: null, streak: 0 };

      const today = format(new Date(), 'yyyy-MM-dd');

      const { data: todayMoodEntry } = await supabase
        .from('moods')
        .select('mood')
        .eq('user_id', user.id)
        .eq('mood_date', today)
        .single();

      // Calculate mood logging streak
      const { data: moods } = await supabase
        .from('moods')
        .select('mood_date')
        .eq('user_id', user.id)
        .order('mood_date', { ascending: false })
        .limit(30);

      let streak = 0;
      if (moods && moods.length > 0) {
        const now = new Date();
        for (let i = 0; i < moods.length; i++) {
          const expectedDate = new Date(now);
          expectedDate.setDate(expectedDate.getDate() - i);
          const expected = format(expectedDate, 'yyyy-MM-dd');
          if (moods[i].mood_date === expected) {
            streak++;
          } else {
            break;
          }
        }
      }

      return {
        todayMood: todayMoodEntry?.mood || null,
        streak,
      };
    },
    enabled: !!user,
  });

  return {
    tasks: tasksData || { completed: 0, bestStreak: 0, topStreaks: [] },
    todos: todosData || { pending: 0 },
    expenses: expensesData || { monthlyTotal: 0, byCategory: [] },
    mood: moodData || { todayMood: null, streak: 0 },
    isLoading: tasksLoading || todosLoading || expensesLoading || moodLoading,
  };
};
