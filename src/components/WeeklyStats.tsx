import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { studyDataService } from "@/services/studyDataService";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { format, subDays } from "date-fns";
import { BarChart3, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface WeeklyStatsProps {
  examId: string;
}

interface SubjectStat {
  name: string;
  completed: number;
  total: number;
  avgScore: number;
}

const WeeklyStats = ({ examId }: WeeklyStatsProps) => {
  const { user } = useAuth();
  const [stats, setStats] = useState<SubjectStat[]>([]);
  const [weekTotal, setWeekTotal] = useState({ completed: 0, total: 0 });
  const [prevWeekPercent, setPrevWeekPercent] = useState(0);

  useEffect(() => {
    if (!user || !examId) return;
    fetchStats();
  }, [user, examId]);

  const fetchStats = async () => {
    if (!user) return;
    const today = new Date();
    const weekAgo = subDays(today, 7);
    const twoWeeksAgo = subDays(today, 14);
    const weekAgoStr = format(weekAgo, "yyyy-MM-dd");
    const todayStr = format(today, "yyyy-MM-dd");
    const twoWeeksAgoStr = format(twoWeeksAgo, "yyyy-MM-dd");

    try {
      const [allTasks, quizRes] = await Promise.all([
        studyDataService.getTasks(user.id, examId),
        Promise.resolve(supabase.from("quiz_results").select("score, task_id").eq("user_id", user.id)).catch(() => ({ data: [] })),
      ]);

      const thisWeek = allTasks.filter(t => t.task_date >= weekAgoStr && t.task_date <= todayStr);
      const prevWeek = allTasks.filter(t => t.task_date >= twoWeeksAgoStr && t.task_date < weekAgoStr);
      const quizzes = (quizRes as any)?.data || [];

    const thisCompleted = thisWeek.filter((t: any) => t.status === "completed").length;
    setWeekTotal({ completed: thisCompleted, total: thisWeek.length });

    const prevCompleted = prevWeek.filter((t: any) => t.status === "completed").length;
    setPrevWeekPercent(prevWeek.length > 0 ? Math.round((prevCompleted / prevWeek.length) * 100) : 0);

    // Group by subject
    const subjectMap = new Map<string, { completed: number; total: number; scores: number[] }>();
    const taskQuizMap = new Map<string, number>();
    quizzes.forEach((q: any) => taskQuizMap.set(q.task_id, q.score));

    thisWeek.forEach((t: any) => {
      const subj = t.subject || "General";
      const existing = subjectMap.get(subj) || { completed: 0, total: 0, scores: [] };
      existing.total++;
      if (t.status === "completed") existing.completed++;
      const score = taskQuizMap.get(t.id);
      if (score !== undefined) existing.scores.push(score);
      subjectMap.set(subj, existing);
    });

    setStats(
      Array.from(subjectMap.entries())
        .map(([name, s]) => ({
          name,
          completed: s.completed,
          total: s.total,
          avgScore: s.scores.length > 0 ? Math.round(s.scores.reduce((a, b) => a + b, 0) / s.scores.length) : 0,
        }))
        .sort((a, b) => b.total - a.total)
    );
    } catch (e) {
      console.warn("WeeklyStats fetch error:", e);
    }
  };

  const thisWeekPercent = weekTotal.total > 0 ? Math.round((weekTotal.completed / weekTotal.total) * 100) : 0;
  const trend = thisWeekPercent - prevWeekPercent;

  if (stats.length === 0) return null;

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <h3 className="font-display font-bold text-sm">This Week</h3>
          </div>
          <div className="flex items-center gap-1 text-xs">
            {trend > 0 ? (
              <><TrendingUp className="h-3.5 w-3.5 text-success" /><span className="text-success font-bold">+{trend}%</span></>
            ) : trend < 0 ? (
              <><TrendingDown className="h-3.5 w-3.5 text-destructive" /><span className="text-destructive font-bold">{trend}%</span></>
            ) : (
              <><Minus className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-muted-foreground">same</span></>
            )}
            <span className="text-muted-foreground">vs last week</span>
          </div>
        </div>

        <div className="text-center py-1">
          <span className="text-2xl font-display font-black text-foreground">{thisWeekPercent}%</span>
          <span className="text-xs text-muted-foreground ml-1">({weekTotal.completed}/{weekTotal.total} tasks)</span>
        </div>

        {/* Subject breakdown */}
        <div className="space-y-2.5">
          {stats.map((s, i) => {
            const pct = s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
            return (
              <motion.div key={s.name} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span className="font-medium truncate">{s.name}</span>
                  <div className="flex gap-2 flex-shrink-0">
                    {s.avgScore > 0 && <span className="text-muted-foreground">Quiz: {s.avgScore}%</span>}
                    <span className={pct >= 80 ? "text-success font-bold" : pct >= 50 ? "text-accent font-bold" : "text-destructive font-bold"}>
                      {pct}%
                    </span>
                  </div>
                </div>
                <Progress value={pct} className="h-1.5" />
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default WeeklyStats;
