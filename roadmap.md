# Project monitoring fixes

## Efficient syllabus scheduling
- [x] Replace excessive practice/revision padding with alternating weekly consolidation days
- [x] Balance syllabus coverage across available study days and preserve rest days
- [x] Repair existing breakdowns safely without losing completed progress
- [x] Test scheduling rules and verify an existing exam without paid generation

## October monitoring follow-up
- [x] Surface quiz and mock-test failures with manual retry, retaining answer verification
- [x] Correct five-day trial information in both languages and press copy
- [x] Verify error recovery and public pages without paid generation, then resolve findings

- [x] Verify and fix admin payment approval activation
- [x] Verify AI study-material outage and provider fallback
- [x] Verify account role-check permissions (live grant is present; report is stale)
- [x] Connect homepage language to legal pages and translate Copyright page
- [x] Exclude all public legal pages from install enforcement
- [x] Validate app, backend functions, and resolve all six findings

# Login and menu polish

- [x] Improve visibility of email, name, password, and visibility icons
- [x] Add a return-to-home option on the login page
- [x] Standardize the install icon throughout the app
- [x] Add linked copyright text below the app menu

# App icon consistency

- [x] Use the supplied S·P artwork for browser and in-app branding
- [x] Generate matching Android and Apple installed-app icons
- [x] Keep receipts and notification icons aligned with the installed icon

# Firebase streak push notifications

## Reliable streak delivery follow-up
- [x] Fix sender startup and Firebase payload failures
- [x] Verify retry scheduling and delivery error handling
- [x] Test sender with simulated delivery and validate live configuration safely
- [ ] Confirm real-device receipt — Firebase reports the only registered device as UNREGISTERED; user must turn Streak Alerts off and on in the published app

- [x] Register signed-in users' devices for Firebase web push
- [x] Store per-device streak alert preferences securely
- [x] Send scheduled streak-risk notifications through Firebase
- [x] Validate registration, delivery function, and app build

# Quiz answer accuracy

- [x] Verify answer text and explanation together for daily quizzes
- [x] Verify answer text and explanation together for mock tests
- [x] Reject ambiguous or incompletely verified questions
- [x] Bypass previously cached inconsistent question sets

# Monitoring follow-up

- [x] Top up daily quizzes until all 15 questions are verified
- [x] Top up mock tests until all 30 questions are verified
- [x] Verify current streak-alert function startup and resolve the historical import finding

# Five-day trial and expiry offer

- [x] Set new free trials to five days and align access rules
- [x] Make the expiry offer countdown persistent across reloads
- [x] Redesign and verify the expired-trial screen on mobile

# Registration password reliability

- [x] Validate strong passwords before sending signup codes
- [x] Validate signup requests again in both registration functions
- [x] Recover cleanly when account security rejects a compromised password
- [x] Deploy and verify the registration functions

# Minimal password rules

- [x] Remove password complexity and common-password checks
- [x] Keep only the authentication service's six-character minimum
- [x] Align signup and password reset messaging
- [x] Deploy and verify the updated registration functions
