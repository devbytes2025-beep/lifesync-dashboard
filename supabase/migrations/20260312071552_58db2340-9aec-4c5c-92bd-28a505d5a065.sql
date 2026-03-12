-- Allow users to delete their own gamification data for reset
CREATE POLICY "Users can delete their own gamification"
ON public.user_gamification FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own badges"
ON public.user_badges FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own XP history"
ON public.xp_history FOR DELETE
TO authenticated
USING (auth.uid() = user_id);