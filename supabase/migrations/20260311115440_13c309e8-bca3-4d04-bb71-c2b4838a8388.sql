
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    username_value TEXT;
BEGIN
    username_value := COALESCE(NEW.raw_user_meta_data ->> 'username', split_part(NEW.email, '@', 1));
    
    IF LENGTH(username_value) < 3 OR LENGTH(username_value) > 50 THEN
        RAISE EXCEPTION 'Username must be between 3 and 50 characters';
    END IF;
    
    IF username_value !~ '^[a-zA-Z0-9_-]+$' THEN
        RAISE EXCEPTION 'Username can only contain letters, numbers, underscore, and hyphen';
    END IF;

    INSERT INTO public.profiles (id, username, email, secret_key)
    VALUES (
        NEW.id,
        username_value,
        NEW.email,
        encode(extensions.gen_random_bytes(32), 'hex')
    );
    
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'user');
    
    RETURN NEW;
END;
$function$;
