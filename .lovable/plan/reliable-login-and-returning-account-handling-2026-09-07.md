# Reliable Login and Returning-Account Handling

## Goal
Make email and Google sign-in consistently restore the same account and send returning users to their saved dashboard instead of treating them as new.

## Changes
- Use one post-login destination check based on the signed-in user's saved exams, with a bounded retry for session propagation and no redirect to setup on temporary lookup failures.
- Make session restoration deterministic so stale or delayed auth results cannot overwrite a newer successful login.
- Complete Google sign-in on a public same-origin callback, preserve the intended destination, and recover cleanly from cancelled or blocked sign-in attempts.
- Prevent the subscription gate from spinning forever when account data is temporarily unavailable.
- Verify email login, restored sessions, Google button behavior, and redirects on the running app.

## Custom Domain
- Google sign-in will use the current site origin, so it supports `studyplannerplus.online` after that domain is actually connected to this Lovable project.
- The current public DNS is still managed by Vercel and the domain is not connected to this project; the final summary will include the exact remaining domain action if that status does not change.

## Technical Notes
- Keep existing profiles, exams, subscriptions, and user IDs unchanged.
- Do not create a new profile or trial on normal login; those remain signup-only behaviors.
- Keep both email/password and Google sign-in enabled.
