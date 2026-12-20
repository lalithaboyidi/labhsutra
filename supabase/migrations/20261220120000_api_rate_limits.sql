CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, action)
);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.api_rate_limits FROM anon, authenticated;
GRANT ALL ON TABLE public.api_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_api_rate_limit(
  p_user_id uuid,
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
  v_now timestamptz := pg_catalog.now();
BEGIN
  IF p_user_id IS NULL OR p_action IS NULL
     OR p_limit < 1 OR p_window_seconds < 1 THEN
    RETURN false;
  END IF;

  INSERT INTO public.api_rate_limits
    (user_id, action, window_started_at, request_count)
  VALUES (p_user_id, p_action, v_now, 1)
  ON CONFLICT (user_id, action)
  DO UPDATE SET
    window_started_at = CASE
      WHEN public.api_rate_limits.window_started_at
        <= v_now - pg_catalog.make_interval(secs => p_window_seconds)
      THEN v_now
      ELSE public.api_rate_limits.window_started_at
    END,
    request_count = CASE
      WHEN public.api_rate_limits.window_started_at
        <= v_now - pg_catalog.make_interval(secs => p_window_seconds)
      THEN 1
      ELSE public.api_rate_limits.request_count + 1
    END
  RETURNING request_count INTO v_count;

  RETURN v_count <= p_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_api_rate_limit(uuid,text,integer,integer)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_api_rate_limit(uuid,text,integer,integer)
TO service_role;
