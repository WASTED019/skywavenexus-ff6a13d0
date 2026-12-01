DROP POLICY IF EXISTS "Active customers read own requests" ON public.service_requests;
DROP POLICY IF EXISTS "Admins read all requests" ON public.service_requests;

CREATE POLICY "Active customers and admins read requests"
  ON public.service_requests
  FOR SELECT
  TO authenticated
  USING (
    (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR (
      user_id = (SELECT auth.uid())
      AND EXISTS (
        SELECT 1
        FROM public.profiles AS profile
        WHERE profile.id = (SELECT auth.uid())
          AND profile.is_active = true
          AND profile.delete_requested = false
      )
    )
  );