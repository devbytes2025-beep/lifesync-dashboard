import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import { describeProgress } from '@/lib/gamification';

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

export interface AwardResult {
  amount: number;
  new_total_xp: number;
  old_level: number;
  new_level: number;
  xp_for_next_level: number;
  xp_into_level: number;
  leveled_up: boolean;
  season_xp: number;
  base_xp?: number;
  streak_bonus?: number;
  combo_bonus?: number;
  combo_count?: number;
  streak_count?: number;
}

export interface LeaderboardRow {
  rank: number;
  user_id: string;
  username: string;
  avatar_url: string | null;
  xp: number;
  level: number;
  is_me: boolean;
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

  // Current season + this user's season points
  const { data: season } = useQuery({
    queryKey: ['current_season'],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from('seasons')
        .select('*')
        .lte('starts_on', today)
        .gte('ends_on', today)
        .order('starts_on', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: seasonXp = 0 } = useQuery({
    queryKey: ['season_xp', user?.id, season?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('season_xp')
        .select('xp')
        .eq('user_id', user!.id)
        .eq('season_id', season!.id)
        .maybeSingle();
      if (error) throw error;
      return data?.xp ?? 0;
    },
    enabled: !!user && !!season?.id,
  });

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery({
    queryKey: ['season_leaderboard', season?.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('season_leaderboard', { _limit: 25 });
      if (error) throw error;
      return (data ?? []) as LeaderboardRow[];
    },
    enabled: !!user,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['user_gamification'] });
    queryClient.invalidateQueries({ queryKey: ['xp_history'] });
    queryClient.invalidateQueries({ queryKey: ['season_xp'] });
    queryClient.invalidateQueries({ queryKey: ['season_leaderboard'] });
  };

  // Server-side XP awarding via RPC
  const addXP = useMutation({
    mutationFn: async ({ amount, source, sourceId }: { amount: number; source: string; sourceId?: string }) => {
      if (!user) return;

      const { data, error } = await supabase.rpc('award_xp', {
        _user_id: user.id,
        _amount: amount,
        _source: source,
        ...(sourceId ? { _source_id: sourceId } : {}),
      });

      if (error) throw error;
      return data as unknown as AwardResult;
    },
    onSuccess: invalidateAll,
  });

  // Task completion XP with streak + combo bonuses (all computed server-side)
  const awardTaskXP = useMutation({
    mutationFn: async ({ taskId, completedDate }: { taskId: string; completedDate?: string }) => {
      const { data, error } = await supabase.rpc('award_task_xp', {
        _task_id: taskId,
        ...(completedDate ? { _completed_date: completedDate } : {}),
      });
      if (error) throw error;
      return data as unknown as AwardResult;
    },
    onSuccess: invalidateAll,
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
      invalidateAll();
    },
  });

  // Server-side badge checking via RPC — returns names of newly earned badges
  const checkAndAwardBadges = async (): Promise<string[]> => {
    if (!user) return [];

    try {
      const { data, error } = await supabase.rpc('check_and_award_badges', {
        _user_id: user.id,
      });

      if (error) throw error;

      const result = data as { awarded_badges: string[] };
      const awarded = result?.awarded_badges ?? [];
      if (awarded.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['user_badges'] });
        invalidateAll();
      }
      return awarded;
    } catch (e) {
      console.error('Badge check error:', e);
      return [];
    }
  };

  const progress = describeProgress(gamification?.total_xp ?? 0);

  return {
    gamification,
    gamificationLoading,
    allBadges,
    earnedBadges,
    xpHistory,
    // derived from the shared XP curve
    level: progress.level,
    tier: progress.tier,
    nextTier: progress.nextTier,
    xpProgress: progress.progress,
    currentLevelXP: progress.xpIntoLevel,
    xpForNextLevel: progress.xpForNextLevel,
    xpRemaining: progress.xpRemaining,
    // seasons + leaderboard
    season,
    seasonXp,
    leaderboard,
    leaderboardLoading,
    addXP: addXP.mutateAsync,
    awardTaskXP: awardTaskXP.mutateAsync,
    awardBadge: awardBadge.mutateAsync,
    checkAndAwardBadges,
  };
};
