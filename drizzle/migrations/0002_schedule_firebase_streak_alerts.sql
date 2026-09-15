CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.unschedule('send-streak-alerts-hourly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-streak-alerts-hourly');

SELECT cron.schedule(
  'send-streak-alerts-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://nvkwbbcioveslssscjad.supabase.co/functions/v1/send-streak-alerts',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im52a3diYmNpb3Zlc2xzc3NjamFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2ODMyMDcsImV4cCI6MjA4NzI1OTIwN30.EJ6p5pdTMAgw-s6F8kYiyT7vS378LUELgMonHYTxC1U"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);