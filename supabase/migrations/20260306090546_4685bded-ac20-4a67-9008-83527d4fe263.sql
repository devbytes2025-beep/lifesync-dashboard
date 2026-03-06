
-- Add missing DELETE policy for moods table
CREATE POLICY "Users can delete their own moods" ON public.moods
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Add missing DELETE policy for user_affirmations table
CREATE POLICY "Users can delete their own affirmations" ON public.user_affirmations
FOR DELETE TO authenticated
USING (auth.uid() = user_id);
