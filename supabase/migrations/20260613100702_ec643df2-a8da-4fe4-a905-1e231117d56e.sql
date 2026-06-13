
-- 1. Drop broad admin SELECT policies that leaked other users' data into normal pages
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all tasks" ON public.tasks;
DROP POLICY IF EXISTS "Admins can view all task_completions" ON public.task_completions;
DROP POLICY IF EXISTS "Admins can view all todos" ON public.todos;
DROP POLICY IF EXISTS "Admins can view all expenses" ON public.expenses;
DROP POLICY IF EXISTS "Admins can view all challenges" ON public.challenges;
DROP POLICY IF EXISTS "Admins can view all moods" ON public.moods;
DROP POLICY IF EXISTS "Admins can view all sessions" ON public.sessions;
DROP POLICY IF EXISTS "Admins can view all gamification" ON public.user_gamification;
DROP POLICY IF EXISTS "Admins can view all diary entries" ON public.diary_entries;
DROP POLICY IF EXISTS "Admins can view all user_roles" ON public.user_roles;

-- 2. Security-definer admin functions (only the admin panel uses these)

-- Global stats for AdminDashboard
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _result jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  SELECT jsonb_build_object(
    'total_users',     (SELECT count(*) FROM public.profiles),
    'active_sessions', (SELECT count(*) FROM public.sessions WHERE is_active = true),
    'total_tasks',     (SELECT count(*) FROM public.tasks),
    'total_todos',     (SELECT count(*) FROM public.todos),
    'total_expenses',  (SELECT count(*) FROM public.expenses),
    'total_challenges',(SELECT count(*) FROM public.challenges),
    'total_diary',     (SELECT count(*) FROM public.diary_entries),
    'open_alerts',     (SELECT count(*) FROM public.seo_alerts WHERE resolved_at IS NULL)
  ) INTO _result;

  RETURN _result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated;

-- User list for AdminUsers
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  id uuid,
  username text,
  email text,
  avatar_url text,
  created_at timestamptz,
  is_admin boolean
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.email,
    p.avatar_url,
    p.created_at,
    EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role = 'admin'::app_role) AS is_admin
  FROM public.profiles p
  ORDER BY p.created_at DESC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_list_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;

-- Per-user overview for AdminUserDetail
CREATE OR REPLACE FUNCTION public.admin_user_overview(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _profile jsonb;
  _counts jsonb;
  _gam jsonb;
  _sessions jsonb;
  _tasks jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  SELECT to_jsonb(p) INTO _profile
  FROM (
    SELECT id, username, email, avatar_url, bio, created_at, date_of_birth, gender
    FROM public.profiles WHERE id = _user_id
  ) p;

  SELECT jsonb_build_object(
    'tasks',      (SELECT count(*) FROM public.tasks WHERE user_id = _user_id),
    'todos',      (SELECT count(*) FROM public.todos WHERE user_id = _user_id),
    'expenses',   (SELECT count(*) FROM public.expenses WHERE user_id = _user_id),
    'challenges', (SELECT count(*) FROM public.challenges WHERE user_id = _user_id),
    'diary',      (SELECT count(*) FROM public.diary_entries WHERE user_id = _user_id),
    'sessions',   (SELECT count(*) FROM public.sessions WHERE user_id = _user_id)
  ) INTO _counts;

  SELECT to_jsonb(g) INTO _gam
  FROM (
    SELECT total_xp, current_level, total_badges
    FROM public.user_gamification WHERE user_id = _user_id
  ) g;

  SELECT COALESCE(jsonb_agg(s ORDER BY s.last_activity DESC), '[]'::jsonb) INTO _sessions
  FROM (
    SELECT device_name, ip_address::text AS ip_address, last_activity, is_active, created_at
    FROM public.sessions WHERE user_id = _user_id
    ORDER BY last_activity DESC NULLS LAST
    LIMIT 5
  ) s;

  SELECT COALESCE(jsonb_agg(t ORDER BY t.created_at DESC), '[]'::jsonb) INTO _tasks
  FROM (
    SELECT name, category, streak_count, best_streak, is_active, created_at
    FROM public.tasks WHERE user_id = _user_id
    ORDER BY created_at DESC
    LIMIT 5
  ) t;

  RETURN jsonb_build_object(
    'profile', _profile,
    'counts', _counts,
    'gamification', _gam,
    'recent_sessions', _sessions,
    'recent_tasks', _tasks
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_user_overview(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_user_overview(uuid) TO authenticated;
