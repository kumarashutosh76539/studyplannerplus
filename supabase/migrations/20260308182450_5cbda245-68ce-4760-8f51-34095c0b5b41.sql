CREATE TABLE public.saved_topic_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  subject TEXT,
  plan_content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_topic_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own saved plans"
  ON public.saved_topic_plans
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);