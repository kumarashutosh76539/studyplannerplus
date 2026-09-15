CREATE TABLE public.firebase_push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT true,
  streak_alert boolean NOT NULL DEFAULT true,
  reminder_hour smallint NOT NULL DEFAULT 20 CHECK (reminder_hour BETWEEN 0 AND 23),
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  last_streak_sent_date date,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.firebase_push_tokens TO authenticated;
GRANT ALL ON public.firebase_push_tokens TO service_role;
ALTER TABLE public.firebase_push_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own Firebase push tokens"
ON public.firebase_push_tokens
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
CREATE INDEX firebase_push_tokens_user_enabled_idx
ON public.firebase_push_tokens (user_id, enabled, streak_alert);
CREATE TRIGGER update_firebase_push_tokens_updated_at
BEFORE UPDATE ON public.firebase_push_tokens
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();