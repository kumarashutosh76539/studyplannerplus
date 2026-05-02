# Razorpay Integration — Full Replacement of Stripe & Manual UPI

## New Pricing (replaces current values)
- **Monthly** — ₹49 / 30 days
- **Quarterly** — ₹139 / 90 days
- **Yearly** — ₹499 / 365 days

## What Will Change

### 1. Secrets (request after plan approval)
- `RAZORPAY_KEY_ID` (your Key ID)
- `RAZORPAY_KEY_SECRET` (your Key Secret)
- `VITE_RAZORPAY_KEY_ID` — public Key ID exposed to the frontend Checkout script (same value as `RAZORPAY_KEY_ID`, safe to expose; this is how Razorpay Checkout works)

### 2. Frontend — `src/pages/Premium.tsx`
- Remove Stripe checkout button, UPI ID copy block, UTR input, payment-method tabs
- Single clean **"Pay ₹X with Razorpay"** button per plan
- Load Razorpay Checkout script (`https://checkout.razorpay.com/v1/checkout.js`) on mount
- Flow:
  1. User clicks pay → call `create-razorpay-order` edge function → receive `order_id`
  2. Open Razorpay Checkout modal with `order_id`, user email/name prefilled, brand color
  3. On success handler → call `verify-razorpay-payment` with `razorpay_payment_id`, `razorpay_order_id`, `razorpay_signature`
  4. Backend verifies HMAC signature → activates subscription → frontend shows success toast + refetch
- Remove `payment_requests` insert / "Payment Under Review" banner (no longer needed — Razorpay activates instantly)

### 3. Frontend — `src/hooks/useSubscription.ts`
- Update `PLANS` prices: monthly 49, quarterly 139, yearly 499
- Update `save` labels: quarterly "₹8 saved", yearly "₹89 saved"
- Remove `hasPendingPayment` query (kept only for admin UPI flow which no longer exists for new payments)

### 4. New Edge Function — `supabase/functions/create-razorpay-order/index.ts`
- Auth: validate JWT in code (verify_jwt = false in config)
- Input: `{ plan: "monthly" | "quarterly" | "yearly" }` validated with Zod
- Calls Razorpay Orders API (`POST https://api.razorpay.com/v1/orders`) with Basic auth (`KEY_ID:KEY_SECRET` base64)
- Amount in paise (×100), currency INR, receipt = `user_id_timestamp`, notes = `{ user_id, plan }`
- Returns `{ order_id, amount, currency, key_id }`

### 5. New Edge Function — `supabase/functions/verify-razorpay-payment/index.ts`
- Auth: validate JWT
- Input: `{ razorpay_order_id, razorpay_payment_id, razorpay_signature, plan }` (Zod)
- Verify HMAC-SHA256 signature: `hmac(KEY_SECRET, order_id + "|" + payment_id) === signature` using Web Crypto SubtleCrypto
- On valid signature:
  - Compute `ends_at = now + plan_days`
  - Upsert into `subscriptions`: status=active, plan, starts_at, ends_at, payment_id=razorpay_payment_id
  - Insert into `payment_requests` with status='approved' for admin audit trail (utr_number = razorpay_payment_id)
- Returns `{ activated: true }` or `{ activated: false, error }`

### 6. Delete (clean up)
- `supabase/functions/create-checkout/index.ts` (Stripe)
- `supabase/functions/verify-payment/index.ts` (Stripe)
- Stripe-related logic in Premium.tsx
- `STRIPE_SECRET_KEY` secret stays (harmless) but unused

### 7. `supabase/config.toml` additions
```
[functions.create-razorpay-order]
verify_jwt = false

[functions.verify-razorpay-payment]
verify_jwt = false
```

### 8. Admin Payments Page
No changes required — `payment_requests` table still receives an `approved` row per Razorpay payment so admin can see transaction history.

## Security Notes
- Key Secret never reaches frontend (only used inside edge functions)
- HMAC signature verification prevents fake activation
- JWT validation ensures only authenticated users can create orders / verify payments
- Order amount fixed server-side from PLANS map (never trusts client amount)

## Testing Steps After Build
1. Use Razorpay **test mode** Key ID/Secret first
2. Use test card `4111 1111 1111 1111`, any future expiry, any CVV
3. Verify subscription row updates to `active` with correct `ends_at`
4. Verify `payment_requests` shows `approved` entry

After you approve, I'll request the two secrets via the secret tool, then implement everything in one pass.