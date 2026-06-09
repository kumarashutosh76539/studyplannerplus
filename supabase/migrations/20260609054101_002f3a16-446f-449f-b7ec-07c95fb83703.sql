
-- 1. email_otps: explicit deny-all policy for client roles
REVOKE ALL ON public.email_otps FROM anon, authenticated;
DROP POLICY IF EXISTS "Deny all client access to email_otps" ON public.email_otps;
CREATE POLICY "Deny all client access to email_otps"
  ON public.email_otps
  AS RESTRICTIVE
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- 2. page_views: prevent user_id spoofing
DROP POLICY IF EXISTS "Anyone can insert page views" ON public.page_views;
CREATE POLICY "Anyone can insert page views"
  ON public.page_views
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

-- 3. subscriptions: cap trial_ends_at on user self-insert
DROP POLICY IF EXISTS "Users can insert own trial subscription" ON public.subscriptions;
CREATE POLICY "Users can insert own trial subscription"
  ON public.subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND plan = 'trial'
    AND status = 'trial'
    AND ends_at IS NULL
    AND payment_id IS NULL
    AND starts_at IS NULL
    AND trial_ends_at IS NOT NULL
    AND trial_ends_at <= (now() + interval '4 days')
    AND trial_ends_at >= now()
  );
