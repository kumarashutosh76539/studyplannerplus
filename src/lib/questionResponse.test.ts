import { describe, expect, it } from "vitest";
import { readQuestionResponse } from "./questionResponse";

describe("question response handling", () => {
  it("surfaces an HTTP 200 verification failure rather than starting an empty test", () => {
    expect(() => readQuestionResponse({ error: "Verification unavailable", questions: [] }, "Fallback"))
      .toThrow("Verification unavailable");
  });

  it("rejects empty or missing question payloads", () => {
    for (const data of [null, undefined, {}, { questions: [] }]) {
      expect(() => readQuestionResponse(data, "No verified questions")).toThrow("No verified questions");
    }
  });

  it("does not use questions from a failed response", () => {
    expect(() => readQuestionResponse({ error: "Incomplete", questions: [{ correct: 1 }] }, "Fallback"))
      .toThrow("Incomplete");
  });

  it("preserves successful question and answer records", () => {
    const questions = [{ question: "2 + 2?", options: ["3", "4"], correct: 1, explanation: "2 + 2 = 4" }];
    expect(readQuestionResponse({ questions }, "Fallback")).toBe(questions);
  });
});