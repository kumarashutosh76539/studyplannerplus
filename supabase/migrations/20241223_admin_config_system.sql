-- Admin-manageable AI config system
-- This migration creates tables for dynamic AI routing and usage limits

-- AI Model Configuration Table
CREATE TABLE IF NOT EXISTS ai_model_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_key TEXT UNIQUE NOT NULL, -- e.g., 'light', 'powerful'
  model_name TEXT NOT NULL, -- actual model name like 'gemini-2.5-flash'
  provider TEXT NOT NULL, -- 'lovable' or 'gemini'
  cost_per_token DECIMAL(10, 8) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  use_cases TEXT[] DEFAULT '{}', -- ['quiz_easy', 'flashcards', 'hints']
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Usage Limits by Plan
CREATE TABLE IF NOT EXISTS usage_limits_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_name TEXT UNIQUE NOT NULL, -- 'free_trial', 'basic', 'pro', 'unlimited'
  feature_type TEXT NOT NULL, -- 'study_material', 'quiz', 'mock_test', 'flashcards', 'doubt_solver'
  daily_limit INTEGER DEFAULT 10,
  monthly_limit INTEGER DEFAULT 300,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(plan_name, feature_type)
);

-- User Daily Usage Tracking
CREATE TABLE IF NOT EXISTS user_daily_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  feature_type TEXT NOT NULL,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, feature_type, usage_date)
);

-- User Monthly Usage Tracking
CREATE TABLE IF NOT EXISTS user_monthly_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  feature_type TEXT NOT NULL,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, feature_type, year, month)
);

-- Function to get user's current plan
CREATE OR REPLACE FUNCTION get_user_plan(p_user_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_plan TEXT;
BEGIN
  -- Check if user has active premium subscription
  SELECT 
    CASE 
      WHEN premium_tier = 'unlimited' THEN 'unlimited'
      WHEN premium_tier = 'pro' THEN 'pro'
      WHEN premium_tier = 'basic' THEN 'basic'
      ELSE 'free_trial'
    END INTO v_plan
  FROM user_profiles
  WHERE user_id = p_user_id;
  
  RETURN COALESCE(v_plan, 'free_trial');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check and update usage limits
CREATE OR REPLACE FUNCTION check_usage_limit(
  p_user_id UUID,
  p_feature_type TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_plan TEXT;
  v_daily_limit INTEGER;
  v_monthly_limit INTEGER;
  v_daily_count INTEGER;
  v_monthly_count INTEGER;
  v_can_use BOOLEAN := false;
  v_message TEXT;
BEGIN
  -- Get user's plan
  v_plan := get_user_plan(p_user_id);
  
  -- Get limits for this plan and feature
  SELECT daily_limit, monthly_limit
  INTO v_daily_limit, v_monthly_limit
  FROM usage_limits_config
  WHERE plan_name = v_plan 
    AND feature_type = p_feature_type
    AND is_active = true;
  
  -- If no limit configured or unlimited plan, allow
  IF v_plan = 'unlimited' OR v_daily_limit IS NULL THEN
    v_can_use := true;
    v_message := 'Usage allowed';
    
    -- Still track usage
    INSERT INTO user_daily_usage (user_id, feature_type, usage_date, count)
    VALUES (p_user_id, p_feature_type, CURRENT_DATE, 1)
    ON CONFLICT (user_id, feature_type, usage_date)
    DO UPDATE SET count = user_daily_usage.count + 1, updated_at = NOW();
    
    INSERT INTO user_monthly_usage (user_id, feature_type, year, month, count)
    VALUES (p_user_id, p_feature_type, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, EXTRACT(MONTH FROM CURRENT_DATE)::INTEGER, 1)
    ON CONFLICT (user_id, feature_type, year, month)
    DO UPDATE SET count = user_monthly_usage.count + 1, updated_at = NOW();
    
    RETURN jsonb_build_object(
      'can_use', true,
      'message', v_message,
      'plan', v_plan
    );
  END IF;
  
  -- Get current usage
  SELECT COALESCE(count, 0) INTO v_daily_count
  FROM user_daily_usage
  WHERE user_id = p_user_id 
    AND feature_type = p_feature_type 
    AND usage_date = CURRENT_DATE;
  
  SELECT COALESCE(count, 0) INTO v_monthly_count
  FROM user_monthly_usage
  WHERE user_id = p_user_id 
    AND feature_type = p_feature_type 
    AND year = EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER
    AND month = EXTRACT(MONTH FROM CURRENT_DATE)::INTEGER;
  
  -- Check limits
  IF v_daily_count >= v_daily_limit THEN
    v_can_use := false;
    v_message := format('Daily limit reached (%s/%s). Upgrade to continue.', v_daily_count, v_daily_limit);
  ELSIF v_monthly_count >= v_monthly_limit THEN
    v_can_use := false;
    v_message := format('Monthly limit reached (%s/%s). Upgrade to continue.', v_monthly_count, v_monthly_limit);
  ELSE
    v_can_use := true;
    v_message := format('Usage: %s/%s daily, %s/%s monthly', v_daily_count + 1, v_daily_limit, v_monthly_count + 1, v_monthly_limit);
    
    -- Update usage
    INSERT INTO user_daily_usage (user_id, feature_type, usage_date, count)
    VALUES (p_user_id, p_feature_type, CURRENT_DATE, 1)
    ON CONFLICT (user_id, feature_type, usage_date)
    DO UPDATE SET count = user_daily_usage.count + 1, updated_at = NOW();
    
    INSERT INTO user_monthly_usage (user_id, feature_type, year, month, count)
    VALUES (p_user_id, p_feature_type, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, EXTRACT(MONTH FROM CURRENT_DATE)::INTEGER, 1)
    ON CONFLICT (user_id, feature_type, year, month)
    DO UPDATE SET count = user_monthly_usage.count + 1, updated_at = NOW();
  END IF;
  
  RETURN jsonb_build_object(
    'can_use', v_can_use,
    'message', v_message,
    'plan', v_plan,
    'daily_used', v_daily_count,
    'daily_limit', v_daily_limit,
    'monthly_used', v_monthly_count,
    'monthly_limit', v_monthly_limit
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert default AI model configurations
INSERT INTO ai_model_config (model_key, model_name, provider, use_cases) VALUES
('light', 'gemini-2.5-flash', 'gemini', ARRAY['quiz_easy', 'flashcards', 'hints', 'explanation', 'daily_plan']),
('powerful', 'gemini-2.5-pro', 'gemini', ARRAY['study_material', 'mock_test', 'doubt_solver', 'quiz_hard'])
ON CONFLICT (model_key) DO NOTHING;

-- Insert default usage limits
INSERT INTO usage_limits_config (plan_name, feature_type, daily_limit, monthly_limit) VALUES
('free_trial', 'study_material', 5, 50),
('free_trial', 'quiz', 10, 100),
('free_trial', 'mock_test', 2, 10),
('free_trial', 'flashcards', 10, 100),
('free_trial', 'doubt_solver', 5, 50),

('basic', 'study_material', 15, 200),
('basic', 'quiz', 30, 400),
('basic', 'mock_test', 10, 50),
('basic', 'flashcards', 30, 400),
('basic', 'doubt_solver', 20, 250),

('pro', 'study_material', 50, 1000),
('pro', 'quiz', 100, 2000),
('pro', 'mock_test', 50, 500),
('pro', 'flashcards', 100, 2000),
('pro', 'doubt_solver', 100, 1500),

('unlimited', 'study_material', 999999, 999999),
('unlimited', 'quiz', 999999, 999999),
('unlimited', 'mock_test', 999999, 999999),
('unlimited', 'flashcards', 999999, 999999),
('unlimited', 'doubt_solver', 999999, 999999)
ON CONFLICT (plan_name, feature_type) DO NOTHING;

-- Enable RLS
ALTER TABLE ai_model_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_limits_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_daily_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_monthly_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admin can manage AI config" ON ai_model_config
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  )
);

CREATE POLICY "Admin can manage usage limits" ON usage_limits_config
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  )
);

CREATE POLICY "Users can view their own usage" ON user_daily_usage
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view their own monthly usage" ON user_monthly_usage
FOR SELECT USING (user_id = auth.uid());

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ai_model_config_model_key ON ai_model_config(model_key) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_usage_limits_plan_feature ON usage_limits_config(plan_name, feature_type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_daily_usage_lookup ON user_daily_usage(user_id, feature_type, usage_date);
CREATE INDEX IF NOT EXISTS idx_user_monthly_usage_lookup ON user_monthly_usage(user_id, feature_type, year, month);
