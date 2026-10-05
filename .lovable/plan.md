# Remove Registration Password Restrictions

## Goal
Allow users to choose any password accepted by the authentication service, without app-imposed strength or complexity rules.

## Changes
- Remove uppercase, lowercase, number, symbol, common-password, and strength-score checks from signup.
- Remove the password-strength meter and related blocking state from the signup form.
- Keep only the authentication service's unavoidable six-character minimum so account creation does not fail after email verification.
- Apply the same six-character minimum in both registration functions and keep readable form errors instead of blank screens.
- Turn off compromised-password screening in authentication settings.
- Update the reset-password flow to match the same minimum and verify the app and deployed registration functions.

## Scope
- Email/password signup and password reset only; login, OTP verification, and existing accounts remain unchanged.
- No AI requests or AI credits will be used.