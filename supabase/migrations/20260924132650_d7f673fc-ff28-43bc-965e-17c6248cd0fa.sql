CREATE OR REPLACE FUNCTION public.complete_account_onboarding(
  _user_id uuid,
  _role public.app_role,
  _full_name text,
  _phone text DEFAULT NULL
)
RETURNS public.app_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing_role public.app_role;
BEGIN
  IF _role NOT IN ('driver'::public.app_role, 'vendor'::public.app_role) THEN
    RAISE EXCEPTION 'Only driver or vendor onboarding is allowed';
  END IF;

  IF char_length(btrim(_full_name)) NOT BETWEEN 2 AND 120 THEN
    RAISE EXCEPTION 'Invalid full name';
  END IF;

  IF _phone IS NOT NULL AND char_length(btrim(_phone)) NOT BETWEEN 7 AND 24 THEN
    RAISE EXCEPTION 'Invalid phone';
  END IF;

  SELECT role INTO existing_role
  FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1;

  IF existing_role IS NOT NULL AND existing_role <> _role THEN
    RAISE EXCEPTION 'Account role is already assigned';
  END IF;

  INSERT INTO public.profiles (user_id, full_name, phone, onboarding_completed)
  VALUES (_user_id, btrim(_full_name), NULLIF(btrim(_phone), ''), true)
  ON CONFLICT (user_id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      phone = EXCLUDED.phone,
      onboarding_completed = true;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, _role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN COALESCE(existing_role, _role);
END;
$$;

REVOKE ALL ON FUNCTION public.complete_account_onboarding(uuid, public.app_role, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.complete_account_onboarding(uuid, public.app_role, text, text) FROM anon;
REVOKE ALL ON FUNCTION public.complete_account_onboarding(uuid, public.app_role, text, text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.complete_account_onboarding(uuid, public.app_role, text, text) TO service_role;