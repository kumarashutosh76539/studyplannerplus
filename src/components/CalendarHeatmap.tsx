import { useMemo, useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, subMonths, addMonths, isAfter, isBefore, isToday as isDateToday } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Flame, X, CheckCircle2, XCircle, Clock, GraduationCap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off|休息)/i;
const REST_DAY_CONTAINS = /(विश्राम|आराम\s*दिन|छुट्टी|no\s*study)/i;

const REVISION_PATTERNS = /^(final\s*revision|revision|revise|review\s*all)/i;
const REVISION_CONTAINS = /(रिवीजन|पुनरीक्षण|revision|mock\s*test|मॉक\s*टेस्ट|समग्र\s*अभ्यास)/i;

const PREEXAM_PATTERNS = /^(pre[- ]?exam|exam\s*prep|last[- ]?minute|exam\s*day)/i;
const PREEXAM_CONTAINS = /(परीक्षा\s*पूर्व|परीक्षा\s*के\s*लिए\s*आवश्यक|परीक्षा\s*केंद्र|एडमिट\s*कार्ड|pre[- ]?exam|exam\s*prep)/i;

type DayType = "rest" | "revision" | "preexam" | "exam" | "normal";

const getDayType = (topic: string): DayType => {
  const t = topic.trim();
  if (REST_DAY_PATTERNS.test(t) || REST_DAY_CONTAINS.test(t)) return "rest";
  if (PREEXAM_PATTERNS.test(t) || PREEXAM_CONTAINS.test(t)) return "preexam";
  if (REVISION_PATTERNS.test(t) || REVISION_CONTAINS.test(t)) return "revision";
  return "normal";
};

const DAY_TYPE_LABELS: Record<DayType, string> = {
  rest: "😴 Rest Day",
  revision: "📖 Final Revision",
  preexam: "🎯 Pre-Exam Prep",
  exam: "🎓 Exam Day",
  normal: "",
};

interface DailyTask {
  task_date: string;
  topic: string;
  subject: string | null;
  status: string;
}

interface Syllabus {
  subjects?: {
    name: string;
    topics: { name: string; subtopics: string[] }[];
  }[];
}

interface CalendarHeatmapProps {
  tasks: DailyTask[];
  examDate?: string;
  syllabus?: Syllabus | null;
}

const CalendarHeatmap = ({ tasks, examDate, syllabus }: CalendarHeatmapProps) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const lastTaskDate = useMemo(() => {
    const dates = tasks.map(t => new Date(t.task_date + "T00:00:00"));
    if (examDate) dates.push(new Date(examDate + "T00:00:00"));
    if (dates.length === 0) return new Date();
    return dates.reduce((max, d) => d > max ? d : max, dates[0]);
  }, [tasks, examDate]);

  // Build a lookup: topic name → subtopics from syllabus
  const subtopicMap = useMemo(() => {
    const map: Record<string, { subject: string; subtopics: string[] }> = {};
    if (!syllabus?.subjects) return map;
    syllabus.subjects.forEach((subj) => {
      subj.topics.forEach((topic) => {
        map[topic.name] = { subject: subj.name, subtopics: topic.subtopics || [] };
      });
    });
    return map;
  }, [syllabus]);

  const { days, taskMap, specialDays, tasksByDate } = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start, end });

    const specialDays: Record<string, DayType> = {};
    const taskMap: Record<string, { total: number; completed: number }> = {};
    const tasksByDate: Record<string, DailyTask[]> = {};

    // Mark exam date
    if (examDate) specialDays[examDate] = "exam";

    tasks.forEach((t) => {
      if (!tasksByDate[t.task_date]) tasksByDate[t.task_date] = [];
      tasksByDate[t.task_date].push(t);

      if (t.task_date === examDate) return; // exam date already marked

      const type = getDayType(t.topic);
      if (type !== "normal") {
        specialDays[t.task_date] = type;
        return;
      }
      if (!taskMap[t.task_date]) taskMap[t.task_date] = { total: 0, completed: 0 };
      taskMap[t.task_date].total++;
      if (t.status === "completed") taskMap[t.task_date].completed++;
    });

    return { days, taskMap, specialDays, tasksByDate };
  }, [tasks, currentMonth, examDate]);

  const getIntensityClass = (dateStr: string): string => {
    const special = specialDays[dateStr];
    if (special === "exam") return "bg-[hsl(var(--exam-day))]";
    if (special === "rest") return "bg-[hsl(var(--rest-day))]";
    if (special === "revision") return "bg-[hsl(var(--revision-day))]";
    if (special === "preexam") return "bg-[hsl(var(--preexam-day))]";
    const data = taskMap[dateStr];
    if (!data || data.total === 0) return "bg-muted";
    const dateObj = new Date(dateStr + "T00:00:00");
    const todayObj = new Date();
    todayObj.setHours(0, 0, 0, 0);
    const isFuture = isAfter(dateObj, todayObj);
    const ratio = data.completed / data.total;
    // Future days with pending tasks → soft primary tint
    if (ratio === 0 && isFuture) return "bg-primary/15";
    // Past missed days → soft destructive
    if (ratio === 0) return "bg-destructive/25";
    // Progress scale uses brand success (teal-green) for a coherent GitHub-style ramp
    if (ratio < 0.5) return "bg-success/30";
    if (ratio < 1) return "bg-success/60";
    return "bg-success";
  };

  const getTextClass = (dateStr: string): string => {
    const special = specialDays[dateStr];
    if (special === "exam") return "text-destructive-foreground font-bold";
    if (special) return "text-primary-foreground";
    if (taskMap[dateStr]?.completed) return "text-success-foreground";
    return "text-muted-foreground";
  };

  const getTooltip = (dateStr: string): string => {
    const special = specialDays[dateStr];
    if (special === "exam") return "🎓 Exam Day!";
    if (special === "rest") return "Rest Day 😴";
    if (special === "revision") return "Final Revision 📖";
    if (special === "preexam") return "Pre-Exam Prep 🎯";
    const data = taskMap[dateStr];
    if (!data) return "No tasks";
    return `${data.completed}/${data.total} completed`;
  };

  // Find matching subtopics for a task topic
  const findSubtopics = (topic: string): { subject: string; subtopics: string[] } | null => {
    // Direct match
    if (subtopicMap[topic]) return subtopicMap[topic];
    // Fuzzy: find a syllabus topic whose name is contained in the task topic or vice versa
    for (const [key, val] of Object.entries(subtopicMap)) {
      if (topic.includes(key) || key.includes(topic)) return val;
    }
    return null;
  };

  const firstDayOffset = getDay(startOfMonth(currentMonth));
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const monthDates = days.map((d) => format(d, "yyyy-MM-dd"));
  const monthCompleted = monthDates.reduce((acc, d) => acc + (taskMap[d]?.completed || 0), 0);
  const monthTotal = monthDates.reduce((acc, d) => acc + (taskMap[d]?.total || 0), 0);

  const canGoNext = !isAfter(startOfMonth(addMonths(currentMonth, 1)), startOfMonth(addMonths(lastTaskDate, 1)));

  const selectedTasks = selectedDate ? (tasksByDate[selectedDate] || []) : [];
  const selectedSpecial = selectedDate ? specialDays[selectedDate] : undefined;
  const isExamDateSelected = selectedDate === examDate;

  return (
    <Card className="border-0 shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-display flex items-center gap-2">
            <Flame className="h-5 w-5 text-accent" />
            Study Activity
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setCurrentMonth(subMonths(currentMonth, 1)); setSelectedDate(null); }}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium w-28 text-center">{format(currentMonth, "MMMM yyyy")}</span>
            <Button
              variant="ghost" size="icon" className="h-7 w-7"
              onClick={() => { setCurrentMonth(addMonths(currentMonth, 1)); setSelectedDate(null); }}
              disabled={!canGoNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0 pb-4">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {weekdays.map((d) => (
            <div key={d} className="text-center text-[10px] text-muted-foreground font-medium">{d}</div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}
          {days.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const isToday = dateStr === format(new Date(), "yyyy-MM-dd");
            const isSelected = dateStr === selectedDate;
            const hasTasks = (tasksByDate[dateStr]?.length ?? 0) > 0 || dateStr === examDate;
            return (
              <motion.div
                key={dateStr}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: day.getDate() * 0.01 }}
                title={`${format(day, "MMM d")} — ${getTooltip(dateStr)}`}
                onClick={() => hasTasks && setSelectedDate(isSelected ? null : dateStr)}
                className={`aspect-square rounded-md flex items-center justify-center text-[11px] transition-colors
                  ${hasTasks ? "cursor-pointer hover:ring-2 hover:ring-primary/50" : "cursor-default"}
                  ${getIntensityClass(dateStr)}
                  ${getTextClass(dateStr)}
                  ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}
                  ${isSelected ? "ring-2 ring-foreground ring-offset-1 ring-offset-background" : ""}
                `}
              >
                {day.getDate()}
              </motion.div>
            );
          })}
        </div>

        {/* Selected date detail */}
        <AnimatePresence>
          {selectedDate && (selectedTasks.length > 0 || isExamDateSelected) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-3 p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-display font-bold text-foreground">
                    {format(new Date(selectedDate + "T00:00:00"), "EEE, MMM d")}
                  </p>
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setSelectedDate(null)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>

                {isExamDateSelected ? (
                  <div className="flex items-center gap-2 text-sm">
                    <GraduationCap className="h-4 w-4 text-destructive" />
                    <span className="font-bold text-destructive">🎓 Exam Day!</span>
                  </div>
                ) : selectedSpecial ? (
                  <p className="text-sm text-muted-foreground">{DAY_TYPE_LABELS[selectedSpecial]}</p>
                ) : (
                  <div className="space-y-2">
                    {selectedTasks.filter(t => getDayType(t.topic) === "normal").map((t, i) => {
                      const matched = findSubtopics(t.topic);
                      return (
                        <div key={i} className="rounded-md bg-background border border-border/50 overflow-hidden">
                          <div className="flex items-start gap-2 text-xs py-1.5 px-2">
                            {t.status === "completed" ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-success flex-shrink-0 mt-0.5" />
                            ) : t.status === "failed" ? (
                              <XCircle className="h-3.5 w-3.5 text-destructive flex-shrink-0 mt-0.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className={`font-medium ${t.status === "completed" ? "line-through text-muted-foreground" : "text-foreground"}`}>
                                {t.topic}
                              </p>
                              {t.subject && (
                                <p className="text-[10px] text-primary/70 font-medium mt-0.5">{t.subject}</p>
                              )}
                            </div>
                          </div>
                          {matched && matched.subtopics.length > 0 && (
                            <div className="px-2 pb-1.5 pt-0 ml-6 border-t border-border/30">
                              <ul className="space-y-0.5 mt-1">
                                {matched.subtopics.map((st, si) => (
                                  <li key={si} className="text-[10px] text-muted-foreground pl-2.5 relative before:content-['•'] before:absolute before:left-0 before:text-primary/50">
                                    {st}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Legend + stats */}
        <div className="flex flex-col gap-2 mt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <span>Less</span>
              <div className="w-3 h-3 rounded-sm bg-muted" />
              <div className="w-3 h-3 rounded-sm bg-destructive/25" title="Missed" />
              <div className="w-3 h-3 rounded-sm bg-success/30" />
              <div className="w-3 h-3 rounded-sm bg-success/60" />
              <div className="w-3 h-3 rounded-sm bg-success" />
              <span>More</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {monthCompleted}/{monthTotal} topics this month
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-[10px] text-muted-foreground flex-wrap">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-[hsl(var(--rest-day))]" />
              <span>Rest</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-[hsl(var(--revision-day))]" />
              <span>Revision</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-[hsl(var(--preexam-day))]" />
              <span>Pre-Exam</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-[hsl(var(--exam-day))]" />
              <span>Exam</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CalendarHeatmap;
