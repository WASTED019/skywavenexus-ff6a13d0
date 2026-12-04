CREATE TABLE public.cms_content_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL CHECK (content_type IN ('service_line', 'portfolio_item', 'blog_post', 'site_settings')),
  content_key text NOT NULL,
  payload jsonb NOT NULL,
  action text NOT NULL CHECK (action IN ('existing', 'created', 'before_update', 'before_delete')),
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT SELECT ON public.cms_content_versions TO authenticated;
GRANT ALL ON public.cms_content_versions TO service_role;
ALTER TABLE public.cms_content_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read CMS content versions"
  ON public.cms_content_versions
  FOR SELECT
  TO authenticated
  USING ((SELECT public.has_min_role((SELECT auth.uid()), 'staff'::public.app_role)));
CREATE INDEX cms_content_versions_lookup_idx
  ON public.cms_content_versions (content_type, content_key, created_at DESC);

CREATE OR REPLACE FUNCTION public.capture_cms_content_version()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  row_payload jsonb;
  row_key text;
  row_action text;
  actor uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    row_payload := to_jsonb(NEW);
    row_key := row_payload ->> TG_ARGV[1];
    row_action := 'created';
    actor := COALESCE(auth.uid(), NULLIF(row_payload ->> 'updated_by', '')::uuid);
  ELSIF TG_OP = 'UPDATE' THEN
    IF (to_jsonb(OLD) - 'updated_at' - 'updated_by') IS NOT DISTINCT FROM
       (to_jsonb(NEW) - 'updated_at' - 'updated_by') THEN
      RETURN NEW;
    END IF;
    row_payload := to_jsonb(OLD);
    row_key := to_jsonb(NEW) ->> TG_ARGV[1];
    row_action := 'before_update';
    actor := COALESCE(auth.uid(), NULLIF(to_jsonb(NEW) ->> 'updated_by', '')::uuid);
  ELSE
    row_payload := to_jsonb(OLD);
    row_key := row_payload ->> TG_ARGV[1];
    row_action := 'before_delete';
    actor := COALESCE(auth.uid(), NULLIF(row_payload ->> 'updated_by', '')::uuid);
  END IF;

  INSERT INTO public.cms_content_versions (content_type, content_key, payload, action, created_by)
  VALUES (TG_ARGV[0], row_key, row_payload, row_action, actor);

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.capture_cms_content_version() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER service_lines_capture_cms_version
  AFTER INSERT OR UPDATE OR DELETE ON public.service_lines
  FOR EACH ROW EXECUTE FUNCTION public.capture_cms_content_version('service_line', 'slug');
CREATE TRIGGER showcase_items_capture_cms_version
  AFTER INSERT OR UPDATE OR DELETE ON public.showcase_items
  FOR EACH ROW EXECUTE FUNCTION public.capture_cms_content_version('portfolio_item', 'id');
CREATE TRIGGER blog_posts_capture_cms_version
  AFTER INSERT OR UPDATE OR DELETE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.capture_cms_content_version('blog_post', 'id');
CREATE TRIGGER site_settings_capture_cms_version
  AFTER INSERT OR UPDATE OR DELETE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.capture_cms_content_version('site_settings', 'id');

INSERT INTO public.cms_content_versions (content_type, content_key, payload, action, created_by, created_at)
SELECT 'service_line', slug, to_jsonb(row_data), 'existing', updated_by, COALESCE(updated_at, now())
FROM public.service_lines AS row_data;
INSERT INTO public.cms_content_versions (content_type, content_key, payload, action, created_by, created_at)
SELECT 'portfolio_item', id::text, to_jsonb(row_data), 'existing', updated_by, COALESCE(updated_at, now())
FROM public.showcase_items AS row_data;
INSERT INTO public.cms_content_versions (content_type, content_key, payload, action, created_by, created_at)
SELECT 'blog_post', id::text, to_jsonb(row_data), 'existing', updated_by, COALESCE(updated_at, now())
FROM public.blog_posts AS row_data;
INSERT INTO public.cms_content_versions (content_type, content_key, payload, action, created_by, created_at)
SELECT 'site_settings', id, to_jsonb(row_data), 'existing', updated_by, COALESCE(updated_at, now())
FROM public.site_settings AS row_data;