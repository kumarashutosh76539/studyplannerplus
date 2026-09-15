# Make quiz answers and explanations consistent

## Changes
1. Strengthen the existing verification pass for daily quizzes and mock tests so it reviews the question, options, proposed answer, and explanation together.
2. Require verification to return the exact correct option text plus a corrected explanation; deterministically map that text to the answer index before option shuffling.
3. Drop ambiguous questions, unmatched answers, incomplete verification results, and explanations that contradict the verified answer instead of silently keeping them.
4. Version the quiz and mock-test cache keys so previously cached inconsistent questions are no longer served.
5. Keep the current number of generation/verification calls—do not add another AI pass or run paid AI requests during validation.
6. Deploy both generation functions and verify static behavior, app build status, and function logs without generating paid content.

## Expected result
The green answer, scoring, and explanation will come from one verified answer record and remain aligned after options are shuffled. Existing bad cached sets will be bypassed.
