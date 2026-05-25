
-- 1. Subscriptions: restrict user INSERT to trial only
DROP POLICY IF EXISTS "Users can insert own subscription" ON public.subscriptions;
CREATE POLICY "Users can insert own trial subscription"
ON public.subscriptions FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND plan = 'trial'
  AND status = 'trial'
  AND ends_at IS NULL
  AND payment_id IS NULL
);

-- 2. Guard audit log: remove user INSERT (service-role only going forward)
DROP POLICY IF EXISTS "Users can insert own guard logs" ON public.guard_audit_log;

-- 3. Realtime: require authenticated subscribers
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'realtime' AND tablename = 'messages') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Authenticated can receive realtime" ON realtime.messages';
    EXECUTE 'CREATE POLICY "Authenticated can receive realtime" ON realtime.messages FOR SELECT TO authenticated USING (true)';
  END IF;
END $$;
