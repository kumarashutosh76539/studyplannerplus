
-- AI usage log
CREATE TABLE public.ai_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name text NOT NULL,
  provider text NOT NULL,
  model text,
  success boolean NOT NULL DEFAULT true,
  status_code integer,
  error text,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ai_usage_log_created_at ON public.ai_usage_log(created_at DESC);
CREATE INDEX idx_ai_usage_log_function ON public.ai_usage_log(function_name);
CREATE INDEX idx_ai_usage_log_provider ON public.ai_usage_log(provider);

ALTER TABLE public.ai_usage_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all ai usage"
ON public.ai_usage_log FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- API key management
CREATE TABLE public.app_api_keys (
  key_name text PRIMARY KEY,
  key_value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.app_api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage api keys"
ON public.app_api_keys FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
