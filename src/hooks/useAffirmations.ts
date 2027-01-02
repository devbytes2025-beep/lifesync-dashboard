import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { format } from 'date-fns';

interface Affirmation {
  id: string;
  text: string;
  category: string;
}

interface UserAffirmation {
  id: string;
  affirmation_id: string;
  shown_date: string;
  is_liked: boolean;
  affirmations: Affirmation;
}

export const useAffirmations = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');

  // Fetch all affirmations
  const { data: allAffirmations = [] } = useQuery({
    queryKey: ['affirmations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('affirmations')
        .select('*');
      
      if (error) throw error;
      return data as Affirmation[];
    },
    enabled: !!user,
  });

  // Fetch today's affirmation for user
  const { data: todayAffirmation, isLoading: affirmationLoading } = useQuery({
    queryKey: ['user_affirmation', user?.id, today],
    queryFn: async () => {
      // First check if user already has an affirmation for today
      const { data: existingData } = await supabase
        .from('user_affirmations')
        .select('*, affirmations(*)')
        .eq('user_id', user!.id)
        .eq('shown_date', today)
        .maybeSingle();

      if (existingData) {
        return existingData as UserAffirmation;
      }

      // If not, get a random affirmation and save it
      if (allAffirmations.length === 0) return null;

      const randomAffirmation = allAffirmations[Math.floor(Math.random() * allAffirmations.length)];

      if (!randomAffirmation) return null;

      const { data: newData, error } = await supabase
        .from('user_affirmations')
        .insert({
          user_id: user!.id,
          affirmation_id: randomAffirmation.id,
          shown_date: today,
        })
        .select('*, affirmations(*)')
        .single();

      if (error) throw error;
      return newData as UserAffirmation;
    },
    enabled: !!user && allAffirmations.length > 0,
  });

  // Like/unlike affirmation
  const toggleLike = useMutation({
    mutationFn: async () => {
      if (!todayAffirmation) return;

      const { error } = await supabase
        .from('user_affirmations')
        .update({ is_liked: !todayAffirmation.is_liked })
        .eq('id', todayAffirmation.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_affirmation'] });
    },
  });

  return {
    todayAffirmation,
    affirmationLoading,
    allAffirmations,
    toggleLike: toggleLike.mutateAsync,
    isLiked: todayAffirmation?.is_liked || false,
  };
};
