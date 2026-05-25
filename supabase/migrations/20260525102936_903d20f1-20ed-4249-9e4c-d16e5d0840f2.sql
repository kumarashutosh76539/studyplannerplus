
-- Lock down email_otps: service role (used by edge functions) bypasses RLS,
-- so removing anon policies fully secures the table.
DROP POLICY IF EXISTS "Allow select for anon" ON public.email_otps;
DROP POLICY IF EXISTS "Allow update for anon" ON public.email_otps;
DROP POLICY IF EXISTS "Allow delete for anon" ON public.email_otps;
DROP POLICY IF EXISTS "Allow insert for anon" ON public.email_otps;

-- Prevent privilege escalation: users must not update their own subscription row.
DROP POLICY IF EXISTS "Users can update own subscription" ON public.subscriptions;

-- daily_quotes: service role bypasses RLS, so this overly permissive
-- INSERT policy is unnecessary. Admins still have manage rights via service role.
DROP POLICY IF EXISTS "Service role can insert quotes" ON public.daily_quotes;
