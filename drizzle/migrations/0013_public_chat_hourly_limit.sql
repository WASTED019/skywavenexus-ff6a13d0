CREATE TABLE public.public_chat_rate_limits (
  visitor_hash text PRIMARY KEY CHECK (visitor_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz NOT NULL,
  message_count integer NOT NULL CHECK (message_count BETWEEN 1 AND 21),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.statement_timestamp()
);
GRANT ALL ON public.public_chat_rate_limits TO service_role;
ALTER TABLE public.public_chat_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE INDEX public_chat_rate_limits_updated_at_idx ON public.public_chat_rate_limits (updated_at);

CREATE OR REPLACE FUNCTION public.consume_public_chat_slot(_visitor_hash text)
RETURNS TABLE (allowed boolean, retry_after_seconds integer, remaining integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := pg_catalog.statement_timestamp();
  v_window_started_at timestamptz;
  v_message_count integer;
BEGIN
  IF _visitor_hash IS NULL OR _visitor_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid visitor token';
  END IF;

  INSERT INTO public.public_chat_rate_limits AS current_limit
    (visitor_hash, window_started_at, message_count, updated_at)
  VALUES (_visitor_hash, v_now, 1, v_now)
  ON CONFLICT (visitor_hash) DO UPDATE SET
    window_started_at = CASE
      WHEN current_limit.window_started_at <= v_now - interval '1 hour' THEN v_now
      ELSE current_limit.window_started_at
    END,
    message_count = CASE
      WHEN current_limit.window_started_at <= v_now - interval '1 hour' THEN 1
      WHEN current_limit.message_count < 21 THEN current_limit.message_count + 1
      ELSE 21
    END,
    updated_at = v_now
  RETURNING current_limit.window_started_at, current_limit.message_count
  INTO v_window_started_at, v_message_count;

  IF v_message_count <= 20 THEN
    allowed := true;
    retry_after_seconds := 0;
    remaining := 20 - v_message_count;
  ELSE
    allowed := false;
    remaining := 0;
    retry_after_seconds := pg_catalog.ceil(
      pg_catalog.date_part('epoch', v_window_started_at + interval '1 hour' - v_now)
    )::integer;
    IF retry_after_seconds < 1 THEN
      retry_after_seconds := 1;
    END IF;
  END IF;

  RETURN NEXT;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_public_chat_slot(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_public_chat_slot(text) TO service_role;