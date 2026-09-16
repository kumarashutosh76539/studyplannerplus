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
    AND trial_ends_at <= (now() + interval '5 days')
    AND trial_ends_at >= now()
  );