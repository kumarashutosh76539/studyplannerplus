-- Founding Member Tracking & Enhanced Referral System
-- Track paid users count and improve referral rewards

-- Add founding member status to user profiles
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS is_founding_member BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS founding_member_number INTEGER;

-- Create index for faster founding member queries
CREATE INDEX IF NOT EXISTS idx_founding_members ON user_profiles(is_founding_member) WHERE is_founding_member = true;

-- Add referral reward tracking
ALTER TABLE referrals
ADD COLUMN IF NOT EXISTS reward_type TEXT, -- 'days' or 'free_month'
ADD COLUMN IF NOT EXISTS reward_amount INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS payment_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS payment_amount INTEGER;

-- Function to get current paid users count
CREATE OR REPLACE FUNCTION get_paid_users_count()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(DISTINCT user_id) INTO v_count
  FROM payments
  WHERE status = 'success' 
    AND amount >= 49; -- Minimum founding member price
  
  RETURN COALESCE(v_count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get founding member progress
CREATE OR REPLACE FUNCTION get_founding_member_progress()
RETURNS JSONB AS $$
DECLARE
  v_paid_count INTEGER;
  v_founding_count INTEGER;
  v_remaining INTEGER;
  v_progress_percent NUMERIC;
BEGIN
  -- Get total paid users
  v_paid_count := get_paid_users_count();
  
  -- Get founding members assigned
  SELECT COUNT(*) INTO v_founding_count
  FROM user_profiles
  WHERE is_founding_member = true;
  
  -- Calculate remaining slots
  v_remaining := GREATEST(0, 500 - v_founding_count);
  
  -- Calculate progress percentage
  v_progress_percent := LEAST(100, (v_founding_count::NUMERIC / 500) * 100);
  
  RETURN jsonb_build_object(
    'total_paid_users', v_paid_count,
    'founding_members', v_founding_count,
    'remaining_slots', v_remaining,
    'progress_percent', ROUND(v_progress_percent, 1),
    'max_slots', 500,
    'is_available', v_founding_count < 500
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to assign founding member status
CREATE OR REPLACE FUNCTION assign_founding_member(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_current_count INTEGER;
  v_assigned_number INTEGER;
BEGIN
  -- Check if already a founding member
  IF EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE user_id = p_user_id AND is_founding_member = true
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'User is already a founding member'
    );
  END IF;
  
  -- Get current founding member count
  SELECT COUNT(*) INTO v_current_count
  FROM user_profiles
  WHERE is_founding_member = true;
  
  -- Check if slots available
  IF v_current_count >= 500 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'All 500 founding member slots are filled'
    );
  END IF;
  
  -- Assign founding member status
  v_assigned_number := v_current_count + 1;
  
  UPDATE user_profiles
  SET 
    is_founding_member = true,
    founding_member_number = v_assigned_number,
    updated_at = NOW()
  WHERE user_id = p_user_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Founding member status assigned',
    'member_number', v_assigned_number,
    'remaining_slots', 500 - v_assigned_number
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enhanced referral tracking with payment verification
CREATE OR REPLACE FUNCTION track_referral_payment(
  p_referred_user_id UUID,
  p_payment_amount INTEGER
)
RETURNS JSONB AS $$
DECLARE
  v_referrer_id UUID;
  v_referral_id UUID;
  v_completed_referrals INTEGER;
  v_reward_eligible BOOLEAN := false;
BEGIN
  -- Find the referral record
  SELECT referrer_id, id INTO v_referrer_id, v_referral_id
  FROM referrals
  WHERE referred_user_id = p_referred_user_id
    AND status != 'completed'
  LIMIT 1;
  
  IF v_referral_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'No pending referral found');
  END IF;
  
  -- Update referral with payment info
  UPDATE referrals
  SET 
    payment_verified = true,
    payment_amount = p_payment_amount,
    status = 'completed',
    updated_at = NOW()
  WHERE id = v_referral_id;
  
  -- Count completed paid referrals for referrer
  SELECT COUNT(*) INTO v_completed_referrals
  FROM referrals
  WHERE referrer_id = v_referrer_id
    AND status = 'completed'
    AND payment_verified = true;
  
  -- Check if eligible for reward (every 2 paid referrals)
  IF v_completed_referrals % 2 = 0 THEN
    v_reward_eligible := true;
    
    -- Award 1 month (30 days) premium extension
    UPDATE user_profiles
    SET 
      premium_until = COALESCE(
        CASE 
          WHEN premium_until > NOW() THEN premium_until + INTERVAL '30 days'
          ELSE NOW() + INTERVAL '30 days'
        END,
        NOW() + INTERVAL '30 days'
      ),
      updated_at = NOW()
    WHERE user_id = v_referrer_id;
  END IF;
  
  RETURN jsonb_build_object(
    'success', true,
    'completed_referrals', v_completed_referrals,
    'reward_eligible', v_reward_eligible,
    'message', CASE 
      WHEN v_reward_eligible THEN 'Reward unlocked! 1 month premium added'
      ELSE format('Referral tracked. %s more paid friend(s) for next reward', 2 - (v_completed_referrals % 2))
    END
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Users can view their own founding member status
CREATE POLICY "Users can view their founding member status" ON user_profiles
FOR SELECT USING (user_id = auth.uid());

-- Create growth metrics view for admin
CREATE OR REPLACE VIEW admin_growth_metrics AS
SELECT
  (SELECT COUNT(*) FROM auth.users) as total_users,
  (SELECT COUNT(*) FROM user_profiles WHERE premium_until > NOW()) as active_premium_users,
  (SELECT COUNT(*) FROM user_profiles WHERE is_founding_member = true) as founding_members,
  (SELECT COUNT(DISTINCT user_id) FROM payments WHERE status = 'success') as paid_users,
  (SELECT COUNT(*) FROM referrals WHERE status = 'completed') as completed_referrals,
  (SELECT ROUND(AVG(amount), 2) FROM payments WHERE status = 'success') as avg_payment_amount,
  (SELECT COUNT(*) FROM auth.users WHERE created_at >= NOW() - INTERVAL '7 days') as new_users_7d,
  (SELECT COUNT(DISTINCT user_id) FROM payments WHERE status = 'success' AND created_at >= NOW() - INTERVAL '7 days') as new_paid_users_7d;

-- Grant access to admin view
GRANT SELECT ON admin_growth_metrics TO authenticated;

-- Create policy for admin access
CREATE POLICY "Admins can view growth metrics" ON admin_growth_metrics
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  )
);
