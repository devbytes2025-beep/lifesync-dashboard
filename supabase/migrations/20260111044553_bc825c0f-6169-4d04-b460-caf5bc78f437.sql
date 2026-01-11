-- Add rescues columns to challenges table
ALTER TABLE public.challenges 
ADD COLUMN IF NOT EXISTS rescues_used integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS rescues_allowed integer DEFAULT 1;

-- Create table for daily challenge marks
CREATE TABLE public.challenge_daily_marks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
    user_id uuid NOT NULL,
    mark_date date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE(challenge_id, mark_date)
);

-- Enable RLS
ALTER TABLE public.challenge_daily_marks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own marks" ON public.challenge_daily_marks
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own marks" ON public.challenge_daily_marks
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own marks" ON public.challenge_daily_marks
    FOR DELETE USING (auth.uid() = user_id);