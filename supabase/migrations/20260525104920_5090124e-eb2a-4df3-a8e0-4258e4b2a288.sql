
REVOKE EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.claim_referral_by_code(text, uuid) TO service_role;

REVOKE EXECUTE ON FUNCTION public.generate_referral_code() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.generate_referral_code() FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_referral_code() FROM authenticated;
