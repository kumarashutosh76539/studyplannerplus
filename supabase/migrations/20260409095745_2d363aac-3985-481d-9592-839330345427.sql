
CREATE TABLE public.ai_content_cache (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  content_type TEXT NOT NULL,
  cache_key TEXT NOT NULL UNIQUE,
  exam_name TEXT NOT NULL,
  topic TEXT NOT NULL,
  medium TEXT NOT NULL DEFAULT 'english',
  content JSONB NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '30 days')
);

CREATE INDEX idx_ai_content_cache_key ON public.ai_content_cache (cache_key);
CREATE INDEX idx_ai_content_cache_type ON public.ai_content_cache (content_type);

ALTER TABLE public.ai_content_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read cache"
ON public.ai_content_cache
FOR SELECT
TO authenticated
USING (true);
