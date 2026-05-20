CREATE TABLE public.guard_audit_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  decision TEXT NOT NULL,
  status TEXT,
  plan TEXT,
  trial_ends_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_guard_audit_created_at ON public.guard_audit_log (created_at DESC);
CREATE INDEX idx_guard_audit_user_id ON public.guard_audit_log (user_id);

ALTER TABLE public.guard_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own guard logs"
  ON public.guard_audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all guard logs"
  ON public.guard_audit_log
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
