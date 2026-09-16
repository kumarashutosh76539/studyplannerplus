# Reliable Registration Password Validation

## Goal
Prevent weak-password failures after email verification and keep registration usable without blank screens.

## Changes
- Apply one clear password policy before sending an OTP: at least 8 characters with uppercase, lowercase, number, and symbol, plus rejection of common compromised passwords.
- Validate registration inputs again in both registration functions so invalid client requests cannot bypass the form.
- Return expected validation and account-creation failures as readable responses the form can display, rather than generic edge-function errors.
- If account creation still rejects a password, return the user to signup with their email and name preserved so they can choose another password and request a new OTP.
- Align the password-strength guidance and submit-button state with the actual policy.
- Deploy the updated registration functions and test invalid and valid-shaped requests without creating an account.

## Scope
- Registration only; existing accounts, login behavior, and password-reset behavior remain unchanged.
- No AI requests or AI credits will be used.
