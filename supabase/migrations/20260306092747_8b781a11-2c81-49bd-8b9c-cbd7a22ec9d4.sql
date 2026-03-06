
-- Task 1: Server-side secret key validation RPC
CREATE OR REPLACE FUNCTION public.validate_secret_key(_user_id uuid, _candidate_key text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = _user_id
      AND secret_key = _candidate_key
  )
$$;

-- Task 2: Server-side XP awarding RPC
CREATE OR REPLACE FUNCTION public.award_xp(
  _user_id uuid,
  _amount integer,
  _source text,
  _source_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _gamification record;
  _new_total_xp integer;
  _new_level integer;
  _xp_for_next integer;
  _leveled_up boolean := false;
BEGIN
  -- Verify caller is the user
  IF auth.uid() IS NULL OR auth.uid() != _user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Insert XP history
  INSERT INTO public.xp_history (user_id, xp_amount, source, source_id)
  VALUES (_user_id, _amount, _source, _source_id);

  -- Get current gamification record (or create one)
  SELECT * INTO _gamification FROM public.user_gamification WHERE user_id = _user_id;
  
  IF NOT FOUND THEN
    INSERT INTO public.user_gamification (user_id) VALUES (_user_id)
    RETURNING * INTO _gamification;
  END IF;

  _new_total_xp := _gamification.total_xp + _amount;
  _new_level := _gamification.current_level;
  _xp_for_next := _gamification.xp_for_next_level;

  -- Level up calculation
  WHILE _new_total_xp >= _xp_for_next LOOP
    _new_level := _new_level + 1;
    _xp_for_next := floor(100 * power(1.1, _new_level - 1))::integer;
    _leveled_up := true;
  END LOOP;

  -- Update gamification
  UPDATE public.user_gamification
  SET total_xp = _new_total_xp,
      current_level = _new_level,
      xp_for_next_level = _xp_for_next,
      updated_at = now()
  WHERE user_id = _user_id;

  RETURN jsonb_build_object(
    'new_total_xp', _new_total_xp,
    'new_level', _new_level,
    'xp_for_next_level', _xp_for_next,
    'leveled_up', _leveled_up
  );
END;
$$;

-- Server-side badge awarding RPC
CREATE OR REPLACE FUNCTION public.award_badge(
  _user_id uuid,
  _badge_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _badge record;
  _already_has boolean;
BEGIN
  -- Verify caller is the user
  IF auth.uid() IS NULL OR auth.uid() != _user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Check if already has badge
  SELECT EXISTS(
    SELECT 1 FROM public.user_badges WHERE user_id = _user_id AND badge_id = _badge_id
  ) INTO _already_has;

  IF _already_has THEN
    RETURN false;
  END IF;

  -- Get badge info
  SELECT * INTO _badge FROM public.badges WHERE id = _badge_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Award badge
  INSERT INTO public.user_badges (user_id, badge_id) VALUES (_user_id, _badge_id);

  -- Update badge count
  UPDATE public.user_gamification
  SET total_badges = total_badges + 1, updated_at = now()
  WHERE user_id = _user_id;

  -- Award XP for badge
  PERFORM public.award_xp(_user_id, _badge.xp_reward, 'badge', _badge_id);

  RETURN true;
END;
$$;

-- Server-side badge checking RPC  
CREATE OR REPLACE FUNCTION public.check_and_award_badges(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _badge record;
  _total_completions bigint;
  _best_streak integer;
  _awarded text[] := '{}';
BEGIN
  IF auth.uid() IS NULL OR auth.uid() != _user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Get total completions
  SELECT count(*) INTO _total_completions
  FROM public.task_completions WHERE user_id = _user_id;

  -- Get best streak
  SELECT COALESCE(max(best_streak), 0) INTO _best_streak
  FROM public.tasks WHERE user_id = _user_id;

  -- Check each badge
  FOR _badge IN SELECT * FROM public.badges ORDER BY requirement_value ASC LOOP
    -- Skip if already earned
    IF EXISTS(SELECT 1 FROM public.user_badges WHERE user_id = _user_id AND badge_id = _badge.id) THEN
      CONTINUE;
    END IF;

    IF (_badge.requirement_type = 'completions' AND _total_completions >= _badge.requirement_value) OR
       (_badge.requirement_type = 'streak' AND _best_streak >= _badge.requirement_value) THEN
      PERFORM public.award_badge(_user_id, _badge.id);
      _awarded := array_append(_awarded, _badge.name);
    END IF;
  END LOOP;

  RETURN jsonb_build_object('awarded_badges', to_jsonb(_awarded));
END;
$$;
