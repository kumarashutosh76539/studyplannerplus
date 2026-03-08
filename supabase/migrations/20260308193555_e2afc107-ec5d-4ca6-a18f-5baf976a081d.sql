
CREATE TABLE public.mock_test_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  exam_id UUID NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL DEFAULT 30,
  accuracy INTEGER NOT NULL DEFAULT 0,
  learning_score INTEGER NOT NULL DEFAULT 0,
  speed_rating TEXT NOT NULL DEFAULT 'average',
  confidence INTEGER NOT NULL DEFAULT 0,
  avg_time_per_question NUMERIC NOT NULL DEFAULT 0,
  total_time_taken INTEGER NOT NULL DEFAULT 0,
  timed_out INTEGER NOT NULL DEFAULT 0,
  topic_stats JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.mock_test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own mock test results"
  ON public.mock_test_results
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all mock test results"
  ON public.mock_test_results
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));
