DROP POLICY IF EXISTS "Public quotation items read" ON public.quotation_items;
REVOKE SELECT ON TABLE public.quotation_items FROM anon;
GRANT SELECT ON TABLE public.quotation_items TO authenticated, service_role;

DROP POLICY IF EXISTS "Public can view maintenance status" ON public.system_maintenance;
REVOKE SELECT ON TABLE public.system_maintenance FROM anon;
GRANT SELECT ON TABLE public.system_maintenance TO authenticated, service_role;
CREATE POLICY "Admins can view maintenance status"
ON public.system_maintenance
FOR SELECT
TO authenticated
USING (
  (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
);

DROP POLICY IF EXISTS "Public can submit Davis consultation requests" ON public.davis_consultations;
REVOKE INSERT ON TABLE public.davis_consultations FROM anon;
GRANT INSERT (full_name, organization, email, phone, location, category, consultation_type, challenge_description)
ON TABLE public.davis_consultations TO anon;
GRANT INSERT ON TABLE public.davis_consultations TO authenticated, service_role;
GRANT USAGE ON SEQUENCE public.davis_consultation_seq TO anon;
CREATE POLICY "Public can submit Davis consultation requests"
ON public.davis_consultations
FOR INSERT
TO anon
WITH CHECK (status = 'new' AND internal_notes IS NULL);