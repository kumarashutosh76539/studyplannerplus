# Stabilize verified quizzes and streak alerts

## Changes
1. Restructure daily-quiz and mock-test generation so each generated batch is validated and answer/explanation-verified before being added to the final set.
2. Use bounded top-up rounds to replace rejected or ambiguous questions, while deduplicating against already verified questions.
3. Return questions only when the complete target is verified: 15 for daily quizzes and 30 for mock tests. If that cannot be achieved, return a clear retryable error instead of a shortened test with impossible scoring.
4. Keep strict exact-option matching and corrected explanations so the prior wrong-answer fix is not weakened.
5. Verify the current streak-alert function against deployment logs. Its cited `/cors` import no longer exists; redeploy and test startup, changing the client import only if the current version reproduces the failure.
6. Validate with static checks and function startup tests only—do not request generated quiz content or consume AI credits during testing.
7. Resolve each monitoring finding according to the verified outcome: fixed for quiz completeness, and stale if the current streak function starts successfully without the cited import.

## Expected result
Students receive a complete, fully verified quiz or mock test, never a shortened test with an unreachable pass threshold. Streak alerts run from the current deployed function without the historical `/cors` boot failure.
