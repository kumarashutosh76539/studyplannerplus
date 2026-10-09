CREATE OR REPLACE FUNCTION public.replace_study_schedule(_exam_id uuid, _tasks jsonb, _rest_days jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_exam public.exams%ROWTYPE; v_plan jsonb;
BEGIN
  SELECT * INTO v_exam FROM public.exams WHERE id = _exam_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exam not found or access denied'; END IF;
  IF COALESCE((v_exam.study_plan->>'schedule_version')::int, 0) >= 2 THEN RETURN jsonb_build_object('success', true, 'unchanged', true); END IF;
  IF jsonb_typeof(_tasks) <> 'array' OR jsonb_array_length(_tasks) > 10000 THEN RAISE EXCEPTION 'Invalid schedule'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(_tasks) t WHERE t->>'topic' IS NULL OR t->>'subject' IS NULL OR (t->>'date')::date < current_date OR (t->>'date')::date > v_exam.exam_date) THEN RAISE EXCEPTION 'Invalid task dates or content'; END IF;
  DELETE FROM public.daily_tasks d WHERE d.exam_id = _exam_id AND d.user_id = auth.uid()
    AND d.status = 'pending' AND d.quiz_score IS NULL AND d.completed_at IS NULL AND d.failed_at IS NULL AND NOT d.is_pending_redo
    AND NOT EXISTS (SELECT 1 FROM public.quiz_results q WHERE q.task_id = d.id)
    AND (d.task_date >= current_date OR d.topic ~* '^(practice|revision|weekly revision|comprehensive revision|final revision|full mock test|mock test|rest day|exam day|अभ्यास|पुनरीक्षण|पूर्ण मॉक परीक्षा|विश्राम दिवस|परीक्षा दिवस)');
  INSERT INTO public.daily_tasks (exam_id, user_id, task_date, topic, subject, status)
    SELECT _exam_id, auth.uid(), (t->>'date')::date, t->>'topic', t->>'subject', 'pending'
    FROM jsonb_array_elements(_tasks) t;
  SELECT jsonb_build_object('schedule_version', 2, 'rest_days', _rest_days, 'tasks', COALESCE(jsonb_agg(jsonb_build_object('date', task_date, 'topic', topic, 'subject', subject) ORDER BY task_date), '[]'::jsonb)) INTO v_plan
    FROM public.daily_tasks WHERE exam_id = _exam_id AND user_id = auth.uid();
  UPDATE public.exams SET study_plan = v_plan WHERE id = _exam_id AND user_id = auth.uid();
  RETURN jsonb_build_object('success', true, 'study_plan', v_plan);
END; $$;
REVOKE ALL ON FUNCTION public.replace_study_schedule(uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.replace_study_schedule(uuid, jsonb, jsonb) TO authenticated;
COMMENT ON FUNCTION public.replace_study_schedule(uuid, jsonb, jsonb) IS 'Owner-only, atomic versioned schedule repair preserving attempted tasks and quiz history.';