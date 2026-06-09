
-- 1. user_secrets: add explicit self-read policy (writes stay locked)
CREATE POLICY "Users can read own secret"
ON public.user_secrets FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Remove client DELETE on gamification-integrity tables
DROP POLICY IF EXISTS "Users can delete own badges" ON public.user_badges;
DROP POLICY IF EXISTS "Users can delete their own badges" ON public.user_badges;
DROP POLICY IF EXISTS "Users can delete own gamification" ON public.user_gamification;
DROP POLICY IF EXISTS "Users can delete their own gamification" ON public.user_gamification;

-- 3. Lock down SECURITY DEFINER functions: revoke from PUBLIC/anon, grant only where needed
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.get_my_secret_key() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.validate_secret_key(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.award_xp(uuid, integer, text, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.award_badge(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.check_and_award_badges(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.claim_admin_role() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_exists() FROM PUBLIC, anon;

-- Ensure authenticated keeps access to the functions called from the app
GRANT EXECUTE ON FUNCTION public.get_my_secret_key() TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_secret_key(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp(uuid, integer, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_badge(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_award_badges(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_admin_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_exists() TO authenticated;
