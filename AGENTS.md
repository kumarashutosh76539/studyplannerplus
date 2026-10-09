# Architecture rules

- Daily quiz and mock-test callers share `readQuestionResponse` to reject HTTP-200 logic failures before starting timers or scoring, because transport success does not guarantee verified questions.
- Client and server study-plan generation share `_shared/studySchedule.ts`; versioned legacy-plan repairs replace only untouched tasks atomically so completed work and quiz history remain intact.