import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface GoalTemplate {
  id: string;
  name: string;
  description: string | null;
  category: string;
  task_type: string;
  suggested_duration: string | null;
  icon: string | null;
}

export const useGoalTemplates = () => {
  const { user } = useAuth();

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['goal_templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('goal_templates')
        .select('*')
        .order('category', { ascending: true });
      
      if (error) throw error;
      return data as GoalTemplate[];
    },
    enabled: !!user,
  });

  // Group templates by category
  const templatesByCategory = templates.reduce((acc, template) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    (acc[template.category] ??= []).push(template);
    return acc;
  }, {} as Record<string, GoalTemplate[]>);

  const categories = Object.keys(templatesByCategory);

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      fitness: '💪',
      learning: '📚',
      finance: '💰',
      wellness: '🧘',
      productivity: '⚡',
      social: '👥',
    };
    return icons[category] || '🎯';
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      fitness: 'bg-green-500/10 text-green-500',
      learning: 'bg-blue-500/10 text-blue-500',
      finance: 'bg-yellow-500/10 text-yellow-500',
      wellness: 'bg-purple-500/10 text-purple-500',
      productivity: 'bg-orange-500/10 text-orange-500',
      social: 'bg-pink-500/10 text-pink-500',
    };
    return colors[category] || 'bg-primary/10 text-primary';
  };

  return {
    templates,
    templatesByCategory,
    categories,
    isLoading,
    getCategoryIcon,
    getCategoryColor,
  };
};
