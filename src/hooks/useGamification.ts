import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
  requirement_type: string;
  requirement_value: number;
}

interface UserBadge {
  id: string;
  badge_id: string;
  earned_at: string;
  badges: Badge;
}

interface UserGamification {
  id: string;
  user_id: string;
  total_xp: number;
  current_level: number;
  xp_for_next_level: number;
  total_badges: number;
}

interface XPHistory {
  id: string;
  xp_amount: number;
  source: string;
  created_at: string;
}

export const useGamification = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch user gamification data
  const { data: gamification, isLoading: gamificationLoading } = useQuery({
    queryKey: ['user_gamification', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_gamification')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();
      
      if (error) throw error;
      
      // If no gamification record exists, create one
      if (!data) {
        const { data: newData, error: insertError } = await supabase
          .from('user_gamification')
          .insert({ user_id: user!.id })
          .select()
          .single();
        
        if (insertError) throw insertError;
        return newData as UserGamification;
      }
      
      return data as UserGamification;
    },
    enabled: !!user,
  });

  // Fetch all badges
  const { data: allBadges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('requirement_value', { ascending: true });
      
      if (error) throw error;
      return data as Badge[];
    },
    enabled: !!user,
  });

  // Fetch user's earned badges
  const { data: earnedBadges = [] } = useQuery({
    queryKey: ['user_badges', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_badges')
        .select('*, badges(*)')
        .eq('user_id', user!.id);
      
      if (error) throw error;
      return data as UserBadge[];
    },
    enabled: !!user,
  });

  // Fetch XP history
  const { data: xpHistory = [] } = useQuery({
    queryKey: ['xp_history', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('xp_history')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (error) throw error;
      return data as XPHistory[];
    },
    enabled: !!user,
  });

  // Add XP mutation
  const addXP = useMutation({
    mutationFn: async ({ amount, source, sourceId }: { amount: number; source: string; sourceId?: string }) => {
      if (!user || !gamification) return;

      // Add to history
      await supabase.from('xp_history').insert({
        user_id: user.id,
        xp_amount: amount,
        source,
        source_id: sourceId,
      });

      // Calculate new XP and level
      const newTotalXP = gamification.total_xp + amount;
      let newLevel = gamification.current_level;
      let xpForNext = gamification.xp_for_next_level;

      // Level up calculation (100 XP per level with 10% increase each level)
      while (newTotalXP >= xpForNext) {
        newLevel++;
        xpForNext = Math.floor(100 * Math.pow(1.1, newLevel - 1));
      }

      // Update gamification
      const { error } = await supabase
        .from('user_gamification')
        .update({
          total_xp: newTotalXP,
          current_level: newLevel,
          xp_for_next_level: xpForNext,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      // Check if leveled up
      if (newLevel > gamification.current_level) {
        toast.success(`🎉 Level Up! You're now level ${newLevel}!`, {
          duration: 4000,
        });
      }

      return { newTotalXP, newLevel };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_gamification'] });
      queryClient.invalidateQueries({ queryKey: ['xp_history'] });
    },
  });

  // Award badge mutation
  const awardBadge = useMutation({
    mutationFn: async (badge: Badge) => {
      if (!user) return;

      // Check if already has badge
      const alreadyHas = earnedBadges.some(eb => eb.badge_id === badge.id);
      if (alreadyHas) return;

      // Award badge
      const { error } = await supabase.from('user_badges').insert({
        user_id: user.id,
        badge_id: badge.id,
      });

      if (error) throw error;

      // Update badge count
      await supabase
        .from('user_gamification')
        .update({ total_badges: (gamification?.total_badges || 0) + 1 })
        .eq('user_id', user.id);

      // Award XP for badge
      await addXP.mutateAsync({ amount: badge.xp_reward, source: 'badge', sourceId: badge.id });

      toast.success(`🏆 Badge Earned: ${badge.icon} ${badge.name}!`, {
        duration: 4000,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_badges'] });
      queryClient.invalidateQueries({ queryKey: ['user_gamification'] });
    },
  });

  // Auto-check and award badges based on user stats
  const checkAndAwardBadges = async () => {
    if (!user || !allBadges.length) return;

    try {
      // Fetch total completions
      const { count: totalCompletions } = await supabase
        .from('task_completions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      // Fetch best streak across all tasks
      const { data: streakData } = await supabase
        .from('tasks')
        .select('best_streak')
        .eq('user_id', user.id)
        .order('best_streak', { ascending: false })
        .limit(1);

      const bestStreak = streakData?.[0]?.best_streak || 0;

      for (const badge of allBadges) {
        const alreadyEarned = earnedBadges.some(eb => eb.badge_id === badge.id);
        if (alreadyEarned) continue;

        let qualifies = false;
        if (badge.requirement_type === 'completions') {
          qualifies = (totalCompletions || 0) >= badge.requirement_value;
        } else if (badge.requirement_type === 'streak') {
          qualifies = bestStreak >= badge.requirement_value;
        }

        if (qualifies) {
          await awardBadge.mutateAsync(badge);
        }
      }
    } catch (e) {
      console.error('Badge check error:', e);
    }
  };

  // Calculate XP progress percentage
  const xpProgress = gamification
    ? ((gamification.total_xp % gamification.xp_for_next_level) / gamification.xp_for_next_level) * 100
    : 0;

  // Get current XP within level
  const currentLevelXP = gamification
    ? gamification.total_xp % gamification.xp_for_next_level
    : 0;

  return {
    gamification,
    gamificationLoading,
    allBadges,
    earnedBadges,
    xpHistory,
    xpProgress,
    currentLevelXP,
    addXP: addXP.mutateAsync,
    awardBadge: awardBadge.mutateAsync,
    checkAndAwardBadges,
  };
};
