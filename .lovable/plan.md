# Fix study-material generation failure

## Diagnosis
- The study-material request reaches the function, but Lovable AI returns HTTP 402 (insufficient workspace AI credits).
- The shared helper incorrectly retries that terminal failure through Gemini; the configured Gemini project then returns HTTP 403 (access denied).
- The helper discards both useful provider messages and throws the generic `AI failed`, which becomes a 500 and leaves the material view empty.

## Changes
1. Update the shared AI helper to preserve provider status and safe user-facing messages.
2. Do not fall back or retry terminal Lovable AI failures (400/401/402/403); keep Gemini fallback only for eligible transient/unavailable cases.
3. Make the study-material function return the established HTTP 200 error-object format, including a clear credit/action message, instead of an opaque 500.
4. Harden both study-material request paths on the Today page so an error object or empty stream closes loading cleanly and displays the real message without a blank screen.
5. Deploy and invoke the function, then check function logs and the app build.

## Expected result
Study material will generate when an AI provider is available. If credits or provider access block generation, the screen will stop loading and clearly explain the required action instead of showing `AI failed` or going blank.
