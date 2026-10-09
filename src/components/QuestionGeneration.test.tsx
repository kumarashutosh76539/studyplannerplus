import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import DailyQuiz from "./DailyQuiz";
import MockTest from "./MockTest";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: { invoke },
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { exam_name: "SSC" } }) }) }) }),
  },
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "student" } }) }));

describe("question generation recovery", () => {
  beforeEach(() => { cleanup(); invoke.mockReset(); });

  it.each(["daily", "mock"])("retries a failed %s request only when the student asks", async (kind) => {
    invoke.mockResolvedValue({ data: { error: "Verification unavailable", retryable: true, questions: [] }, error: null });
    const complete = vi.fn();
    const back = vi.fn();
    render(kind === "daily"
      ? <DailyQuiz task={{ id: "task", topic: "Algebra", subject: "Math", exam_id: "exam" }} onComplete={complete} onBack={back} />
      : <MockTest examId="exam" examName="SSC" topics={["Algebra"]} subjects={["Math"]} onComplete={complete} onBack={back} />);

    await screen.findByRole("alert");
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(complete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(2));
    await screen.findByRole("alert");
    expect(invoke).toHaveBeenLastCalledWith(kind === "daily" ? "generate-quiz" : "generate-mock-test", {
      body: kind === "daily" ? { topic: "Algebra", subject: "Math", examName: "SSC", subtopics: [] } : { topics: ["Algebra"], subjects: ["Math"], examName: "SSC" },
    });
    expect(complete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Go Back" }));
    expect(back).toHaveBeenCalledTimes(1);
  });
});