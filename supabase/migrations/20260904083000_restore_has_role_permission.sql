-- Restore EXECUTE permissions on has_role and claim_referral_by_code to authenticated users
-- These are required for Row Level Security (RLS) policies on user_roles, subscriptions, etc.
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) TO authenticated;
