# Admin Configuration Guide - AI Routing & Usage Limits

## Overview
This system allows dynamic management of AI models and usage limits without code changes.

## Database Tables

### 1. `ai_model_config` - AI Model Configuration
Manage which AI models to use for different tasks.

**Columns:**
- `model_key`: Identifier (e.g., 'light', 'powerful')
- `model_name`: Actual model name (e.g., 'gemini-2.5-flash')
- `provider`: 'lovable' or 'gemini'
- `use_cases`: Array of use cases (e.g., ['quiz_easy', 'flashcards'])
- `is_active`: Enable/disable model

**Default Configuration:**
```sql
-- Light Model (Fast & Cheap)
model_key: 'light'
model_name: 'gemini-2.5-flash'
use_cases: ['quiz_easy', 'flashcards', 'hints', 'explanation', 'daily_plan']

-- Powerful Model (Detailed & Expensive)
model_key: 'powerful'
model_name: 'gemini-2.5-pro'
use_cases: ['study_material', 'mock_test', 'doubt_solver', 'quiz_hard']
```

**How to Change:**
```sql
-- Use powerful model for all quizzes
UPDATE ai_model_config 
SET use_cases = ARRAY['quiz_easy', 'quiz_medium', 'quiz_hard', 'flashcards']
WHERE model_key = 'powerful';

-- Add new model
INSERT INTO ai_model_config (model_key, model_name, provider, use_cases)
VALUES ('ultra', 'gemini-ultra', 'gemini', ARRAY['complex_problems']);
```

---

### 2. `usage_limits_config` - Plan-based Usage Limits
Control how many times users can use features per day/month.

**Columns:**
- `plan_name`: 'free_trial', 'basic', 'pro', 'unlimited'
- `feature_type`: 'study_material', 'quiz', 'mock_test', 'flashcards', 'doubt_solver'
- `daily_limit`: Max uses per day
- `monthly_limit`: Max uses per month
- `is_active`: Enable/disable limit

**Default Limits:**

| Plan | Study Material | Quiz | Mock Test | Flashcards | Doubt Solver |
|------|---------------|------|-----------|------------|--------------|
| **Free Trial** | 5/50 | 10/100 | 2/10 | 10/100 | 5/50 |
| **Basic** | 15/200 | 30/400 | 10/50 | 30/400 | 20/250 |
| **Pro** | 50/1000 | 100/2000 | 50/500 | 100/2000 | 100/1500 |
| **Unlimited** | ∞ | ∞ | ∞ | ∞ | ∞ |

**How to Change:**
```sql
-- Increase free trial quiz limit
UPDATE usage_limits_config 
SET daily_limit = 20, monthly_limit = 200
WHERE plan_name = 'free_trial' AND feature_type = 'quiz';

-- Make study material unlimited for basic plan
UPDATE usage_limits_config 
SET daily_limit = 999999, monthly_limit = 999999
WHERE plan_name = 'basic' AND feature_type = 'study_material';

-- Temporarily disable limit
UPDATE usage_limits_config 
SET is_active = false
WHERE plan_name = 'free_trial' AND feature_type = 'mock_test';
```

---

### 3. `user_daily_usage` & `user_monthly_usage` - Usage Tracking
Automatically tracks user consumption (read-only for admins).

**View Current Usage:**
```sql
-- See today's usage for a user
SELECT u.email, d.feature_type, d.count, l.daily_limit
FROM user_daily_usage d
JOIN auth.users u ON u.id = d.user_id
JOIN usage_limits_config l ON l.feature_type = d.feature_type
WHERE d.usage_date = CURRENT_DATE
  AND u.email = 'user@example.com';

-- See top users by feature
SELECT u.email, m.feature_type, m.count
FROM user_monthly_usage m
JOIN auth.users u ON u.id = m.user_id
WHERE m.year = EXTRACT(YEAR FROM CURRENT_DATE)
  AND m.month = EXTRACT(MONTH FROM CURRENT_DATE)
ORDER BY m.count DESC
LIMIT 20;
```

**Reset Usage (if needed):**
```sql
-- Reset daily usage for a specific user
DELETE FROM user_daily_usage 
WHERE user_id = 'user-uuid-here' 
  AND usage_date = CURRENT_DATE;

-- Reset all monthly usage (new billing cycle)
DELETE FROM user_monthly_usage 
WHERE year = 2024 AND month = 1;
```

---

## SQL Functions

### `get_user_plan(user_id UUID)`
Returns user's current plan: 'free_trial', 'basic', 'pro', or 'unlimited'

```sql
SELECT get_user_plan('user-uuid-here');
-- Returns: 'pro'
```

### `check_usage_limit(user_id UUID, feature_type TEXT)`
Checks if user can use a feature and updates usage counter.

**Returns:**
```json
{
  "can_use": true,
  "message": "Usage: 5/10 daily, 50/100 monthly",
  "plan": "basic",
  "daily_used": 5,
  "daily_limit": 10,
  "monthly_used": 50,
  "monthly_limit": 100
}
```

**Usage in Edge Functions:**
```typescript
import { checkUsageLimit } from "../_shared/aiRouter.ts";

const result = await checkUsageLimit(userId, 'study_material');
if (!result.can_use) {
  // Show upgrade prompt
  return Response.json({
    error: "USAGE_LIMIT_EXCEEDED",
    message: result.message,
    plan: result.plan
  }, { status: 429 });
}
```

---

## Admin Dashboard (Supabase)

### Access Configuration:
1. Go to Supabase Dashboard → **Table Editor**
2. Select `ai_model_config` or `usage_limits_config`
3. Click rows to edit values
4. Changes take effect within 60 seconds (cached)

### Monitor Usage:
1. Go to **SQL Editor**
2. Run queries from "View Current Usage" section above
3. Export data for analytics

---

## Testing Changes

### Test Locally:
```bash
# Apply migration
cd e:\StudyPlannerPlus
npx supabase db push

# Test in browser
# Generate 5 study materials (free trial limit)
# 6th attempt should show upgrade prompt
```

### Test Model Routing:
```sql
-- Check which model will be used
SELECT model_name, provider 
FROM ai_model_config 
WHERE 'quiz_easy' = ANY(use_cases) 
  AND is_active = true;
```

### Test Usage Limits:
```sql
-- Simulate reaching limit
INSERT INTO user_daily_usage (user_id, feature_type, usage_date, count)
VALUES ('test-user-uuid', 'quiz', CURRENT_DATE, 10)
ON CONFLICT (user_id, feature_type, usage_date) 
DO UPDATE SET count = 10;

-- Then try check_usage_limit
SELECT check_usage_limit('test-user-uuid', 'quiz');
```

---

## Troubleshooting

### "Usage limit check bypassed due to error"
- Check if `user_profiles` table has `premium_tier` column
- Verify RLS policies allow function access

### "No AI service is currently available"
- Check `app_api_keys` table has `GEMINI_API_KEY` or `LOVABLE_API_KEY`
- Verify environment variables in Supabase Edge Functions settings

### Changes not reflecting
- Wait 60 seconds for cache to expire
- Or restart Edge Functions

### Users seeing wrong limits
- Check `get_user_plan()` returns correct plan
- Verify `usage_limits_config` has entry for plan + feature_type

---

## Future Enhancements

1. **Admin UI Panel** (Optional)
   - Create React admin dashboard for editing configs
   - Real-time usage charts
   - Bulk user operations

2. **Cost Tracking**
   - Add `cost_per_token` usage in `ai_model_config`
   - Track actual costs in `ai_usage_log`

3. **Dynamic Pricing**
   - Link `usage_limits_config` to Razorpay plans
   - Auto-upgrade prompts with pricing

4. **A/B Testing**
   - Multiple model configs for same use case
   - Random assignment to test performance

---

## Security Notes

- ✅ RLS enabled on all tables
- ✅ Only admins can modify configs
- ✅ Users can only view their own usage
- ✅ Functions use SECURITY DEFINER for safe access
- ✅ No hardcoded limits in code

---

## Quick Reference

**Common Admin Tasks:**

```sql
-- 1. Increase limits for all users
UPDATE usage_limits_config 
SET daily_limit = daily_limit * 2, monthly_limit = monthly_limit * 2;

-- 2. Give specific user unlimited access (promote to unlimited plan)
UPDATE user_profiles 
SET premium_tier = 'unlimited' 
WHERE email = 'vip@example.com';

-- 3. Disable expensive features temporarily
UPDATE ai_model_config 
SET is_active = false 
WHERE model_key = 'powerful';

-- 4. Check total usage today
SELECT feature_type, SUM(count) as total_uses
FROM user_daily_usage
WHERE usage_date = CURRENT_DATE
GROUP BY feature_type;

-- 5. Find users hitting limits
SELECT u.email, d.feature_type, d.count, l.daily_limit
FROM user_daily_usage d
JOIN auth.users u ON u.id = d.user_id
JOIN usage_limits_config l ON l.feature_type = d.feature_type
WHERE d.usage_date = CURRENT_DATE 
  AND d.count >= l.daily_limit;
```
