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

  const { data: gamification, isLoading: gamificationLoading } = useQuery({
    queryKey: ['user_gamification', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_gamification')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();
      
      if (error) throw error;
      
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

  // Server-side XP awarding via RPC
  const addXP = useMutation({
    mutationFn: async ({ amount, source, sourceId }: { amount: number; source: string; sourceId?: string }) => {
      if (!user) return;

      const { data, error } = await supabase.rpc('award_xp', {
        _user_id: user.id,
        _amount: amount,
        _source: source,
        _source_id: sourceId || null,
      });

      if (error) throw error;

      const result = data as { new_total_xp: number; new_level: number; leveled_up: boolean };
      if (result?.leveled_up) {
        toast.success(`🎉 Level Up! You're now level ${result.new_level}!`, { duration: 4000 });
      }

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_gamification'] });
      queryClient.invalidateQueries({ queryKey: ['xp_history'] });
    },
  });

  // Server-side badge awarding via RPC
  const awardBadge = useMutation({
    mutationFn: async (badge: Badge) => {
      if (!user) return;

      const { data, error } = await supabase.rpc('award_badge', {
        _user_id: user.id,
        _badge_id: badge.id,
      });

      if (error) throw error;

      if (data === true) {
        toast.success(`🏆 Badge Earned: ${badge.icon} ${badge.name}!`, { duration: 4000 });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_badges'] });
      queryClient.invalidateQueries({ queryKey: ['user_gamification'] });
      queryClient.invalidateQueries({ queryKey: ['xp_history'] });
    },
  });

  // Server-side badge checking via RPC
  const checkAndAwardBadges = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase.rpc('check_and_award_badges', {
        _user_id: user.id,
      });

      if (error) throw error;

      const result = data as { awarded_badges: string[] };
      if (result?.awarded_badges?.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['user_badges'] });
        queryClient.invalidateQueries({ queryKey: ['user_gamification'] });
        queryClient.invalidateQueries({ queryKey: ['xp_history'] });
      }
    } catch (e) {
      console.error('Badge check error:', e);
    }
  };

  const xpProgress = gamification
    ? ((gamification.total_xp % gamification.xp_for_next_level) / gamification.xp_for_next_level) * 100
    : 0;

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
