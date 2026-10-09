CREATE OR REPLACE FUNCTION public.configure_streak_schedule(_url text, _secret text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _url IS NULL OR _url !~ '^https://[a-z0-9]+\.supabase\.co/functions/v1/send-streak-alerts$' OR _secret IS NULL OR length(_secret) < 32 THEN
    RAISE EXCEPTION 'Invalid streak schedule configuration';
  END IF;
  PERFORM cron.schedule('send-streak-alerts-hourly', '0 * * * *', format(
    'SELECT net.http_post(url := %L, headers := %L::jsonb, body := %L::jsonb, timeout_milliseconds := 60000);',
    _url, jsonb_build_object('Content-Type','application/json','x-streak-cron-secret',_secret)::text, '{}'
  ));
END;
$$;
REVOKE ALL ON FUNCTION public.configure_streak_schedule(text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.configure_streak_schedule(text,text) TO service_role;