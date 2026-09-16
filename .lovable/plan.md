# Five-day trial and persistent expiry offer

## Changes
- Set all newly created free trials to five days and align the database safety rule with that duration.
- Base the special-offer deadline on the account's saved trial end time, so refreshes and logins never restart it.
- Show a real days, hours, minutes, and seconds countdown, ending permanently at zero.
- Redesign the expired-trial view into a cleaner mobile-first status summary while preserving progress, completed topics, and upgrade actions.

## Technical details
- Pass the saved `trial_ends_at` value into the expired screen.
- Derive the offer deadline as 24 hours after that timestamp rather than storing a new browser timer.
- Keep existing premium prices and payment flow unchanged.
- Verify the database rule, app build, and mobile rendering without making any AI requests.
