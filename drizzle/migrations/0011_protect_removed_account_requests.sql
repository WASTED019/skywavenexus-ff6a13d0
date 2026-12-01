CREATE OR REPLACE FUNCTION public.request_password_reset(_identifier text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_email text;
  v_user_id uuid;
  v_id uuid;
  v_recent int;
BEGIN
  IF _identifier IS NULL OR length(trim(_identifier)) < 3 THEN
    RAISE EXCEPTION 'identifier required';
  END IF;

  SELECT count(*) INTO v_recent
  FROM public.password_reset_requests
  WHERE identifier = lower(trim(_identifier))
    AND requested_at > now() - interval '15 minutes';
  IF v_recent >= 3 THEN
    RETURN NULL;
  END IF;

  v_email := public.resolve_login_email(_identifier);
  IF v_email IS NOT NULL THEN
    SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_email) LIMIT 1;
  END IF;

  INSERT INTO public.password_reset_requests (identifier, email, user_id)
  VALUES (lower(trim(_identifier)), v_email, v_user_id)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;

DROP POLICY IF EXISTS "Customers read own requests" ON public.service_requests;
CREATE POLICY "Active customers read own requests"
  ON public.service_requests
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS profile
      WHERE profile.id = (SELECT auth.uid())
        AND profile.is_active = true
        AND profile.delete_requested = false
    )
  );