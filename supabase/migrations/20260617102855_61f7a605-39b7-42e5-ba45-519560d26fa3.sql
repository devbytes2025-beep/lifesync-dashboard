
-- Scope all user-data write/read policies to authenticated role only
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('tasks','todos','expenses','diary_entries','diary_images','challenges','moods','sessions','proof_images','task_completions','challenge_daily_marks','streak_break_explanations','user_affirmations','challenge_tasks','profiles','user_secrets','user_gamification','xp_history','user_badges','user_roles')
      AND 'public' = ANY(roles)
  LOOP
    EXECUTE format('ALTER POLICY %I ON %I.%I TO authenticated', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END$$;

-- Add explicit admin-only INSERT policy on seo_alerts
DROP POLICY IF EXISTS "Admins can insert seo alerts" ON public.seo_alerts;
CREATE POLICY "Admins can insert seo alerts"
ON public.seo_alerts
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
