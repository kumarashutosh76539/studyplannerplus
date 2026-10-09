export const SCHEDULE_VERSION = 2;
const DAY_MS = 86_400_000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export interface ScheduleTask { date: string; topic: string; subject: string }
export interface Syllabus { subjects?: { name: string; topics?: { name: string; subtopics?: string[] }[] }[] }
export interface ScheduleOptions {
  syllabus: Syllabus;
  startDate: string;
  examDate: string;
  daysPerWeek: number;
  restDays: string[];
  hoursPerDay?: number;
  medium?: string;
  preservedTasks?: { topic: string; subject: string | null }[];
}

export function isGeneratedSession(topic: string): boolean {
  return /^(practice(?:\s*&\s*mock questions)?|(?:weekly|comprehensive|final)\s+revision|revision|full mock test|mock test|rest day|exam day|अभ्यास|पुनरीक्षण|पूर्ण मॉक परीक्षा|विश्राम दिवस|परीक्षा दिवस)(?:\s*[:\-&]|$)/i.test(topic);
}

export function resolveRestDays(daysPerWeek: number, restDays: string[]): string[] {
  const count = 7 - Math.min(7, Math.max(1, Math.floor(daysPerWeek)));
  const unique = [...new Set(restDays.filter(day => DAY_NAMES.includes(day)))];
  for (const day of DAY_NAMES) {
    if (unique.length >= count) break;
    if (!unique.includes(day)) unique.push(day);
  }
  return unique.slice(0, count);
}

// Seven-calendar-day weeks, anchored to the plan start, not a count of study days.
export function buildStudySchedule(options: ScheduleOptions): ScheduleTask[] {
  const { syllabus, startDate, examDate, medium = "english", preservedTasks = [] } = options;
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${examDate}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return [];
  const hindi = medium.toLowerCase() === "hindi";
  const restDays = resolveRestDays(options.daysPerWeek, options.restDays);
  const tasks: ScheduleTask[] = [];
  const studyDates: string[] = [];
  const weeks = new Map<number, string[]>();
  for (let time = start; time < end; time += DAY_MS) {
    const date = new Date(time).toISOString().slice(0, 10);
    if (restDays.includes(DAY_NAMES[new Date(time).getUTCDay()])) {
      tasks.push({ date, topic: "Rest Day - Relax & Recharge", subject: "Rest Day" });
      continue;
    }
    studyDates.push(date);
    const week = Math.floor((time - start) / (7 * DAY_MS));
    weeks.set(week, [...(weeks.get(week) || []), date]);
  }

  // Flatten into specific syllabus units instead of repeating whole subjects as padding.
  const queues: ScheduleTask[][] = [];
  for (const subject of syllabus.subjects || []) {
    const units: ScheduleTask[] = [];
    for (const topic of subject.topics || []) {
      const subtopics = topic.subtopics?.length ? [...new Set(topic.subtopics)] : [""];
      for (const subtopic of subtopics) {
        const text = subtopic ? `${topic.name}: ${subtopic}` : topic.name;
        const alreadyScheduled = preservedTasks.some(task =>
          !isGeneratedSession(task.topic) && task.subject === subject.name &&
          (task.topic === topic.name || task.topic === text ||
            (task.topic.startsWith(`${topic.name}:`) && !!subtopic && task.topic.includes(subtopic))));
        if (!alreadyScheduled && !units.some(unit => unit.topic === text)) {
          units.push({ date: "", topic: text, subject: subject.name });
        }
      }
    }
    if (units.length) queues.push(units);
  }
  // Interleave subjects while preserving each subject's syllabus order.
  const units: ScheduleTask[] = [];
  while (queues.some(queue => queue.length)) {
    for (const queue of queues) {
      const unit = queue.shift();
      if (unit) units.push(unit);
    }
  }

  const consolidation = new Map<string, number>();
  for (const [week, dates] of weeks) {
    // A partial week or a one-study-day week must not displace syllabus coverage.
    const fullWeek = start + (week + 1) * 7 * DAY_MS <= end;
    if (fullWeek && dates.length >= 2) consolidation.set(dates[dates.length - 1], week);
  }
  const learningDates = studyDates.filter(date => !consolidation.has(date));
  // Spread work evenly; no artificial sessions when the syllabus is shorter than the window.
  const hours = Math.max(1, options.hoursPerDay || 1);
  for (let index = 0; index < units.length && learningDates.length; index++) {
    const slot = Math.min(learningDates.length - 1, Math.floor(index * learningDates.length / units.length));
    const date = learningDates[slot];
    const previous = tasks[tasks.length - 1];
    // At most one small subtopic per study hour in a grouped task; overflow remains explicit.
    if (previous?.date === date && previous.subject === units[index].subject &&
        previous.topic.startsWith(units[index].topic.split(":")[0] + ":") && hours > 1) {
      const count = previous.topic.split("; ").length;
      if (count < Math.floor(hours)) {
        previous.topic += `; ${units[index].topic}`;
        continue;
      }
    }
    tasks.push({ ...units[index], date });
  }
  for (const [date, week] of consolidation) {
    const covered = tasks.filter(task => task.date <= date && !isGeneratedSession(task.topic));
    const subjects = [...new Set([...covered.map(task => task.subject), ...preservedTasks.filter(task => !isGeneratedSession(task.topic)).map(task => task.subject).filter((s): s is string => !!s)])];
    if (!subjects.length) continue;
    const isPractice = week % 2 === 0;
    const finalWindow = Date.parse(`${date}T00:00:00Z`) >= end - (end - start) * 0.1;
    const label = isPractice
      ? (finalWindow ? (hindi ? "पूर्ण मॉक परीक्षा" : "Full Mock Test") : (hindi ? "अभ्यास" : "Practice"))
      : (hindi ? "पुनरीक्षण" : "Revision");
    tasks.push({ date, topic: `${label}: ${subjects.join(", ")}`, subject: hindi ? "सभी विषय" : "All Subjects" });
  }
  tasks.push({ date: examDate, topic: "Exam Day", subject: "All the best! 🎓" });
  return tasks.sort((a, b) => a.date.localeCompare(b.date));
}