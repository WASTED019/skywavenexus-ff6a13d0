DROP POLICY IF EXISTS "Public read active showcase" ON public.showcase_items;
CREATE POLICY "Public visitors read active showcase"
ON public.showcase_items
FOR SELECT
TO anon
USING (is_active = true);
CREATE POLICY "Staff read showcase items"
ON public.showcase_items
FOR SELECT
TO authenticated
USING (
  is_active = true
  OR public.has_min_role(auth.uid(), 'staff'::public.app_role)
);