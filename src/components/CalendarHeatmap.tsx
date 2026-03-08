import { useMemo, useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, subMonths, addMonths, isSameMonth } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { motion } from "framer-motion";

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off|休息)/i;
const REVISION_PATTERNS = /^(final\s*revision|revision|revise|review\s*all)/i;
const PREEXAM_PATTERNS = /^(pre[- ]?exam|exam\s*prep|last[- ]?minute|exam\s*day)/i;

type DayType = "rest" | "revision" | "preexam" | "normal";

const getDayType = (topic: string): DayType => {
  const t = topic.trim();
  if (REST_DAY_PATTERNS.test(t)) return "rest";
  if (REVISION_PATTERNS.test(t)) return "revision";
  if (PREEXAM_PATTERNS.test(t)) return "preexam";
  return "normal";
};

interface DailyTask {
  task_date: string;
  topic: string;
  status: string;
}

interface CalendarHeatmapProps {
  tasks: DailyTask[];
}

const CalendarHeatmap = ({ tasks }: CalendarHeatmapProps) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const { days, taskMap, specialDays } = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start, end });

    const specialDays: Record<string, DayType> = {};
    const taskMap: Record<string, { total: number; completed: number }> = {};

    tasks.forEach((t) => {
      const type = getDayType(t.topic);
      if (type !== "normal") {
        specialDays[t.task_date] = type;
        return;
      }
      if (!taskMap[t.task_date]) taskMap[t.task_date] = { total: 0, completed: 0 };
      taskMap[t.task_date].total++;
      if (t.status === "completed") taskMap[t.task_date].completed++;
    });

    return { days, taskMap, specialDays };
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

  // Stats for current month
  const monthDates = days.map((d) => format(d, "yyyy-MM-dd"));
  const monthCompleted = monthDates.reduce((acc, d) => acc + (taskMap[d]?.completed || 0), 0);
  const monthTotal = monthDates.reduce((acc, d) => acc + (taskMap[d]?.total || 0), 0);

  return (
    <Card className="border-0 shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-display flex items-center gap-2">
            <Flame className="h-5 w-5 text-accent" />
            Study Activity
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium w-28 text-center">{format(currentMonth, "MMMM yyyy")}</span>
            <Button
              variant="ghost" size="icon" className="h-7 w-7"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              disabled={isSameMonth(currentMonth, new Date())}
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
            return (
              <motion.div
                key={dateStr}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: day.getDate() * 0.01 }}
                title={`${format(day, "MMM d")} — ${getTooltip(dateStr)}`}
                className={`aspect-square rounded-md flex items-center justify-center text-[11px] font-medium transition-colors cursor-default
                  ${getIntensityClass(dateStr)}
                  ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}
                  ${taskMap[dateStr]?.completed ? "text-success-foreground" : "text-muted-foreground"}
                `}
              >
                {day.getDate()}
              </motion.div>
            );
          })}
        </div>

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
