-- Create table for storing streak break explanations
CREATE TABLE public.streak_break_explanations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  break_date DATE NOT NULL,
  explanation TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.streak_break_explanations ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own streak explanations"
  ON public.streak_break_explanations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own streak explanations"
  ON public.streak_break_explanations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own streak explanations"
  ON public.streak_break_explanations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own streak explanations"
  ON public.streak_break_explanations FOR DELETE
  USING (auth.uid() = user_id);

-- Create unique constraint to prevent duplicate explanations for same task/date
CREATE UNIQUE INDEX idx_streak_break_unique ON public.streak_break_explanations(user_id, task_id, break_date);