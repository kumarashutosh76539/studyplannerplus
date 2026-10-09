# Architecture rules

- Daily quiz and mock-test callers share `readQuestionResponse` to reject HTTP-200 logic failures before starting timers or scoring, because transport success does not guarantee verified questions.