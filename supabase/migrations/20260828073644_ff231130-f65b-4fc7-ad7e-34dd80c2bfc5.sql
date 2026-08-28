-- Lock down internal SECURITY DEFINER functions
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.generate_referral_code() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_referral_by_code(text, uuid) FROM anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;

-- Hourly reminder job
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.unschedule('send-daily-reminders-hourly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-daily-reminders-hourly');

SELECT cron.schedule(
  'send-daily-reminders-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://nvkwbbcioveslssscjad.supabase.co/functions/v1/send-daily-reminders',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im52a3diYmNpb3Zlc2xzc3NjamFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2ODMyMDcsImV4cCI6MjA4NzI1OTIwN30.EJ6p5pdTMAgw-s6F8kYiyT7vS378LUELgMonHYTxC1U"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);