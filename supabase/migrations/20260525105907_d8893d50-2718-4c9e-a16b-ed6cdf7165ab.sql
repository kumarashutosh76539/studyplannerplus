
CREATE OR REPLACE FUNCTION public.claim_referral_by_code(_code text, _new_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_id uuid;
  v_existing uuid;
  v_referrer_sub record;
  v_days int := 3;
  v_ref_new_end timestamptz;
BEGIN
  IF _code IS NULL OR length(_code) < 4 THEN
    RETURN jsonb_build_object('success', false, 'reason', 'invalid_code');
  END IF;

  SELECT user_id INTO v_referrer_id FROM public.profiles WHERE referral_code = lower(_code) LIMIT 1;
  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'code_not_found');
  END IF;

  IF v_referrer_id = _new_user_id THEN
    RETURN jsonb_build_object('success', false, 'reason', 'self_referral');
  END IF;

  SELECT id INTO v_existing FROM public.referrals WHERE referred_user_id = _new_user_id LIMIT 1;
  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'already_claimed');
  END IF;

  INSERT INTO public.referrals (referrer_id, referred_user_id, referral_code, days_awarded)
  VALUES (v_referrer_id, _new_user_id, lower(_code), v_days);

  -- Extend referrer's subscription only
  SELECT * INTO v_referrer_sub FROM public.subscriptions WHERE user_id = v_referrer_id LIMIT 1;
  IF v_referrer_sub.id IS NOT NULL THEN
    IF v_referrer_sub.status = 'active' AND v_referrer_sub.ends_at IS NOT NULL THEN
      v_ref_new_end := GREATEST(v_referrer_sub.ends_at, now()) + (v_days || ' days')::interval;
      UPDATE public.subscriptions SET ends_at = v_ref_new_end, updated_at = now() WHERE id = v_referrer_sub.id;
    ELSE
      v_ref_new_end := GREATEST(COALESCE(v_referrer_sub.trial_ends_at, now()), now()) + (v_days || ' days')::interval;
      UPDATE public.subscriptions
        SET trial_ends_at = v_ref_new_end,
            status = CASE WHEN status = 'expired' THEN 'trial' ELSE status END,
            updated_at = now()
        WHERE id = v_referrer_sub.id;
    END IF;
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    v_referrer_id,
    '🎁 You earned ' || v_days || ' bonus days!',
    'A friend just joined StudyPlanner+ using your referral link. Enjoy ' || v_days || ' extra days on your plan.',
    'success'
  );

  RETURN jsonb_build_object('success', true, 'days_awarded', v_days);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) TO service_role;
