
-- Daily motivational quotes table
CREATE TABLE public.daily_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_date date NOT NULL UNIQUE,
  text text NOT NULL,
  author text NOT NULL DEFAULT 'Unknown',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.daily_quotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read daily quotes" ON public.daily_quotes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Service role can insert quotes" ON public.daily_quotes
  FOR INSERT WITH CHECK (true);

-- Pending mock tests table (for 7-day access)
CREATE TABLE public.pending_mock_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  task_date date NOT NULL,
  topics text[] NOT NULL DEFAULT '{}',
  subjects text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending',
  expires_at date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE(user_id, exam_id, task_date)
);

ALTER TABLE public.pending_mock_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own pending mock tests" ON public.pending_mock_tests
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
