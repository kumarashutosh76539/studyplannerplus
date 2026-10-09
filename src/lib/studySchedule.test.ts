import { describe, expect, it } from "vitest";
import { buildStudySchedule, isGeneratedSession, resolveRestDays } from "../../supabase/functions/_shared/studySchedule";

const syllabus = { subjects: [{ name: "Math", topics: [{ name: "Algebra", subtopics: Array.from({ length: 80 }, (_, i) => `Unit ${i + 1}.`) }] }] };
const base = { syllabus, startDate: "2026-10-09", examDate: "2026-11-06", daysPerWeek: 6, restDays: ["Sunday"], hoursPerDay: 1 };
describe("efficient syllabus scheduling", () => {
  it("reserves only a practice day in week one, revision in week two, and alternates", () => {
    const sessions = buildStudySchedule(base).filter(task => /^(Practice|Revision|Full Mock Test):/.test(task.topic));
    expect(sessions.map(task => task.date)).toEqual(["2026-10-15", "2026-10-22", "2026-10-29", "2026-11-05"]);
    expect(sessions.map(task => task.topic.split(":")[0])).toEqual(["Practice", "Revision", "Practice", "Revision"]);
  });
  it("never puts study or consolidation on selected rest days", () => {
    const tasks = buildStudySchedule(base);
    expect(tasks.filter(task => new Date(task.date).getUTCDay() === 0).every(task => task.subject === "Rest Day")).toBe(true);
    expect(resolveRestDays(5, [])).toHaveLength(2);
  });
  it("covers every syllabus unit exactly once with daily loads differing by at most one", () => {
    const learning = buildStudySchedule(base).filter(task => !isGeneratedSession(task.topic));
    expect(learning).toHaveLength(80);
    expect(new Set(learning.map(task => task.topic)).size).toBe(80);
    const counts = Object.values(learning.reduce<Record<string, number>>((all, task) => { all[task.date] = (all[task.date] || 0) + 1; return all; }, {}));
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });
  it("does not fill spare learning days with generic practice or revision", () => {
    const tasks = buildStudySchedule({ ...base, syllabus: { subjects: [{ name: "Math", topics: [{ name: "Algebra", subtopics: ["Equations"] }] }] } });
    expect(tasks.filter(task => !isGeneratedSession(task.topic))).toHaveLength(1);
    expect(tasks.filter(task => /^(Practice|Revision):/.test(task.topic))).toHaveLength(4);
  });
  it("does not assign study tasks on the exam date or beyond it", () => {
    const tasks = buildStudySchedule(base);
    expect(tasks.filter(task => task.date === base.examDate).map(task => task.topic)).toEqual(["Exam Day"]);
    expect(tasks.every(task => task.date <= base.examDate)).toBe(true);
  });
  it("keeps short preparation windows focused on coverage", () => {
    const tasks = buildStudySchedule({ ...base, examDate: "2026-10-10" });
    expect(tasks.filter(task => !isGeneratedSession(task.topic))).toHaveLength(80);
    expect(tasks.filter(task => /^(Practice|Revision):/.test(task.topic))).toHaveLength(0);
  });
  it("excludes completed or retained syllabus chunks from regenerated work", () => {
    const tasks = buildStudySchedule({ ...base, preservedTasks: [{ subject: "Math", topic: "Algebra: Unit 1., Unit 2., Unit 3." }] });
    expect(tasks.filter(task => !isGeneratedSession(task.topic))).toHaveLength(77);
    expect(tasks.some(task => task.topic === "Algebra: Unit 1.")).toBe(false);
  });

  it("uses scheduled practice days for final-window mocks without adding extra sessions", () => {
    const tasks = buildStudySchedule({ ...base, examDate: "2026-12-31" });
    const mocks = tasks.filter(task => task.topic.startsWith("Full Mock Test:"));
    expect(mocks.map(task => task.date)).toEqual(["2026-12-24"]);
    expect(tasks.filter(task => /^(Practice|Revision|Full Mock Test):/.test(task.topic))).toHaveLength(11);
    expect(isGeneratedSession("Final Revision & Full Mock Test")).toBe(true);
  });

  it("does not consume the only weekly study day with consolidation", () => {
    const tasks = buildStudySchedule({ ...base, daysPerWeek: 1, restDays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] });
    expect(tasks.filter(task => /^(Practice|Revision):/.test(task.topic))).toHaveLength(0);
    expect(tasks.filter(task => !isGeneratedSession(task.topic))).toHaveLength(80);
  });
});