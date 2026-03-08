import { useMemo, useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, subMonths, addMonths, isBefore, isAfter } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Flame, X, CheckCircle2, XCircle, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off|休息)/i;
const REST_DAY_CONTAINS = /(विश्राम|आराम\s*दिन|छुट्टी|no\s*study)/i;

const REVISION_PATTERNS = /^(final\s*revision|revision|revise|review\s*all)/i;
const REVISION_CONTAINS = /(रिवीजन|पुनरीक्षण|revision|mock\s*test|मॉक\s*टेस्ट|समग्र\s*अभ्यास)/i;

const PREEXAM_PATTERNS = /^(pre[- ]?exam|exam\s*prep|last[- ]?minute|exam\s*day)/i;
const PREEXAM_CONTAINS = /(परीक्षा\s*पूर्व|परीक्षा\s*के\s*लिए\s*आवश्यक|परीक्षा\s*केंद्र|एडमिट\s*कार्ड|pre[- ]?exam|exam\s*prep)/i;

type DayType = "rest" | "revision" | "preexam" | "normal";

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
  normal: "",
};

interface DailyTask {
  task_date: string;
  topic: string;
  subject: string | null;
  status: string;
}

interface CalendarHeatmapProps {
  tasks: DailyTask[];
}

const CalendarHeatmap = ({ tasks }: CalendarHeatmapProps) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Find the last task date to allow navigating to future months with tasks
  const lastTaskDate = useMemo(() => {
    if (tasks.length === 0) return new Date();
    const dates = tasks.map(t => new Date(t.task_date + "T00:00:00"));
    return dates.reduce((max, d) => d > max ? d : max, dates[0]);
  }, [tasks]);

  const { days, taskMap, specialDays, tasksByDate } = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start, end });

    const specialDays: Record<string, DayType> = {};
    const taskMap: Record<string, { total: number; completed: number }> = {};
    const tasksByDate: Record<string, DailyTask[]> = {};

    tasks.forEach((t) => {
      if (!tasksByDate[t.task_date]) tasksByDate[t.task_date] = [];
      tasksByDate[t.task_date].push(t);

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
  }, [tasks, currentMonth]);

  const getIntensityClass = (dateStr: string): string => {
    const special = specialDays[dateStr];
    if (special === "rest") return "bg-[hsl(var(--rest-day))]";
    if (special === "revision") return "bg-[hsl(var(--revision-day))]";
    if (special === "preexam") return "bg-[hsl(var(--preexam-day))]";
    const data = taskMap[dateStr];
    if (!data || data.total === 0) return "bg-muted";
    const ratio = data.completed / data.total;
    if (ratio === 0) return "bg-destructive/20";
    if (ratio < 0.5) return "bg-accent/40";
    if (ratio < 1) return "bg-accent/70";
    return "bg-success";
  };

  const getTooltip = (dateStr: string): string => {
    const special = specialDays[dateStr];
    if (special === "rest") return "Rest Day 😴";
    if (special === "revision") return "Final Revision 📖";
    if (special === "preexam") return "Pre-Exam Prep 🎯";
    const data = taskMap[dateStr];
    if (!data) return "No tasks";
    return `${data.completed}/${data.total} completed`;
  };

  const firstDayOffset = getDay(startOfMonth(currentMonth));
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const monthDates = days.map((d) => format(d, "yyyy-MM-dd"));
  const monthCompleted = monthDates.reduce((acc, d) => acc + (taskMap[d]?.completed || 0), 0);
  const monthTotal = monthDates.reduce((acc, d) => acc + (taskMap[d]?.total || 0), 0);

  const canGoNext = !isSameMonth(currentMonth, new Date()) && !isAfter(startOfMonth(addMonths(currentMonth, 1)), new Date());

  const selectedTasks = selectedDate ? (tasksByDate[selectedDate] || []) : [];
  const selectedSpecial = selectedDate ? specialDays[selectedDate] : undefined;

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
            const hasTasks = tasksByDate[dateStr]?.length > 0;
            return (
              <motion.div
                key={dateStr}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: day.getDate() * 0.01 }}
                title={`${format(day, "MMM d")} — ${getTooltip(dateStr)}`}
                onClick={() => hasTasks && setSelectedDate(isSelected ? null : dateStr)}
                className={`aspect-square rounded-md flex items-center justify-center text-[11px] font-medium transition-colors
                  ${hasTasks ? "cursor-pointer hover:ring-2 hover:ring-primary/50" : "cursor-default"}
                  ${getIntensityClass(dateStr)}
                  ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}
                  ${isSelected ? "ring-2 ring-foreground ring-offset-1 ring-offset-background" : ""}
                  ${taskMap[dateStr]?.completed ? "text-success-foreground" : "text-muted-foreground"}
                `}
              >
                {day.getDate()}
              </motion.div>
            );
          })}
        </div>

        {/* Selected date detail */}
        <AnimatePresence>
          {selectedDate && selectedTasks.length > 0 && (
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

                {selectedSpecial ? (
                  <p className="text-sm text-muted-foreground">{DAY_TYPE_LABELS[selectedSpecial]}</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedTasks.filter(t => getDayType(t.topic) === "normal").map((t, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs py-1 px-2 rounded-md bg-background">
                        {t.status === "completed" ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success flex-shrink-0 mt-0.5" />
                        ) : t.status === "failed" ? (
                          <XCircle className="h-3.5 w-3.5 text-destructive flex-shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className={`font-medium ${t.status === "completed" ? "line-through text-muted-foreground" : "text-foreground"}`}>
                            {t.topic}
                          </p>
                          {t.subject && (
                            <p className="text-[10px] text-muted-foreground">{t.subject}</p>
                          )}
                        </div>
                      </div>
                    ))}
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
              <div className="w-3 h-3 rounded-sm bg-destructive/20" />
              <div className="w-3 h-3 rounded-sm bg-accent/40" />
              <div className="w-3 h-3 rounded-sm bg-accent/70" />
              <div className="w-3 h-3 rounded-sm bg-success" />
              <span>More</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {monthCompleted}/{monthTotal} topics this month
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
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
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CalendarHeatmap;
