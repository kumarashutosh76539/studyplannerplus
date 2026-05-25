# Referral & Rewards System

## Goal
When a user shares the app and a new user signs up via their referral link, the referrer gets **+3 days** added to their trial (if on trial) or premium subscription (if premium). The new user also gets a small bonus (+3 trial days on top of default). A referrals page shows full history.

## How It Works

1. Every user has a unique `referral_code` (short slug e.g. `abc12xy`) auto-generated on profile creation.
2. "Share App" generates a link like `https://studyplannerplus.online/?ref=abc12xy`.
3. Landing page reads `?ref=` and stores the code in `localStorage` (`pending_referral`).
4. On successful signup (after email OTP verify), a secure edge function `claim-referral` is invoked with the stored code. It:
   - Validates: code exists, refers to a different user, this new user has never been referred before, account is brand new (created within last 10 min), self-referral blocked.
   - Creates a `referrals` row (status=`completed`).
   - Extends the referrer's subscription `trial_ends_at` (if status=`trial`) or `ends_at` (if `active`/premium) by 3 days.
   - Extends the new user's `trial_ends_at` by 3 days as a welcome bonus.
   - Sends both users a notification ("You earned 3 bonus days!").
5. New "Refer & Earn" page shows: referral code, copy/share buttons, total earned days, count of successful referrals, and a list (date, referred user's masked name, days awarded, status).

## Database Changes (migration)

- `profiles.referral_code` text unique (backfilled for existing users)
- New table `referrals`:
  - `id`, `referrer_id` (uuid), `referred_user_id` (uuid unique — one reward per new user), `referral_code` (text), `days_awarded` int default 3, `status` (`completed` | `reversed`), `created_at`
  - RLS: user can SELECT own (`referrer_id = auth.uid()` or `referred_user_id = auth.uid()`). No client INSERT (only edge function via service role). Admins can view all.
- Trigger on `auth.users` insert (extend `handle_new_user`) to generate referral_code for new profiles. Separate one-off backfill for existing profiles.

## Edge Function

`supabase/functions/claim-referral/index.ts`
- Verifies caller JWT (`SUPABASE_JWKS`).
- Uses service-role client to perform validations and atomic updates on `referrals` + `subscriptions` + `notifications`.
- Returns `{ success, daysAwarded }` or `{ success: false, reason }` with HTTP 200.

## Frontend Changes

- `src/lib/referral.ts` — helpers to read/store `pending_referral` from URL, build share URL, mask names.
- **Landing page (`Index.tsx`)**: capture `?ref=` into localStorage on mount.
- **Auth flow (`Auth.tsx` / OTP verify)**: after successful signup, call `claim-referral` edge function, then clear localStorage; toast the reward.
- **Share App button (`AppSidebar.tsx`)** and **Share dialog in `InstallPWA`**: append `?ref={code}` from current user's profile.
- **New page `src/pages/Referrals.tsx`** (route `/referrals`):
  - Header card: referral code, copy + share buttons, big number "X days earned", "Y friends joined"
  - How it works (3 steps)
  - History list (date, friend's first name + masked rest, +3 days badge)
  - Empty state with CTA "Share now"
- Add "Refer & Earn 🎁" entry in `AppSidebar` (above Share App) linking to `/referrals`.
- Route registered in `App.tsx` (protected route).

## Anti-Abuse Rules

- Self-referral blocked (referrer_id ≠ referred_user_id).
- One reward per new account (unique constraint on `referred_user_id`).
- Reward only applies if signup completed within 10 minutes of edge function call (prevents retroactive claims).
- Code is read-only — users cannot change their own code.

## Files Touched
- Migration (new)
- `supabase/functions/claim-referral/index.ts` (new)
- `src/lib/referral.ts` (new)
- `src/pages/Referrals.tsx` (new)
- `src/pages/Index.tsx` — capture `?ref=`
- `src/pages/Auth.tsx` (or OTP verify component) — invoke claim
- `src/components/AppSidebar.tsx` — referral link in Share + new menu item
- `src/components/InstallPWA.tsx` — referral link in share text
- `src/App.tsx` — register `/referrals` route

## Open Questions
1. Should the **new user** also get a +3 day bonus (recommended for stronger viral loop), or only the referrer?
2. Any **cap** on total bonus days a single user can earn (e.g. max 90 days), or unlimited?
3. Should referral rewards apply to **paid premium** users by extending `ends_at` directly, or be queued and applied at next renewal?
