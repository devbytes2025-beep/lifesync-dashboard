-- =============================================
-- GAMIFICATION SYSTEM
-- =============================================

-- User XP and Levels table
CREATE TABLE public.user_gamification (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  total_xp INTEGER NOT NULL DEFAULT 0,
  current_level INTEGER NOT NULL DEFAULT 1,
  xp_for_next_level INTEGER NOT NULL DEFAULT 100,
  total_badges INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_gamification ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own gamification" ON public.user_gamification
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own gamification" ON public.user_gamification
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own gamification" ON public.user_gamification
  FOR UPDATE USING (auth.uid() = user_id);

-- Badges table
CREATE TABLE public.badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  xp_reward INTEGER NOT NULL DEFAULT 50,
  requirement_type TEXT NOT NULL, -- 'streak', 'completions', 'challenges', 'level', 'special'
  requirement_value INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

-- Badges are public readable
CREATE POLICY "Badges are viewable by everyone" ON public.badges
  FOR SELECT USING (true);

-- User earned badges
CREATE TABLE public.user_badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  badge_id UUID NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

-- Enable RLS
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own badges" ON public.user_badges
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own badges" ON public.user_badges
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- XP History for tracking
CREATE TABLE public.xp_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  xp_amount INTEGER NOT NULL,
  source TEXT NOT NULL, -- 'task_completion', 'streak', 'badge', 'challenge', 'daily_login'
  source_id UUID, -- Optional reference to the source
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.xp_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own XP history" ON public.xp_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own XP history" ON public.xp_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- =============================================
-- DAILY AFFIRMATIONS
-- =============================================

CREATE TABLE public.affirmations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  text TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'motivation', -- 'motivation', 'productivity', 'wellness', 'success'
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS (public read)
ALTER TABLE public.affirmations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Affirmations are viewable by everyone" ON public.affirmations
  FOR SELECT USING (is_active = true);

-- User's daily affirmation log
CREATE TABLE public.user_affirmations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  affirmation_id UUID NOT NULL REFERENCES public.affirmations(id) ON DELETE CASCADE,
  shown_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_liked BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, shown_date)
);

-- Enable RLS
ALTER TABLE public.user_affirmations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own affirmations" ON public.user_affirmations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own affirmations" ON public.user_affirmations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own affirmations" ON public.user_affirmations
  FOR UPDATE USING (auth.uid() = user_id);

-- =============================================
-- GOAL TEMPLATES
-- =============================================

CREATE TABLE public.goal_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL, -- 'fitness', 'learning', 'finance', 'wellness', 'productivity', 'social'
  task_type TEXT NOT NULL DEFAULT 'habit',
  suggested_duration TEXT, -- '7_days', '21_days', '30_days'
  icon TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS (public read)
ALTER TABLE public.goal_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Goal templates are viewable by everyone" ON public.goal_templates
  FOR SELECT USING (is_active = true);

-- =============================================
-- VOICE NOTES for Diary
-- =============================================

ALTER TABLE public.diary_entries ADD COLUMN IF NOT EXISTS voice_note_url TEXT;

-- =============================================
-- SEED DATA: Insert default badges
-- =============================================

INSERT INTO public.badges (name, description, icon, xp_reward, requirement_type, requirement_value) VALUES
  ('First Steps', 'Complete your first task', '🎯', 25, 'completions', 1),
  ('Streak Starter', 'Achieve a 3-day streak', '🔥', 50, 'streak', 3),
  ('Week Warrior', 'Achieve a 7-day streak', '⚡', 100, 'streak', 7),
  ('Habit Hero', 'Achieve a 21-day streak', '🏆', 250, 'streak', 21),
  ('Legend', 'Achieve a 30-day streak', '👑', 500, 'streak', 30),
  ('Task Master', 'Complete 10 tasks', '✨', 75, 'completions', 10),
  ('Productivity Pro', 'Complete 50 tasks', '💪', 200, 'completions', 50),
  ('Century Club', 'Complete 100 tasks', '💯', 400, 'completions', 100),
  ('Challenge Champion', 'Complete your first challenge', '🏅', 100, 'challenges', 1),
  ('Goal Getter', 'Complete 5 challenges', '🌟', 300, 'challenges', 5),
  ('Early Bird', 'Log mood 7 days in a row', '🌅', 75, 'special', 7),
  ('Diary Devotee', 'Write 10 diary entries', '📔', 100, 'special', 10);

-- =============================================
-- SEED DATA: Insert default affirmations
-- =============================================

INSERT INTO public.affirmations (text, category) VALUES
  ('Every small step forward is progress. Keep moving.', 'motivation'),
  ('You are capable of amazing things.', 'motivation'),
  ('Today is a new opportunity to grow.', 'motivation'),
  ('Your potential is limitless.', 'motivation'),
  ('Believe in yourself and all that you are.', 'motivation'),
  ('Focus on progress, not perfection.', 'productivity'),
  ('One task at a time leads to great achievements.', 'productivity'),
  ('Your consistency will pay off.', 'productivity'),
  ('Small daily improvements lead to stunning results.', 'productivity'),
  ('The secret of getting ahead is getting started.', 'productivity'),
  ('Take care of your body, it''s the only place you have to live.', 'wellness'),
  ('Your mental health is a priority.', 'wellness'),
  ('Rest is not laziness, it''s essential.', 'wellness'),
  ('You deserve moments of peace.', 'wellness'),
  ('Success is not final, failure is not fatal.', 'success'),
  ('Your hard work will pay off.', 'success'),
  ('You are building your future with every action today.', 'success'),
  ('Great things take time. Be patient with yourself.', 'success'),
  ('You attract what you believe you deserve.', 'success'),
  ('Every day is a chance to be better than yesterday.', 'motivation');

-- =============================================
-- SEED DATA: Insert default goal templates
-- =============================================

INSERT INTO public.goal_templates (name, description, category, task_type, suggested_duration, icon) VALUES
  ('Morning Workout', 'Start each day with 30 minutes of exercise', 'fitness', 'habit', '21_days', '🏋️'),
  ('10K Steps Daily', 'Walk 10,000 steps every day', 'fitness', 'habit', '30_days', '🚶'),
  ('Drink 8 Glasses Water', 'Stay hydrated throughout the day', 'fitness', 'habit', '7_days', '💧'),
  ('Meditation Practice', 'Meditate for 10 minutes daily', 'wellness', 'habit', '21_days', '🧘'),
  ('Read 30 Minutes', 'Dedicate time to reading every day', 'learning', 'habit', '30_days', '📚'),
  ('Learn New Skill', 'Practice a new skill for 1 hour', 'learning', 'goal', '30_days', '🎯'),
  ('Save Money Daily', 'Save a small amount every day', 'finance', 'habit', '30_days', '💰'),
  ('Track Expenses', 'Log all your expenses daily', 'finance', 'habit', '7_days', '📊'),
  ('No Social Media', 'Avoid social media for focused productivity', 'productivity', 'habit', '7_days', '📵'),
  ('Early Wake Up', 'Wake up at 6 AM every day', 'productivity', 'habit', '21_days', '⏰'),
  ('Gratitude Journal', 'Write 3 things you''re grateful for', 'wellness', 'habit', '30_days', '🙏'),
  ('Connect with Friends', 'Reach out to a friend daily', 'social', 'habit', '7_days', '👋'),
  ('Healthy Eating', 'Eat balanced meals with vegetables', 'fitness', 'habit', '21_days', '🥗'),
  ('Evening Reflection', 'Reflect on your day for 5 minutes', 'wellness', 'habit', '21_days', '📝'),
  ('Learn Language', 'Practice a new language daily', 'learning', 'goal', '30_days', '🌍');

-- Update timestamp trigger for user_gamification
CREATE TRIGGER update_user_gamification_updated_at
BEFORE UPDATE ON public.user_gamification
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();