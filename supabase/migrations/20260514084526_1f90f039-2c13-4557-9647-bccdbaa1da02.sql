-- 1. Create locked-down user_secrets table
CREATE TABLE public.user_secrets (
  user_id uuid PRIMARY KEY,
  secret_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_secrets ENABLE ROW LEVEL SECURITY;
-- Intentionally NO policies: only SECURITY DEFINER functions can access this table.

-- 2. Migrate existing secret_keys
INSERT INTO public.user_secrets (user_id, secret_key)
SELECT id, secret_key FROM public.profiles
WHERE secret_key IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

-- 3. Drop secret_key column from profiles
ALTER TABLE public.profiles DROP COLUMN secret_key;

-- 4. SECURITY DEFINER function: user fetches own secret key
CREATE OR REPLACE FUNCTION public.get_my_secret_key()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT secret_key FROM public.user_secrets WHERE user_id = auth.uid()
$$;

-- 5. Replace validate_secret_key to read from user_secrets
CREATE OR REPLACE FUNCTION public.validate_secret_key(_user_id uuid, _candidate_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_secrets
    WHERE user_id = _user_id AND secret_key = _candidate_key
  )
$$;

-- 6. Update handle_new_user to write into user_secrets instead
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  username_value text;
BEGIN
  username_value := COALESCE(NEW.raw_user_meta_data ->> 'username', split_part(NEW.email, '@', 1));

  IF length(username_value) < 3 OR length(username_value) > 50 THEN
    RAISE EXCEPTION 'Username must be between 3 and 50 characters';
  END IF;

  IF username_value !~ '^[a-zA-Z0-9_-]+$' THEN
    RAISE EXCEPTION 'Username can only contain letters, numbers, underscore, and hyphen';
  END IF;

  INSERT INTO public.profiles (id, username, email)
  VALUES (NEW.id, username_value, NEW.email);

  INSERT INTO public.user_secrets (user_id, secret_key)
  VALUES (NEW.id, encode(extensions.gen_random_bytes(32), 'hex'));

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');

  RETURN NEW;
END;
$$;

-- 7. Remove DELETE policy from xp_history (immutable audit)
DROP POLICY IF EXISTS "Users can delete their own XP history" ON public.xp_history;