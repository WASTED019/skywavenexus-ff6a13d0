ALTER TABLE public.password_reset_requests
  ADD COLUMN IF NOT EXISTS recovery_token_hash text;

CREATE INDEX IF NOT EXISTS password_reset_requests_recovery_token_hash_idx
  ON public.password_reset_requests (user_id, recovery_token_hash)
  WHERE status = 'approved';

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

DROP POLICY IF EXISTS "Public read showcase" ON public.showcase_items;
CREATE POLICY "Public read active showcase"
  ON public.showcase_items
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    OR (SELECT public.has_min_role((SELECT auth.uid()), 'staff'::public.app_role))
  );