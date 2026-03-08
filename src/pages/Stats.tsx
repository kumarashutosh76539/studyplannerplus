import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, TrendingUp, TrendingDown, Minus, Brain, Target, Flame, AlertTriangle, CheckCircle2, BarChart3, Calendar } from "lucide-react";
import { format, subDays, subWeeks, subMonths, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off|休息)/i;
const REST_DAY_CONTAINS = /(विश्राम|आराम\s*दिन|छुट्टी|no\s*study)/i;
const REVISION_CONTAINS = /(रिवीजन|पुनरीक्षण|revision|mock\s*test|मॉक\s*टेस्ट|समग्र\s*अभ्यास)/i;
const REVISION_PATTERNS = /^(final\s*revision|revision|revise|review\s*all)/i;
const PREEXAM_PATTERNS = /^(pre[- ]?exam|exam\s*prep|last[- ]?minute|exam\s*day)/i;
const PREEXAM_CONTAINS = /(परीक्षा\s*पूर्व|परीक्षा\s*के\s*लिए\s*आवश्यक|परीक्षा\s*केंद्र|एडमिट\s*कार्ड|pre[- ]?exam|exam\s*prep)/i;

const isNonStudyDay = (topic: string) => {
  const t = topic.trim();
  return REST_DAY_PATTERNS.test(t) || REST_DAY_CONTAINS.test(t) ||
    REVISION_PATTERNS.test(t) || REVISION_CONTAINS.test(t) ||
    PREEXAM_PATTERNS.test(t) || PREEXAM_CONTAINS.test(t);
};
import { motion } from "framer-motion";

interface DailyTask {
  id: string;
  exam_id: string;
  task_date: string;
  topic: string;
  subject: string | null;
  status: string;
  quiz_score: number | null;
}

interface QuizResult {
  id: string;
  task_id: string;
  score: number;
  total: number;
  passed: boolean;
  created_at: string;
}

interface TopicStat {
  topic: string;
  subject: string;
  attempts: number;
  avgScore: number;
  passed: boolean;
  strength: "weak" | "average" | "strong";
}

const Stats = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState<{ id: string; exam_name: string; exam_date: string }[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("weekly");

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: examsData } = await supabase
        .from("exams").select("id, exam_name, exam_date").eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (examsData?.length) {
        setExams(examsData);
        setSelectedExamId(examsData[0].id);
      }
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!selectedExamId || !user) return;
    const fetchData = async () => {
      setLoading(true);
      const [{ data: t }, { data: q }] = await Promise.all([
        supabase.from("daily_tasks").select("id, exam_id, task_date, topic, subject, status, quiz_score")
          .eq("exam_id", selectedExamId).order("task_date", { ascending: true }),
        supabase.from("quiz_results").select("id, task_id, score, total, passed, created_at")
          .eq("user_id", user.id).order("created_at", { ascending: true }),
      ]);
      const filtered = (t || []).filter((task: any) => !isNonStudyDay(task.topic));
      setTasks(filtered as DailyTask[]);
      setQuizResults((q || []) as QuizResult[]);
      setLoading(false);
    };
    fetchData();
  }, [selectedExamId, user]);

  const taskIds = useMemo(() => new Set(tasks.map(t => t.id)), [tasks]);
  const relevantQuizzes = useMemo(() => quizResults.filter(q => taskIds.has(q.task_id)), [quizResults, taskIds]);

  // Period-filtered tasks
  const filteredTasks = useMemo(() => {
    const now = new Date();
    return tasks.filter(t => {
      const d = parseISO(t.task_date);
      if (period === "daily") return t.task_date === format(now, "yyyy-MM-dd");
      if (period === "weekly") return isWithinInterval(d, { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) });
      return isWithinInterval(d, { start: startOfMonth(now), end: endOfMonth(now) });
    });
  }, [tasks, period]);

  // Overview stats
  const overviewStats = useMemo(() => {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter(t => t.status === "completed").length;
    const failed = filteredTasks.filter(t => t.status === "failed").length;
    const pending = total - completed - failed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const avgQuizScore = relevantQuizzes.length > 0
      ? Math.round(relevantQuizzes.reduce((s, q) => s + (q.score / q.total) * 100, 0) / relevantQuizzes.length)
      : 0;
    return { total, completed, failed, pending, completionRate, avgQuizScore };
  }, [filteredTasks, relevantQuizzes]);

  // Topic-wise analysis
  const topicStats = useMemo(() => {
    const map = new Map<string, { topic: string; subject: string; scores: number[]; passed: boolean }>();
    tasks.forEach(t => {
      const key = `${t.subject || "General"}::${t.topic}`;
      if (!map.has(key)) map.set(key, { topic: t.topic, subject: t.subject || "General", scores: [], passed: t.status === "completed" });
      const entry = map.get(key)!;
      if (t.quiz_score !== null) entry.scores.push(t.quiz_score);
      if (t.status === "completed") entry.passed = true;
    });

    // Enrich with quiz results
    relevantQuizzes.forEach(q => {
      const task = tasks.find(t => t.id === q.task_id);
      if (task) {
        const key = `${task.subject || "General"}::${task.topic}`;
        const entry = map.get(key);
        if (entry) entry.scores.push((q.score / q.total) * 100);
      }
    });

    const stats: TopicStat[] = [];
    map.forEach(v => {
      const avgScore = v.scores.length > 0 ? Math.round(v.scores.reduce((a, b) => a + b, 0) / v.scores.length) : (v.passed ? 70 : 30);
      let strength: "weak" | "average" | "strong" = "average";
      if (avgScore >= 75) strength = "strong";
      else if (avgScore < 50) strength = "weak";
      stats.push({ topic: v.topic, subject: v.subject, attempts: v.scores.length, avgScore, passed: v.passed, strength });
    });
    return stats.sort((a, b) => a.avgScore - b.avgScore);
  }, [tasks, relevantQuizzes]);

  const weakTopics = topicStats.filter(t => t.strength === "weak");
  const averageTopics = topicStats.filter(t => t.strength === "average");
  const strongTopics = topicStats.filter(t => t.strength === "strong");
  const needsPractice = topicStats.filter(t => t.strength === "weak" || (t.strength === "average" && t.avgScore < 60)).slice(0, 10);

  // Subject-wise breakdown
  const subjectStats = useMemo(() => {
    const map = new Map<string, { completed: number; total: number; scores: number[] }>();
    tasks.forEach(t => {
      const sub = t.subject || "General";
      if (!map.has(sub)) map.set(sub, { completed: 0, total: 0, scores: [] });
      const e = map.get(sub)!;
      e.total++;
      if (t.status === "completed") e.completed++;
      if (t.quiz_score !== null) e.scores.push(t.quiz_score);
    });
    return Array.from(map.entries()).map(([name, v]) => ({
      name,
      completed: v.completed,
      total: v.total,
      rate: v.total > 0 ? Math.round((v.completed / v.total) * 100) : 0,
      avgScore: v.scores.length > 0 ? Math.round(v.scores.reduce((a, b) => a + b, 0) / v.scores.length) : null,
    })).sort((a, b) => b.rate - a.rate);
  }, [tasks]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const strengthColor = (s: "weak" | "average" | "strong") =>
    s === "strong" ? "text-success" : s === "weak" ? "text-destructive" : "text-accent";
  const strengthBg = (s: "weak" | "average" | "strong") =>
    s === "strong" ? "bg-success/10 text-success border-success/20" : s === "weak" ? "bg-destructive/10 text-destructive border-destructive/20" : "bg-accent/10 text-accent border-accent/20";

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-display font-black flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" /> Stats
          </h1>
          <p className="text-sm text-muted-foreground">Your learning analytics</p>
        </div>
      </div>

      {/* Exam selector */}
      {exams.length > 1 && (
        <Select value={selectedExamId} onValueChange={setSelectedExamId}>
          <SelectTrigger className="h-10 text-sm font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {exams.map(e => (
              <SelectItem key={e.id} value={e.id}>{e.exam_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Period toggle */}
      <div className="flex gap-1.5">
        {(["daily", "weekly", "monthly"] as const).map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              period === p ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: "Completion", value: `${overviewStats.completionRate}%`, sub: `${overviewStats.completed}/${overviewStats.total} topics`, icon: CheckCircle2, color: "text-success" },
          { label: "Avg Quiz Score", value: `${overviewStats.avgQuizScore}%`, sub: `${relevantQuizzes.length} quizzes`, icon: Brain, color: "text-primary" },
          { label: "Pending", value: `${overviewStats.pending}`, sub: "topics left", icon: Target, color: "text-secondary" },
          { label: "Failed", value: `${overviewStats.failed}`, sub: "need redo", icon: AlertTriangle, color: "text-destructive" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                  <span className="text-[10px] text-muted-foreground font-medium">{s.label}</span>
                </div>
                <p className="text-xl font-display font-black">{s.value}</p>
                <p className="text-[10px] text-muted-foreground">{s.sub}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Tabs: Topic Analysis / Subject / Practice */}
      <Tabs defaultValue="topics">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="topics" className="text-xs">🎯 Topics</TabsTrigger>
          <TabsTrigger value="subjects" className="text-xs">📚 Subjects</TabsTrigger>
          <TabsTrigger value="practice" className="text-xs">🔥 Practice</TabsTrigger>
        </TabsList>

        {/* TOPICS TAB */}
        <TabsContent value="topics" className="mt-3 space-y-3">
          {/* Strength distribution */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-display font-bold">Strength Distribution</p>
              <div className="flex gap-2">
                {[
                  { label: "Weak", count: weakTopics.length, color: "bg-destructive" },
                  { label: "Average", count: averageTopics.length, color: "bg-accent" },
                  { label: "Strong", count: strongTopics.length, color: "bg-success" },
                ].map(b => (
                  <div key={b.label} className="flex-1 text-center">
                    <div className={`h-2 rounded-full ${b.color} mb-1`} style={{ opacity: 0.7 }} />
                    <p className="text-lg font-display font-black">{b.count}</p>
                    <p className="text-[10px] text-muted-foreground">{b.label}</p>
                  </div>
                ))}
              </div>
              {topicStats.length > 0 && (
                <div className="h-3 rounded-full overflow-hidden flex bg-muted">
                  {weakTopics.length > 0 && <div className="bg-destructive h-full" style={{ width: `${(weakTopics.length / topicStats.length) * 100}%` }} />}
                  {averageTopics.length > 0 && <div className="bg-accent h-full" style={{ width: `${(averageTopics.length / topicStats.length) * 100}%` }} />}
                  {strongTopics.length > 0 && <div className="bg-success h-full" style={{ width: `${(strongTopics.length / topicStats.length) * 100}%` }} />}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Weak topics */}
          {weakTopics.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-display font-bold text-destructive flex items-center gap-1">
                <TrendingDown className="h-3.5 w-3.5" /> Weak Topics ({weakTopics.length})
              </p>
              {weakTopics.slice(0, 8).map((t, i) => (
                <TopicRow key={i} topic={t} strengthBg={strengthBg} />
              ))}
            </div>
          )}

          {/* Average topics */}
          {averageTopics.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-display font-bold text-accent flex items-center gap-1">
                <Minus className="h-3.5 w-3.5" /> Average Topics ({averageTopics.length})
              </p>
              {averageTopics.slice(0, 8).map((t, i) => (
                <TopicRow key={i} topic={t} strengthBg={strengthBg} />
              ))}
            </div>
          )}

          {/* Strong topics */}
          {strongTopics.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-display font-bold text-success flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5" /> Strong Topics ({strongTopics.length})
              </p>
              {strongTopics.slice(0, 8).map((t, i) => (
                <TopicRow key={i} topic={t} strengthBg={strengthBg} />
              ))}
            </div>
          )}

          {topicStats.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                Complete some quizzes to see topic analysis.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* SUBJECTS TAB */}
        <TabsContent value="subjects" className="mt-3 space-y-2">
          {subjectStats.map((s, i) => (
            <motion.div key={s.name} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-display font-bold">{s.name}</span>
                    <span className="text-xs font-bold text-primary">{s.rate}%</span>
                  </div>
                  <Progress value={s.rate} className="h-2 mb-1.5" />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>{s.completed}/{s.total} completed</span>
                    {s.avgScore !== null && <span>Avg quiz: {s.avgScore}%</span>}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
          {subjectStats.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No subject data available yet.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* PRACTICE TAB */}
        <TabsContent value="practice" className="mt-3 space-y-2">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3">
              <p className="text-xs font-display font-bold flex items-center gap-1 mb-2">
                <Flame className="h-3.5 w-3.5 text-destructive" /> Topics Needing More Practice
              </p>
              {needsPractice.length > 0 ? (
                <div className="space-y-1.5">
                  {needsPractice.map((t, i) => (
                    <div key={i} className="flex items-center justify-between py-1.5 px-2 rounded-md bg-muted/50 text-xs">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{t.topic}</p>
                        <p className="text-[10px] text-muted-foreground">{t.subject}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <span className="text-[10px] text-muted-foreground">{t.attempts} attempt{t.attempts !== 1 ? "s" : ""}</span>
                        <Badge variant="outline" className={strengthBg(t.strength)}>
                          {t.avgScore}%
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Great job! No weak topics found. Keep it up! 🎉
                </p>
              )}
            </CardContent>
          </Card>

          {/* Quick summary */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-display font-bold">📊 Quick Summary</p>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>• <span className="text-foreground font-medium">{topicStats.length}</span> total topics studied</p>
                <p>• <span className="text-success font-medium">{strongTopics.length}</span> topics mastered (75%+ score)</p>
                <p>• <span className="text-accent font-medium">{averageTopics.length}</span> topics need reinforcement</p>
                <p>• <span className="text-destructive font-medium">{weakTopics.length}</span> topics need serious attention</p>
                {relevantQuizzes.length > 0 && (
                  <p>• Quiz pass rate: <span className="text-primary font-medium">
                    {Math.round((relevantQuizzes.filter(q => q.passed).length / relevantQuizzes.length) * 100)}%
                  </span></p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const TopicRow = ({ topic, strengthBg }: { topic: TopicStat; strengthBg: (s: "weak" | "average" | "strong") => string }) => (
  <div className="flex items-center justify-between py-1.5 px-2 rounded-md bg-muted/50 text-xs">
    <div className="flex-1 min-w-0">
      <p className="font-medium truncate">{topic.topic}</p>
      <p className="text-[10px] text-muted-foreground">{topic.subject}</p>
    </div>
    <Badge variant="outline" className={`ml-2 ${strengthBg(topic.strength)}`}>
      {topic.avgScore}%
    </Badge>
  </div>
);

export default Stats;
