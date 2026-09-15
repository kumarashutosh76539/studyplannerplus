# Firebase streak push notifications

## Goal
Send real streak-risk push notifications to signed-in users through the newly connected Firebase project, including when the app is closed.

## User experience
- Keep the existing **Streak Alerts** switch in Profile as the user-controlled opt-in.
- Ask for browser notification permission only after the user enables alerts.
- If the app is inside the preview frame, ask the user to open it in a new tab before enabling notifications.
- Show clear states for blocked, unsupported, unconfigured, enabled, and disabled notifications.
- Opening a streak alert takes the user to today’s study plan.

## Implementation
- Add Firebase’s browser messaging package and initialize it only when the connector’s public web-push settings are available.
- Add a Firebase messaging service worker using the same installed-app icon already used throughout StudyPlanner+.
- Store each authenticated user’s Firebase device token, timezone, enabled state, and streak-alert preference in a protected database table.
- Update the Profile notification controls so changing **Streak Alerts** registers, updates, or disables the current device token.
- Add a scheduled backend function that:
  - finds opted-in devices at their local reminder hour;
  - checks whether the user has unfinished study tasks and a streak at risk;
  - sends one Firebase notification per user/device per local day;
  - removes stale or invalid Firebase tokens;
  - records the alert in the in-app notification bell.
- Schedule the function hourly and protect manual invocations from unauthorized callers.

## Technical details
- Firebase sending will use the secure Lovable connector; the service-account JSON never enters app code.
- Browser registration uses only the connector-provided public web configuration and VAPID key.
- Database access will use row-level rules so users can manage only their own devices; server delivery uses protected backend access.
- The existing web-push daily reminder remains unchanged; this work adds Firebase-backed streak alerts only.

## Validation
- Verify notification registration and preference changes in the Profile page.
- Validate unauthorized function calls are rejected and scheduled calls succeed.
- Validate stale-token cleanup and once-per-day delivery logic without sending AI requests or consuming AI credits.
- Confirm the app builds cleanly and the service worker loads without browser errors.
