
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_code text UNIQUE;

CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  code text;
  exists_check boolean;
BEGIN
  LOOP
    code := lower(substr(md5(random()::text || clock_timestamp()::text), 1, 7));
    SELECT EXISTS(SELECT 1 FROM public.profiles WHERE referral_code = code) INTO exists_check;
    IF NOT exists_check THEN
      RETURN code;
    END IF;
  END LOOP;
END;
$$;

UPDATE public.profiles SET referral_code = public.generate_referral_code() WHERE referral_code IS NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, phone_number, date_of_birth, referral_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone_number', NULL),
    CASE 
      WHEN NEW.raw_user_meta_data->>'date_of_birth' IS NOT NULL 
      THEN (NEW.raw_user_meta_data->>'date_of_birth')::date 
      ELSE NULL 
    END,
    public.generate_referral_code()
  );
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL,
  referred_user_id uuid NOT NULL UNIQUE,
  referral_code text NOT NULL,
  days_awarded integer NOT NULL DEFAULT 3,
  status text NOT NULL DEFAULT 'completed',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT referrals_no_self CHECK (referrer_id <> referred_user_id)
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON public.referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred ON public.referrals(referred_user_id);

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their referrals" ON public.referrals;
CREATE POLICY "Users can view their referrals"
ON public.referrals FOR SELECT
TO authenticated
USING (auth.uid() = referrer_id OR auth.uid() = referred_user_id);

DROP POLICY IF EXISTS "Admins can manage referrals" ON public.referrals;
CREATE POLICY "Admins can manage referrals"
ON public.referrals FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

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
  v_new_sub record;
  v_days int := 3;
  v_new_trial_end timestamptz;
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

  SELECT * INTO v_new_sub FROM public.subscriptions WHERE user_id = _new_user_id LIMIT 1;
  IF v_new_sub.id IS NULL THEN
    v_new_trial_end := now() + ((3 + v_days) || ' days')::interval;
    INSERT INTO public.subscriptions (user_id, plan, status, starts_at, trial_ends_at)
    VALUES (_new_user_id, 'trial', 'trial', now(), v_new_trial_end);
  ELSE
    v_new_trial_end := GREATEST(COALESCE(v_new_sub.trial_ends_at, now()), now()) + (v_days || ' days')::interval;
    UPDATE public.subscriptions
      SET trial_ends_at = v_new_trial_end, updated_at = now()
      WHERE id = v_new_sub.id;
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

GRANT EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) TO service_role;
