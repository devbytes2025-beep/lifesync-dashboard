import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useGamification } from '@/hooks/useGamification';
import { format, subDays, startOfDay } from 'date-fns';
import { motion } from 'framer-motion';
import { TrendingUp, CheckCircle2, Flame, Brain, Trophy, Target, Loader2 } from 'lucide-react';
import { MoodType, moodEmojis } from '@/types';

interface WeeklyDigestModalProps {
  open: boolean;
  onClose: () => void;
}

export const WeeklyDigestModal = ({ open, onClose }: WeeklyDigestModalProps) => {
  const { user } = useAuth();
  const { gamification, earnedBadges } = useGamification();

  const weekStart = format(subDays(startOfDay(new Date()), 6), 'yyyy-MM-dd');

  const { data: weekData, isLoading } = useQuery({
    queryKey: ['weekly_digest', user?.id, weekStart],
    queryFn: async () => {
      const [completions, tasks, moods, challenges, expenses] = await Promise.all([
        supabase.from('task_completions').select('*').eq('user_id', user!.id).gte('completed_date', weekStart),
        supabase.from('tasks').select('*').eq('user_id', user!.id).eq('is_active', true),
        supabase.from('moods').select('*').eq('user_id', user!.id).gte('mood_date', weekStart),
        supabase.from('challenges').select('*').eq('user_id', user!.id).eq('status', 'active'),
        supabase.from('expenses').select('amount').eq('user_id', user!.id).gte('expense_date', weekStart),
      ]);

      const totalExpenses = (expenses.data || []).reduce((sum, e) => sum + Number(e.amount), 0);
      const activeTasks = tasks.data || [];
      const bestStreak = activeTasks.length > 0 ? Math.max(...activeTasks.map(t => (t as any).streak_count || 0)) : 0;

      // Mood distribution
      const moodCounts: Record<string, number> = {};
      (moods.data || []).forEach((m: any) => {
        moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
      });
      const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as MoodType | undefined;

      return {
        completionsCount: completions.data?.length || 0,
        activeTasks: activeTasks.length,
        bestStreak,
        moodCount: moods.data?.length || 0,
        topMood,
        activeChallenges: challenges.data?.length || 0,
        totalExpenses,
      };
    },
    enabled: !!user && open,
  });

  const stats = [
    { icon: CheckCircle2, label: 'Tasks Completed', value: weekData?.completionsCount || 0, color: 'text-green-500' },
    { icon: Flame, label: 'Best Active Streak', value: weekData?.bestStreak || 0, color: 'text-orange-500' },
    { icon: Brain, label: 'Moods Logged', value: weekData?.moodCount || 0, color: 'text-blue-500' },
    { icon: Target, label: 'Active Challenges', value: weekData?.activeChallenges || 0, color: 'text-purple-500' },
  ];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="glass-card border-white/20 max-w-md mx-4 sm:mx-auto max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-primary" />
            Weekly Progress Digest
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            {format(subDays(new Date(), 6), 'MMM d')} — {format(new Date(), 'MMM d, yyyy')}
          </p>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-5 mt-2">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              {stats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="p-3 rounded-xl bg-muted/50 text-center"
                >
                  <stat.icon className={`h-5 w-5 mx-auto mb-1 ${stat.color}`} />
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Top Mood */}
            {weekData?.topMood && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="p-3 rounded-xl bg-muted/50 flex items-center gap-3"
              >
                <span className="text-3xl">{moodEmojis[weekData.topMood]?.emoji || '😊'}</span>
                <div>
                  <p className="font-medium text-sm">Dominant Mood</p>
                  <p className="text-xs text-muted-foreground capitalize">{weekData.topMood}</p>
                </div>
              </motion.div>
            )}

            {/* Expenses */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="p-3 rounded-xl bg-muted/50 flex items-center justify-between"
            >
              <p className="font-medium text-sm">Weekly Spending</p>
              <p className="text-lg font-bold text-primary">₹{weekData?.totalExpenses?.toLocaleString() || 0}</p>
            </motion.div>

            {/* Gamification */}
            {gamification && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="p-3 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="h-4 w-4 text-yellow-500" />
                  <p className="font-medium text-sm">Level {gamification.current_level}</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {gamification.total_xp} total XP · {earnedBadges.length} badges earned
                </p>
              </motion.div>
            )}

            <Button onClick={onClose} className="w-full">Close</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
