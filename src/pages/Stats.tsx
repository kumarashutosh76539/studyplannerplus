import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, TrendingUp, TrendingDown, Minus, Brain, Target, Flame, AlertTriangle, CheckCircle2, BarChart3, Calendar, FileText, Zap, Clock } from "lucide-react";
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
import { studyDataService } from "@/services/studyDataService";
import StudyTime3DGraph from "@/components/StudyTime3DGraph";
import { useLanguage } from "@/contexts/LanguageContext";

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

interface MockTestResult {
  id: string;
  score: number;
  total: number;
  accuracy: number;
  learning_score: number;
  speed_rating: string;
  confidence: number;
  avg_time_per_question: number;
  total_time_taken: number;
  timed_out: number;
  topic_stats: Record<string, { correct: number; total: number }> | null;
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
  const { t } = useLanguage();
  const [exams, setExams] = useState<{ id: string; exam_name: string; exam_date: string }[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);
  const [mockTestResults, setMockTestResults] = useState<MockTestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("weekly");

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const load = async () => {
      try {
        const examsData = await studyDataService.getExams(user.id);
        if (examsData?.length) {
          setExams(examsData.map(e => ({ id: e.id, exam_name: e.exam_name, exam_date: e.exam_date })));
          setSelectedExamId(examsData[0].id);
        } else {
          setLoading(false);
        }
      } catch {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!selectedExamId || !user) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        const [tasksData, qRes, mRes] = await Promise.all([
          studyDataService.getTasks(user.id, selectedExamId),
          Promise.resolve(supabase.from("quiz_results").select("id, task_id, score, total, passed, created_at")
            .eq("user_id", user.id).order("created_at", { ascending: true })).catch(() => ({ data: [] })),
          Promise.resolve(supabase.from("mock_test_results" as any).select("id, score, total, accuracy, learning_score, speed_rating, confidence, avg_time_per_question, total_time_taken, timed_out, topic_stats, created_at")
            .eq("user_id", user.id).eq("exam_id", selectedExamId).order("created_at", { ascending: true })).catch(() => ({ data: [] })),
        ]);
        const filtered = (tasksData || []).filter((task: any) => !isNonStudyDay(task.topic));
        setTasks(filtered as unknown as DailyTask[]);
        setQuizResults(((qRes as any)?.data || []) as QuizResult[]);
        setMockTestResults(((mRes as any)?.data || []) as unknown as MockTestResult[]);
      } catch (e) {
        console.warn("Stats fetchData error:", e);
      } finally {
        setLoading(false);
      }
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
    // Only consider COMPLETED tasks for stats — a topic that wasn't studied is not a "weak topic"
    tasks.filter(t => t.status === "completed").forEach(t => {
      const key = `${t.subject || "General"}::${t.topic}`;
      if (!map.has(key)) map.set(key, { topic: t.topic, subject: t.subject || "General", scores: [], passed: true });
      const entry = map.get(key)!;
      if (t.quiz_score !== null) entry.scores.push(t.quiz_score);
    });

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
      // Only include topics with actual quiz/test attempts — otherwise we cannot judge strength
      if (v.scores.length === 0) return;
      const avgScore = Math.round(v.scores.reduce((a, b) => a + b, 0) / v.scores.length);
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

  // Overall efficiency score
  const efficiencyData = useMemo(() => {
    const completionRate = overviewStats.completionRate;
    const quizScore = overviewStats.avgQuizScore;
    const mockAvgScore = mockTestResults.length > 0
      ? Math.round(mockTestResults.reduce((s, r) => s + (r.score / r.total) * 100, 0) / mockTestResults.length)
      : 0;
    const mockAvgConfidence = mockTestResults.length > 0
      ? Math.round(mockTestResults.reduce((s, r) => s + r.confidence, 0) / mockTestResults.length)
      : 0;
    const consistencyScore = mockTestResults.length >= 2
      ? Math.max(0, 100 - Math.round(
          mockTestResults.map(r => (r.score / r.total) * 100)
            .reduce((acc, v, _, arr) => acc + Math.abs(v - arr.reduce((a, b) => a + b, 0) / arr.length), 0) / mockTestResults.length
        ))
      : 0;

    // Weighted efficiency: 30% completion, 25% quiz, 25% mock, 10% confidence, 10% consistency
    const hasQuiz = relevantQuizzes.length > 0;
    const hasMock = mockTestResults.length > 0;
    let efficiency = 0;
    let divisor = 0;
    if (tasks.length > 0) { efficiency += completionRate * 0.3; divisor += 0.3; }
    if (hasQuiz) { efficiency += quizScore * 0.25; divisor += 0.25; }
    if (hasMock) { efficiency += mockAvgScore * 0.25 + mockAvgConfidence * 0.1 + consistencyScore * 0.1; divisor += 0.45; }
    const overallEfficiency = divisor > 0 ? Math.round(efficiency / divisor) : 0;

    // Trend from last 3 mock tests vs first 3
    let trend: "improving" | "declining" | "stable" = "stable";
    if (mockTestResults.length >= 4) {
      const first3 = mockTestResults.slice(0, 3).reduce((s, r) => s + (r.score / r.total) * 100, 0) / 3;
      const last3 = mockTestResults.slice(-3).reduce((s, r) => s + (r.score / r.total) * 100, 0) / 3;
      if (last3 - first3 > 5) trend = "improving";
      else if (first3 - last3 > 5) trend = "declining";
    }

    return { overallEfficiency, mockAvgScore, mockAvgConfidence, consistencyScore, trend, completionRate, quizScore };
  }, [overviewStats, mockTestResults, relevantQuizzes, tasks]);

  // Mock test topic/subject strength from topic_stats
  const mockSubjectStrength = useMemo(() => {
    const map = new Map<string, { correct: number; total: number }>();
    mockTestResults.forEach(r => {
      if (r.topic_stats && typeof r.topic_stats === "object") {
        Object.entries(r.topic_stats).forEach(([topic, stats]) => {
          const s = stats as { correct: number; total: number };
          if (!s || typeof s.correct !== "number") return;
          const existing = map.get(topic) || { correct: 0, total: 0 };
          existing.correct += s.correct;
          existing.total += s.total;
          map.set(topic, existing);
        });
      }
    });
    return Array.from(map.entries())
      .map(([name, v]) => {
        const accuracy = v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0;
        let strength: "weak" | "average" | "strong" = "average";
        if (accuracy >= 75) strength = "strong";
        else if (accuracy < 50) strength = "weak";
        return { name, correct: v.correct, total: v.total, accuracy, strength };
      })
      .sort((a, b) => a.accuracy - b.accuracy);
  }, [mockTestResults]);

  const mockWeak = mockSubjectStrength.filter(s => s.strength === "weak");
  const mockAverage = mockSubjectStrength.filter(s => s.strength === "average");
  const mockStrong = mockSubjectStrength.filter(s => s.strength === "strong");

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
            <BarChart3 className="h-5 w-5 text-primary" /> {t("Stats", "आँकड़े")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("Your learning analytics", "आपका लर्निंग एनालिटिक्स")}</p>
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
        {(["daily", "weekly", "monthly"] as const).map(p => {
          const label = p === "daily" ? t("Daily", "दैनिक") : p === "weekly" ? t("Weekly", "साप्ताहिक") : t("Monthly", "मासिक");
          return (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                period === p ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* 3D Study Time Graph */}
      {selectedExamId && (
        <StudyTime3DGraph
          examId={selectedExamId}
          examDate={exams.find(e => e.id === selectedExamId)?.exam_date || ""}
          period={period}
        />
      )}



      {/* Efficiency Score Card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-0 shadow-md ring-1 ring-primary/10 overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-display font-bold text-muted-foreground uppercase tracking-wider">{t("Overall Efficiency", "कुल दक्षता")}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-3xl font-display font-black text-primary">{efficiencyData.overallEfficiency}%</span>
                  {efficiencyData.trend === "improving" && <Badge className="bg-success/10 text-success border-success/20 text-[10px]"><TrendingUp className="h-3 w-3 mr-0.5" />{t("Improving", "सुधार")}</Badge>}
                  {efficiencyData.trend === "declining" && <Badge className="bg-destructive/10 text-destructive border-destructive/20 text-[10px]"><TrendingDown className="h-3 w-3 mr-0.5" />{t("Declining", "गिरावट")}</Badge>}
                  {efficiencyData.trend === "stable" && <Badge className="bg-muted text-muted-foreground text-[10px]"><Minus className="h-3 w-3 mr-0.5" />{t("Stable", "स्थिर")}</Badge>}
                </div>
              </div>
              <div className="h-16 w-16 relative flex items-center justify-center">
                <svg className="absolute inset-0 h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="hsl(var(--primary) / 0.15)" strokeWidth="5" />
                  <circle cx="32" cy="32" r="26" fill="none" stroke="hsl(var(--primary))" strokeWidth="5" strokeDasharray={`${efficiencyData.overallEfficiency * 1.6336} 163.36`} strokeLinecap="round" />
                </svg>
                <Zap className="h-5 w-5 text-primary" />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: t("Tasks", "कार्य"), value: `${efficiencyData.completionRate}%` },
                { label: t("Quiz", "क्विज़"), value: `${efficiencyData.quizScore}%` },
                { label: t("Mock", "मॉक"), value: `${efficiencyData.mockAvgScore}%` },
                { label: t("Consistency", "निरंतरता"), value: `${efficiencyData.consistencyScore}%` },
              ].map(m => (
                <div key={m.label} className="bg-muted/50 rounded-lg p-1.5 text-center">
                  <p className="text-sm font-display font-bold">{m.value}</p>
                  <p className="text-[9px] text-muted-foreground">{m.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: t("Completion", "पूर्णता"), value: `${overviewStats.completionRate}%`, sub: `${overviewStats.completed}/${overviewStats.total} ${t("topics", "टॉपिक")}`, icon: CheckCircle2, color: "text-success" },
          { label: t("Avg Quiz Score", "औसत क्विज़ स्कोर"), value: `${overviewStats.avgQuizScore}%`, sub: `${relevantQuizzes.length} ${t("quizzes", "क्विज़")}`, icon: Brain, color: "text-primary" },
          { label: t("Pending", "लंबित"), value: `${overviewStats.pending}`, sub: t("topics left", "टॉपिक शेष"), icon: Target, color: "text-secondary" },
          { label: t("Failed", "विफल"), value: `${overviewStats.failed}`, sub: t("need redo", "फिर से करें"), icon: AlertTriangle, color: "text-destructive" },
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

      {/* Tabs */}
      <Tabs defaultValue="insights">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="insights" className="text-xs">⚡ {t("Insights", "अंतर्दृष्टि")}</TabsTrigger>
          <TabsTrigger value="topics" className="text-xs">🎯 {t("Topics", "टॉपिक")}</TabsTrigger>
          <TabsTrigger value="subjects" className="text-xs">📚 {t("Subjects", "विषय")}</TabsTrigger>
          <TabsTrigger value="tests" className="text-xs">📝 {t("Tests", "टेस्ट")}</TabsTrigger>
          <TabsTrigger value="practice" className="text-xs">🔥 {t("Focus", "फोकस")}</TabsTrigger>
        </TabsList>

        {/* INSIGHTS TAB */}
        <TabsContent value="insights" className="mt-3 space-y-3">
          {/* Mock Test Subject Strength */}
          {mockSubjectStrength.length > 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-3 space-y-2">
                <p className="text-xs font-display font-bold flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-primary" /> {t("Subject Strength (from Mock Tests)", "विषय शक्ति (मॉक टेस्ट से)")}
                </p>
                {mockSubjectStrength.length > 0 && (
                  <div className="h-3 rounded-full overflow-hidden flex bg-muted mb-2">
                    {mockWeak.length > 0 && <div className="bg-destructive h-full" style={{ width: `${(mockWeak.length / mockSubjectStrength.length) * 100}%` }} />}
                    {mockAverage.length > 0 && <div className="bg-accent h-full" style={{ width: `${(mockAverage.length / mockSubjectStrength.length) * 100}%` }} />}
                    {mockStrong.length > 0 && <div className="bg-success h-full" style={{ width: `${(mockStrong.length / mockSubjectStrength.length) * 100}%` }} />}
                  </div>
                )}
                <div className="space-y-1.5">
                  {mockSubjectStrength.map((s, i) => (
                    <div key={s.name} className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-muted/50 text-xs">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className={`h-2 w-2 rounded-full flex-shrink-0 ${s.strength === "strong" ? "bg-success" : s.strength === "weak" ? "bg-destructive" : "bg-accent"}`} />
                        <span className="font-semibold truncate">{s.name}</span>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <span className="text-[10px] text-muted-foreground">{s.correct}/{s.total}</span>
                        <Badge variant="outline" className={strengthBg(s.strength)}>{s.accuracy}%</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Weak Areas Summary */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-display font-bold flex items-center gap-1.5 text-destructive">
                <AlertTriangle className="h-3.5 w-3.5" /> {t("Weak Areas", "कमजोर क्षेत्र")} ({mockWeak.length + weakTopics.length})
              </p>
              {(mockWeak.length > 0 || weakTopics.length > 0) ? (
                <div className="space-y-1">
                  {mockWeak.map(s => (
                    <div key={`mock-${s.name}`} className="flex items-center justify-between text-xs py-1 px-2 rounded bg-destructive/5">
                      <span className="truncate flex-1">{s.name}</span>
                      <div className="flex items-center gap-1.5 ml-2">
                        <Badge variant="outline" className="text-[9px] h-4 bg-muted">Mock</Badge>
                        <span className="font-bold text-destructive">{s.accuracy}%</span>
                      </div>
                    </div>
                  ))}
                  {weakTopics.slice(0, 5).map(t => (
                    <div key={`quiz-${t.topic}`} className="flex items-center justify-between text-xs py-1 px-2 rounded bg-destructive/5">
                      <span className="truncate flex-1">{t.topic}</span>
                      <div className="flex items-center gap-1.5 ml-2">
                        <Badge variant="outline" className="text-[9px] h-4 bg-muted">Quiz</Badge>
                        <span className="font-bold text-destructive">{t.avgScore}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-2">{t("No weak areas found! 🎉", "कोई कमजोर क्षेत्र नहीं मिला! 🎉")}</p>
              )}
            </CardContent>
          </Card>

          {/* Strong Areas Summary */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-display font-bold flex items-center gap-1.5 text-success">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t("Strong Areas", "मजबूत क्षेत्र")} ({mockStrong.length + strongTopics.length})
              </p>
              {(mockStrong.length > 0 || strongTopics.length > 0) ? (
                <div className="space-y-1">
                  {mockStrong.map(s => (
                    <div key={`mock-${s.name}`} className="flex items-center justify-between text-xs py-1 px-2 rounded bg-success/5">
                      <span className="truncate flex-1">{s.name}</span>
                      <div className="flex items-center gap-1.5 ml-2">
                        <Badge variant="outline" className="text-[9px] h-4 bg-muted">Mock</Badge>
                        <span className="font-bold text-success">{s.accuracy}%</span>
                      </div>
                    </div>
                  ))}
                  {strongTopics.slice(0, 5).map(t => (
                    <div key={`quiz-${t.topic}`} className="flex items-center justify-between text-xs py-1 px-2 rounded bg-success/5">
                      <span className="truncate flex-1">{t.topic}</span>
                      <div className="flex items-center gap-1.5 ml-2">
                        <Badge variant="outline" className="text-[9px] h-4 bg-muted">Quiz</Badge>
                        <span className="font-bold text-success">{t.avgScore}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-2">{t("Complete more topics to see strengths.", "मजबूती देखने के लिए अधिक टॉपिक पूरे करें।")}</p>
              )}
            </CardContent>
          </Card>

          {/* Quick Efficiency Breakdown */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-display font-bold">📊 {t("Efficiency Breakdown", "दक्षता विश्लेषण")}</p>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>• {t("Task completion", "कार्य पूर्णता")}: <span className="text-foreground font-semibold">{efficiencyData.completionRate}%</span></p>
                <p>• {t("Quiz accuracy", "क्विज़ सटीकता")}: <span className="text-foreground font-semibold">{efficiencyData.quizScore}%</span></p>
                {mockTestResults.length > 0 && (
                  <>
                    <p>• {t("Mock test average", "मॉक टेस्ट औसत")}: <span className="text-foreground font-semibold">{efficiencyData.mockAvgScore}%</span></p>
                    <p>• {t("Confidence level", "आत्मविश्वास स्तर")}: <span className="text-foreground font-semibold">{efficiencyData.mockAvgConfidence}%</span></p>
                    <p>• {t("Score consistency", "स्कोर निरंतरता")}: <span className="text-foreground font-semibold">{efficiencyData.consistencyScore}%</span></p>
                  </>
                )}
                <p>• {t("Overall", "कुल")}: <span className="text-primary font-bold">{efficiencyData.overallEfficiency}%</span>
                  {efficiencyData.overallEfficiency >= 75 ? t(" — Excellent! 🌟", " — उत्कृष्ट! 🌟") :
                   efficiencyData.overallEfficiency >= 50 ? t(" — Good, keep pushing! 💪", " — अच्छा, जारी रखें! 💪") :
                   t(" — Needs improvement, stay consistent! 📈", " — सुधार आवश्यक, निरंतर रहें! 📈")}
                </p>
              </div>
            </CardContent>
          </Card>

          {mockSubjectStrength.length === 0 && topicStats.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                {t("Complete quizzes and mock tests to see detailed insights.", "विस्तृत जानकारी देखने के लिए क्विज़ और मॉक टेस्ट पूरे करें।")}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* TOPICS TAB */}
        <TabsContent value="topics" className="mt-3 space-y-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-display font-bold">{t("Strength Distribution", "शक्ति वितरण")}</p>
              <div className="flex gap-2">
                {[
                  { label: t("Weak", "कमजोर"), count: weakTopics.length, color: "bg-destructive" },
                  { label: t("Average", "औसत"), count: averageTopics.length, color: "bg-accent" },
                  { label: t("Strong", "मजबूत"), count: strongTopics.length, color: "bg-success" },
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

          {weakTopics.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-display font-bold text-destructive flex items-center gap-1">
                <TrendingDown className="h-3.5 w-3.5" /> {t("Weak Topics", "कमजोर टॉपिक")} ({weakTopics.length})
              </p>
              {weakTopics.slice(0, 8).map((t, i) => (
                <TopicRow key={i} topic={t} strengthBg={strengthBg} />
              ))}
            </div>
          )}

          {averageTopics.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-display font-bold text-accent flex items-center gap-1">
                <Minus className="h-3.5 w-3.5" /> {t("Average Topics", "औसत टॉपिक")} ({averageTopics.length})
              </p>
              {averageTopics.slice(0, 8).map((t, i) => (
                <TopicRow key={i} topic={t} strengthBg={strengthBg} />
              ))}
            </div>
          )}

          {strongTopics.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-display font-bold text-success flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5" /> {t("Strong Topics", "मजबूत टॉपिक")} ({strongTopics.length})
              </p>
              {strongTopics.slice(0, 8).map((t, i) => (
                <TopicRow key={i} topic={t} strengthBg={strengthBg} />
              ))}
            </div>
          )}

          {topicStats.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                {t("Complete some quizzes to see topic analysis.", "टॉपिक विश्लेषण देखने के लिए कुछ क्विज़ पूरे करें।")}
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
                    <span>{s.completed}/{s.total} {t("completed", "पूर्ण")}</span>
                    {s.avgScore !== null && <span>{t("Avg quiz", "औसत क्विज़")}: {s.avgScore}%</span>}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
          {subjectStats.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                {t("No subject data available yet.", "अभी कोई विषय डेटा उपलब्ध नहीं।")}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* TESTS TAB - Mock test trends */}
        <TabsContent value="tests" className="mt-3 space-y-3">
          {mockTestResults.length > 0 ? (
            <>
              {/* Latest test summary */}
              <Card className="border-0 shadow-lg ring-1 ring-primary/10">
                <CardContent className="p-4">
                  <p className="text-xs font-display font-bold flex items-center gap-1.5 mb-3">
                    <FileText className="h-3.5 w-3.5 text-primary" /> {t("Latest Test Result", "नवीनतम टेस्ट परिणाम")}
                  </p>
                  {(() => {
                    const latest = mockTestResults[mockTestResults.length - 1];
                    return (
                      <div className="grid grid-cols-3 gap-2">
                        <div className="text-center bg-muted/50 rounded-lg p-2.5">
                          <p className="text-xl font-display font-black text-primary">{Math.round((latest.score / latest.total) * 100)}%</p>
                          <p className="text-[10px] text-muted-foreground">{t("Score", "स्कोर")}</p>
                        </div>
                        <div className="text-center bg-muted/50 rounded-lg p-2.5">
                          <p className="text-xl font-display font-black text-primary">{latest.learning_score}%</p>
                          <p className="text-[10px] text-muted-foreground">{t("Learning", "सीखना")}</p>
                        </div>
                        <div className="text-center bg-muted/50 rounded-lg p-2.5">
                          <p className="text-xl font-display font-black text-primary">{latest.confidence}%</p>
                          <p className="text-[10px] text-muted-foreground">{t("Confidence", "आत्मविश्वास")}</p>
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>

              {/* Trends over time */}
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4 space-y-3">
                  <p className="text-xs font-display font-bold flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-primary" /> {t("Test History", "टेस्ट इतिहास")} ({mockTestResults.length} {t("tests", "टेस्ट")})
                  </p>
                  <div className="space-y-2">
                    {mockTestResults.slice().reverse().map((result, i) => {
                      const scorePercent = Math.round((result.score / result.total) * 100);
                      const trend = i < mockTestResults.length - 1
                        ? scorePercent - Math.round((mockTestResults[mockTestResults.length - 2 - i]?.score / mockTestResults[mockTestResults.length - 2 - i]?.total) * 100)
                        : 0;
                      return (
                        <motion.div key={result.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                          <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-bold">{format(parseISO(result.created_at), "dd MMM yyyy")}</span>
                                {i === 0 && <Badge variant="outline" className="text-[9px] h-4 bg-primary/10 text-primary border-primary/20">{t("Latest", "नवीनतम")}</Badge>}
                              </div>
                              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                                <span className="flex items-center gap-0.5"><Brain className="h-3 w-3" /> {result.learning_score}%</span>
                                <span className="flex items-center gap-0.5"><Zap className="h-3 w-3" /> {result.confidence}%</span>
                                <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" /> {Math.round(result.avg_time_per_question)}s/Q</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`text-lg font-display font-black ${scorePercent >= 60 ? "text-success" : scorePercent >= 40 ? "text-accent" : "text-destructive"}`}>
                                {scorePercent}%
                              </p>
                              <p className="text-[10px] text-muted-foreground">{result.score}/{result.total}</p>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Averages */}
              <Card className="border-0 shadow-sm">
                <CardContent className="p-3 space-y-2">
                  <p className="text-xs font-display font-bold">📊 {t("Test Averages", "टेस्ट औसत")}</p>
                  {(() => {
                    const avgScore = Math.round(mockTestResults.reduce((s, r) => s + (r.score / r.total) * 100, 0) / mockTestResults.length);
                    const avgLearning = Math.round(mockTestResults.reduce((s, r) => s + r.learning_score, 0) / mockTestResults.length);
                    const avgConfidence = Math.round(mockTestResults.reduce((s, r) => s + r.confidence, 0) / mockTestResults.length);
                    const avgTime = Math.round(mockTestResults.reduce((s, r) => s + r.avg_time_per_question, 0) / mockTestResults.length);
                    return (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                          <p className="text-lg font-display font-black text-primary">{avgScore}%</p>
                          <p className="text-[10px] text-muted-foreground">{t("Avg Score", "औसत स्कोर")}</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                          <p className="text-lg font-display font-black text-primary">{avgLearning}%</p>
                          <p className="text-[10px] text-muted-foreground">{t("Avg Learning", "औसत सीखना")}</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                          <p className="text-lg font-display font-black text-primary">{avgConfidence}%</p>
                          <p className="text-[10px] text-muted-foreground">{t("Avg Confidence", "औसत आत्मविश्वास")}</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                          <p className="text-lg font-display font-black text-primary">{avgTime}s</p>
                          <p className="text-[10px] text-muted-foreground">{t("Avg Time/Q", "औसत समय/प्रश्न")}</p>
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8 text-center">
                <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">{t("No test results yet.", "अभी कोई टेस्ट परिणाम नहीं।")}</p>
                <p className="text-xs text-muted-foreground mt-1">{t("Complete a topic to automatically start a test!", "टेस्ट स्वतः शुरू करने के लिए कोई टॉपिक पूरा करें!")}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* PRACTICE TAB */}
        <TabsContent value="practice" className="mt-3 space-y-2">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3">
              <p className="text-xs font-display font-bold flex items-center gap-1 mb-2">
                <Flame className="h-3.5 w-3.5 text-destructive" /> {t("Topics Needing More Practice", "अधिक अभ्यास चाहिए ऐसे टॉपिक")}
              </p>
              {needsPractice.length > 0 ? (
                <div className="space-y-1.5">
                  {needsPractice.map((tp, i) => (
                    <div key={i} className="flex items-center justify-between py-1.5 px-2 rounded-md bg-muted/50 text-xs">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{tp.topic}</p>
                        <p className="text-[10px] text-muted-foreground">{tp.subject}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <span className="text-[10px] text-muted-foreground">{tp.attempts} {tp.attempts !== 1 ? t("attempts", "प्रयास") : t("attempt", "प्रयास")}</span>
                        <Badge variant="outline" className={strengthBg(tp.strength)}>
                          {tp.avgScore}%
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {t("Great job! No weak topics found. Keep it up! 🎉", "बहुत बढ़िया! कोई कमजोर टॉपिक नहीं। ऐसे ही जारी रखें! 🎉")}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-display font-bold">📊 {t("Quick Summary", "त्वरित सारांश")}</p>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>• <span className="text-foreground font-medium">{topicStats.length}</span> {t("total topics studied", "कुल टॉपिक पढ़े गए")}</p>
                <p>• <span className="text-success font-medium">{strongTopics.length}</span> {t("topics mastered (75%+ score)", "टॉपिक में महारत (75%+ स्कोर)")}</p>
                <p>• <span className="text-accent font-medium">{averageTopics.length}</span> {t("topics need reinforcement", "टॉपिक को सुदृढ़ करना है")}</p>
                <p>• <span className="text-destructive font-medium">{weakTopics.length}</span> {t("topics need serious attention", "टॉपिक पर गंभीर ध्यान चाहिए")}</p>
                {relevantQuizzes.length > 0 && (
                  <p>• {t("Quiz pass rate", "क्विज़ पास दर")}: <span className="text-primary font-medium">
                    {Math.round((relevantQuizzes.filter(q => q.passed).length / relevantQuizzes.length) * 100)}%
                  </span></p>
                )}
                {mockTestResults.length > 0 && (
                  <p>• <span className="text-primary font-medium">{mockTestResults.length}</span> {t("tests completed", "टेस्ट पूरे हुए")}</p>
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
