-- ============ SEASONS ============
CREATE TABLE IF NOT EXISTS public.seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.seasons TO authenticated;
GRANT ALL ON public.seasons TO service_role;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Seasons are readable by authenticated users"
  ON public.seasons FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.season_xp (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  xp integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (season_id, user_id)
);

GRANT SELECT ON public.season_xp TO authenticated;
GRANT ALL ON public.season_xp TO service_role;
ALTER TABLE public.season_xp ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own season xp"
  ON public.season_xp FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER update_season_xp_updated_at
  BEFORE UPDATE ON public.season_xp
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ LEVEL CURVE HELPERS ============
CREATE OR REPLACE FUNCTION public.level_xp_required(_level integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT (100 + GREATEST(_level - 1, 0) * 50)::integer;
$$;

CREATE OR REPLACE FUNCTION public.xp_to_reach_level(_level integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT (100 * (_level - 1) + 25 * (_level - 1) * (_level - 2))::integer;
$$;

CREATE OR REPLACE FUNCTION public.level_from_xp(_xp integer)
RETURNS integer LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
  _level integer := 1;
BEGIN
  WHILE COALESCE(_xp, 0) >= public.xp_to_reach_level(_level + 1) LOOP
    _level := _level + 1;
    IF _level > 500 THEN EXIT; END IF;
  END LOOP;
  RETURN _level;
END;
$$;

-- ============ SEASON HELPERS ============
CREATE OR REPLACE FUNCTION public.ensure_current_season()
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _id uuid;
  _start date := date_trunc('month', now())::date;
  _end date := (date_trunc('month', now()) + interval '1 month - 1 day')::date;
BEGIN
  SELECT id INTO _id FROM public.seasons
  WHERE starts_on = _start AND ends_on = _end LIMIT 1;

  IF _id IS NULL THEN
    UPDATE public.seasons SET is_active = false WHERE is_active = true;
    INSERT INTO public.seasons (name, starts_on, ends_on, is_active)
    VALUES (to_char(now(), 'Mon YYYY') || ' Season', _start, _end, true)
    RETURNING id INTO _id;
  END IF;

  RETURN _id;
END;
$$;

CREATE OR REPLACE FUNCTION public.season_leaderboard(_limit integer DEFAULT 25)
RETURNS TABLE (
  rank bigint,
  user_id uuid,
  username text,
  avatar_url text,
  xp integer,
  level integer,
  is_me boolean
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _season uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT s.id INTO _season FROM public.seasons s
  WHERE now()::date BETWEEN s.starts_on AND s.ends_on
  ORDER BY s.starts_on DESC LIMIT 1;

  RETURN QUERY
  SELECT ROW_NUMBER() OVER (ORDER BY sx.xp DESC, sx.updated_at ASC) AS rank,
         sx.user_id,
         COALESCE(p.username, 'Anonymous')::text,
         p.avatar_url::text,
         sx.xp,
         public.level_from_xp(COALESCE(g.total_xp, 0)),
         sx.user_id = auth.uid()
  FROM public.season_xp sx
  LEFT JOIN public.profiles p ON p.id = sx.user_id
  LEFT JOIN public.user_gamification g ON g.user_id = sx.user_id
  WHERE sx.season_id = _season AND sx.xp > 0
  ORDER BY sx.xp DESC, sx.updated_at ASC
  LIMIT GREATEST(COALESCE(_limit, 25), 1);
END;
$$;

-- ============ AWARD XP (curved levels + season tracking) ============
CREATE OR REPLACE FUNCTION public.award_xp(_user_id uuid, _amount integer, _source text, _source_id uuid DEFAULT NULL::uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _gamification record;
  _new_total_xp integer;
  _old_level integer;
  _new_level integer;
  _xp_for_next integer;
  _season uuid;
  _season_xp integer;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() != _user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF _amount IS NULL OR _amount <= 0 OR _amount > 10000 THEN
    RAISE EXCEPTION 'Invalid XP amount';
  END IF;

  INSERT INTO public.xp_history (user_id, xp_amount, source, source_id)
  VALUES (_user_id, _amount, _source, _source_id);

  SELECT * INTO _gamification FROM public.user_gamification WHERE user_id = _user_id;
  IF NOT FOUND THEN
    INSERT INTO public.user_gamification (user_id) VALUES (_user_id)
    RETURNING * INTO _gamification;
  END IF;

  _new_total_xp := COALESCE(_gamification.total_xp, 0) + _amount;
  _old_level := public.level_from_xp(COALESCE(_gamification.total_xp, 0));
  _new_level := public.level_from_xp(_new_total_xp);
  _xp_for_next := public.level_xp_required(_new_level);

  UPDATE public.user_gamification
  SET total_xp = _new_total_xp,
      current_level = _new_level,
      xp_for_next_level = _xp_for_next,
      updated_at = now()
  WHERE user_id = _user_id;

  -- Season points
  _season := public.ensure_current_season();
  INSERT INTO public.season_xp (season_id, user_id, xp)
  VALUES (_season, _user_id, _amount)
  ON CONFLICT (season_id, user_id)
  DO UPDATE SET xp = public.season_xp.xp + _amount, updated_at = now()
  RETURNING xp INTO _season_xp;

  RETURN jsonb_build_object(
    'amount', _amount,
    'new_total_xp', _new_total_xp,
    'old_level', _old_level,
    'new_level', _new_level,
    'xp_for_next_level', _xp_for_next,
    'xp_into_level', _new_total_xp - public.xp_to_reach_level(_new_level),
    'leveled_up', _new_level > _old_level,
    'season_xp', _season_xp
  );
END;
$$;

-- ============ AWARD TASK XP (streak + combo bonuses) ============
CREATE OR REPLACE FUNCTION public.award_task_xp(_task_id uuid, _completed_date date DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _task record;
  _date date := COALESCE(_completed_date, now()::date);
  _base integer := 10;
  _streak_bonus integer := 0;
  _combo integer := 0;
  _combo_bonus integer := 0;
  _total integer;
  _result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO _task FROM public.tasks WHERE id = _task_id AND user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  _streak_bonus := LEAST(COALESCE(_task.streak_count, 0), 15) * 2;

  SELECT count(*) INTO _combo FROM public.task_completions
  WHERE user_id = auth.uid() AND completed_date = _date;
  _combo_bonus := LEAST(GREATEST(_combo - 1, 0) * 3, 15);

  _total := _base + _streak_bonus + _combo_bonus;

  _result := public.award_xp(auth.uid(), _total, 'task_completion', _task_id);

  RETURN _result || jsonb_build_object(
    'base_xp', _base,
    'streak_bonus', _streak_bonus,
    'combo_bonus', _combo_bonus,
    'combo_count', _combo,
    'streak_count', COALESCE(_task.streak_count, 0)
  );
END;
$$;

-- ============ BACKFILL LEVELS TO NEW CURVE ============
UPDATE public.user_gamification
SET current_level = public.level_from_xp(COALESCE(total_xp, 0)),
    xp_for_next_level = public.level_xp_required(public.level_from_xp(COALESCE(total_xp, 0))),
    updated_at = now();

-- ============ EXECUTE GRANTS ============
REVOKE EXECUTE ON FUNCTION public.ensure_current_season() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.award_task_xp(uuid, date) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.season_leaderboard(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.level_from_xp(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.level_xp_required(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.xp_to_reach_level(integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.award_task_xp(uuid, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.season_leaderboard(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.level_from_xp(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.level_xp_required(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.xp_to_reach_level(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_current_season() TO authenticated;

SELECT public.ensure_current_season();