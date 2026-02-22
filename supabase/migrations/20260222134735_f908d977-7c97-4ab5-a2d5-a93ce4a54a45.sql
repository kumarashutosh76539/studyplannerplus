
-- Add medium (language) column to exams
ALTER TABLE public.exams ADD COLUMN medium text NOT NULL DEFAULT 'english';

-- Add failed_at timestamp to daily_tasks for 3-hour retry logic
ALTER TABLE public.daily_tasks ADD COLUMN failed_at timestamp with time zone;
