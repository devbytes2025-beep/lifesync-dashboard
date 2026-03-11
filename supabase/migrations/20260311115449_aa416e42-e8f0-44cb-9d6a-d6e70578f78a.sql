
-- Remove direct INSERT on xp_history (RPCs use SECURITY DEFINER, bypass RLS)
DROP POLICY IF EXISTS "Users can insert their own XP history" ON public.xp_history;

-- Remove direct INSERT on user_badges (RPCs use SECURITY DEFINER, bypass RLS)
DROP POLICY IF EXISTS "Users can insert their own badges" ON public.user_badges;

-- Remove direct UPDATE on user_gamification (RPCs use SECURITY DEFINER, bypass RLS)
DROP POLICY IF EXISTS "Users can update their own gamification" ON public.user_gamification;

-- Remove direct INSERT on user_gamification (the award_xp RPC creates it via SECURITY DEFINER)
DROP POLICY IF EXISTS "Users can insert their own gamification" ON public.user_gamification;
