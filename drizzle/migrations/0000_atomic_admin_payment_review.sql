CREATE OR REPLACE FUNCTION public.review_payment_request(_payment_id uuid, _action text, _reviewer_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment public.payment_requests%ROWTYPE;
  v_days integer;
  v_now timestamptz := now();
BEGIN
  IF _action NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid payment action';
  END IF;

  IF NOT public.has_role(_reviewer_id, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  SELECT * INTO v_payment
  FROM public.payment_requests
  WHERE id = _payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment request not found';
  END IF;

  IF v_payment.status <> 'pending' THEN
    RAISE EXCEPTION 'Payment request has already been reviewed';
  END IF;

  IF _action = 'approved' THEN
    v_days := CASE v_payment.plan
      WHEN 'monthly' THEN 30
      WHEN 'quarterly' THEN 90
      WHEN 'yearly' THEN 365
      ELSE NULL
    END;
    IF v_days IS NULL THEN
      RAISE EXCEPTION 'Invalid subscription plan';
    END IF;

    INSERT INTO public.subscriptions (
      user_id, plan, status, trial_ends_at, starts_at, ends_at, payment_id, updated_at
    ) VALUES (
      v_payment.user_id, v_payment.plan, 'active', NULL, v_now,
      v_now + make_interval(days => v_days), v_payment.id, v_now
    )
    ON CONFLICT (user_id) DO UPDATE SET
      plan = EXCLUDED.plan,
      status = EXCLUDED.status,
      trial_ends_at = NULL,
      starts_at = EXCLUDED.starts_at,
      ends_at = EXCLUDED.ends_at,
      payment_id = EXCLUDED.payment_id,
      updated_at = EXCLUDED.updated_at;
  END IF;

  UPDATE public.payment_requests
  SET status = _action,
      reviewed_by = _reviewer_id,
      reviewed_at = v_now
  WHERE id = _payment_id;

  RETURN jsonb_build_object('payment_id', _payment_id, 'status', _action);
END;
$$;

REVOKE ALL ON FUNCTION public.review_payment_request(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.review_payment_request(uuid, text, uuid) TO service_role;