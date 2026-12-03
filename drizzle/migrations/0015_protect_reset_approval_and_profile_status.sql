CREATE OR REPLACE FUNCTION public.approve_password_reset(_id uuid)
RETURNS public.password_reset_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  r public.password_reset_requests;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only super admins can approve resets';
  END IF;

  SELECT * INTO r
  FROM public.password_reset_requests
  WHERE id = _id AND status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reset request is no longer pending';
  END IF;

  IF r.user_id IS NOT NULL AND r.user_id = auth.uid() THEN
    RAISE EXCEPTION 'Super admins cannot approve their own password reset';
  END IF;

  UPDATE public.password_reset_requests
  SET status = 'approved', decided_by = auth.uid(), decided_at = now()
  WHERE id = _id AND status = 'pending'
  RETURNING * INTO r;

  IF r.user_id IS NOT NULL THEN
    UPDATE public.profiles SET reset_approved = true WHERE id = r.user_id;
  END IF;

  PERFORM public.log_admin_action(
    'approve_password_reset',
    'password_reset_requests',
    _id::text,
    NULL,
    to_jsonb(r)
  );
  RETURN r;
END;
$function$;

CREATE OR REPLACE FUNCTION public.guard_profile_self_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NEW.reset_approved IS DISTINCT FROM OLD.reset_approved
     AND NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only super admins can change password reset approval';
  END IF;

  IF NEW.id IS NOT DISTINCT FROM auth.uid() THEN
    NEW.is_active := OLD.is_active;
  END IF;

  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  NEW.reset_approved := OLD.reset_approved;
  NEW.is_active      := OLD.is_active;
  IF OLD.delete_requested = true AND NEW.delete_requested = false THEN
    NEW.delete_requested := true;
  END IF;
  NEW.email := OLD.email;
  RETURN NEW;
END;
$function$;