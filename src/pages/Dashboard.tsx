import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { format, differenceInCalendarDays, parseISO, startOfDay } from "date-fns";

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off|休息)/i;
const REST_DAY_CONTAINS = /(विश्राम|आराम\s*दिन|छुट्टी|no\s*study)/i;
const isRestDay = (topic: string) => {
  const t = topic.trim();
  return REST_DAY_PATTERNS.test(t) || REST_DAY_CONTAINS.test(t);
};
import {
  Target, Trophy, CheckCircle2, Clock, XCircle, Loader2,
  ChevronDown, ChevronRight, BookMarked, Download, Timer, EyeOff,
} from "lucide-react";
import CalendarHeatmap from "@/components/CalendarHeatmap";
import MotivationalQuote from "@/components/MotivationalQuote";
import WeeklyStats from "@/components/WeeklyStats";
import StudyTimer from "@/components/StudyTimer";
import BookmarkButton from "@/components/BookmarkButton";
import WeakTopicsWidget from "@/components/WeakTopicsWidget";
import { studyDataService } from "@/services/studyDataService";

interface DailyTask {
  id: string;
  exam_id: string;
  task_date: string;
  topic: string;
  subject: string | null;
  status: string;
  quiz_score: number | null;
  is_pending_redo: boolean;
  failed_at: string | null;
}

interface Exam {
  id: string;
  exam_name: string;
  exam_date: string;
  hours_per_day: number;
  days_per_week: number;
  medium: string;
  status: string;
  syllabus: any;
}

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState("schedule");
  const [showTimer, setShowTimer] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("sp_show_timer") !== "0";
  });
  const toggleTimer = () => {
    setShowTimer((v) => {
      const next = !v;
      try { localStorage.setItem("sp_show_timer", next ? "1" : "0"); } catch {}
      return next;
    });
  };
  const [profileName, setProfileName] = useState("");

  useEffect(() => {
    fetchExams();
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    try {
      const { data } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).single();
      setProfileName(data?.full_name || user.email?.split("@")[0] || "Student");
    } catch {
      setProfileName(user.email?.split("@")[0] || "Student");
    }
  };

  const fetchExams = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const examList = await studyDataService.getExams(user.id);
      if (!examList?.length) {
        navigate("/setup");
        return;
      }

      setExams(examList as unknown as Exam[]);
      const examId = selectedExamId && examList.some(e => e.id === selectedExamId) ? selectedExamId : examList[0].id;
      setSelectedExamId(examId);
      await fetchTasks(examId);
    } catch (err) {
      console.error("fetchExams error:", err);
    } finally {
      setLoading(false);
    }
  };

  const [allTasks, setAllTasks] = useState<DailyTask[]>([]);

  const fetchTasks = async (examId: string) => {
    if (!user) return;
    try {
      const all = await studyDataService.getTasks(user.id, examId);
      const casted = all as unknown as DailyTask[];
      setAllTasks(casted);
      setTasks(casted.filter(t => !isRestDay(t.topic)));
    } catch (e) {
      console.error("fetchTasks error:", e);
    }
  };

  const handleExamSwitch = async (examId: string) => {
    setSelectedExamId(examId);
    setLoading(true);
    try {
      await fetchTasks(examId);
    } finally {
      setLoading(false);
    }
  };

  const toggleSubject = (name: string) => {
    setExpandedSubjects((prev) => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  const downloadSyllabus = () => {
    const exam = exams.find((e) => e.id === selectedExamId);
    if (!exam?.syllabus) {
      toast({ title: "No syllabus available", variant: "destructive" });
      return;
    }
    const syllabus = exam.syllabus as { subjects?: { name: string; topics: { name: string; subtopics: string[] }[] }[] };

    let rowsHtml = "";
    syllabus.subjects?.forEach((subject) => {
      subject.topics.forEach((topic, ti) => {
        const subtopicsList = topic.subtopics?.length
          ? `<ul style="margin:2px 0 0 16px;padding:0;list-style:disc;">${topic.subtopics.map(st => `<li>${st}</li>`).join("")}</ul>`
          : "";
        rowsHtml += `<tr>
          <td style="font-weight:bold;vertical-align:top;">${ti === 0 ? subject.name : ""}</td>
          <td style="vertical-align:top;">${topic.name}${subtopicsList}</td>
        </tr>`;
      });
    });

    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<title>${exam.exam_name} - Syllabus</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&family=Inter:wght@400;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', 'Noto Sans Devanagari', sans-serif; padding: 24px; color: #1a1a1a; }
  h1 { text-align: center; font-size: 20px; margin-bottom: 4px; }
  .subtitle { text-align: center; font-size: 12px; color: #666; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #4f46e5; color: white; padding: 8px 6px; text-align: left; font-size: 11px; }
  td { padding: 8px 6px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tr:nth-child(even) td { background: #f9fafb; }
  ul li { font-size: 11px; color: #555; }
  @media print { body { padding: 12px; } }
</style>
</head><body>
<h1>${exam.exam_name} — Syllabus</h1>
<p class="subtitle">Complete syllabus with topics & subtopics</p>
<table><thead><tr><th>Subject</th><th>Topics & Subtopics</th></tr></thead>
<tbody>${rowsHtml}</tbody></table>
<script>window.onload=()=>{window.print();}</script>
</body></html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (!win) {
      const a = document.createElement("a");
      a.href = url;
      a.download = `${exam.exam_name.replace(/\s+/g, "_")}_Syllabus.html`;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast({ title: "Syllabus ready! Use Print → Save as PDF 📥" });
  };

  const downloadSchedule = () => {
    const exam = exams.find((e) => e.id === selectedExamId);
    if (!exam || allDates.length === 0) {
      toast({ title: "No schedule available", variant: "destructive" });
      return;
    }

    const tasksByDateLocal: Record<string, DailyTask[]> = {};
    allTasks.forEach((t) => {
      if (!tasksByDateLocal[t.task_date]) tasksByDateLocal[t.task_date] = [];
      tasksByDateLocal[t.task_date].push(t);
    });
    const dates = Object.keys(tasksByDateLocal).sort();

    // Build table rows HTML
    let rowsHtml = "";
    dates.forEach((date) => {
      const dayTasks = tasksByDateLocal[date];
      dayTasks.forEach((t, i) => {
        const status = t.status === "completed" ? "Done" : t.status === "failed" ? "Failed" : "Pending";
        const statusColor = status === "Done" ? "#16a34a" : status === "Failed" ? "#dc2626" : "#999";
        const score = t.quiz_score !== null ? `${t.quiz_score}%` : "-";
        rowsHtml += `<tr>
          <td style="font-weight:${i === 0 ? "bold" : "normal"}">${i === 0 ? format(parseISO(date), "EEE, MMM d") : ""}</td>
          <td>${t.topic}</td>
          <td>${t.subject || "-"}</td>
          <td style="color:${statusColor};font-weight:bold">${status}</td>
          <td>${score}</td>
        </tr>`;
      });
    });

    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<title>${exam.exam_name} - Schedule</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&family=Inter:wght@400;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', 'Noto Sans Devanagari', sans-serif; padding: 24px; color: #1a1a1a; }
  h1 { text-align: center; font-size: 20px; margin-bottom: 4px; }
  .subtitle { text-align: center; font-size: 12px; color: #666; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { background: #4f46e5; color: white; padding: 8px 6px; text-align: left; font-size: 10px; }
  td { padding: 6px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tr:nth-child(even) td { background: #f9fafb; }
  @media print { body { padding: 12px; } }
</style>
</head><body>
<h1>${exam.exam_name}</h1>
<p class="subtitle">Exam: ${format(parseISO(exam.exam_date), "MMMM d, yyyy")} &nbsp;|&nbsp; ${dates.length} days &nbsp;|&nbsp; ${exam.hours_per_day}h/day</p>
<table><thead><tr><th>Date</th><th>Topic</th><th>Subject</th><th>Status</th><th>Quiz</th></tr></thead>
<tbody>${rowsHtml}</tbody></table>
<script>window.onload=()=>{window.print();}</script>
</body></html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (!win) {
      // Fallback: download as HTML
      const a = document.createElement("a");
      a.href = url;
      a.download = `${exam.exam_name.replace(/\s+/g, "_")}_Schedule.html`;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast({ title: "Schedule ready! Use Print → Save as PDF 📥" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading study plan...</p>
        </div>
      </div>
    );
  }

  const exam = exams.find((e) => e.id === selectedExamId);
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const totalTasks = tasks.length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const daysRemaining = exam ? differenceInCalendarDays(parseISO(exam.exam_date), startOfDay(new Date())) : 0;

  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = format(d, "yyyy-MM-dd");
    const dayTasks = tasks.filter((t) => t.task_date === dateStr);
    if (dayTasks.length > 0 && dayTasks.every((t) => t.status === "completed")) {
      streak++;
    } else if (i > 0) break;
  }

  // Missed days warning: count recent past days with pending tasks
  const missedDays = (() => {
    const todayStr = format(today, "yyyy-MM-dd");
    let count = 0;
    for (let i = 1; i <= 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = format(d, "yyyy-MM-dd");
      const dayTasks = tasks.filter((t) => t.task_date === dateStr);
      if (dayTasks.length > 0 && dayTasks.some((t) => t.status === "pending")) {
        count++;
      }
    }
    // Also check today
    const todayTasks = tasks.filter((t) => t.task_date === todayStr);
    const todayHasPending = todayTasks.length > 0 && todayTasks.every((t) => t.status === "pending");
    return { count, todayHasPending };
  })();

  const syllabus = exam?.syllabus as { subjects?: { name: string; topics: { name: string; subtopics: string[] }[] }[] } | null;

  const tasksByDate: Record<string, DailyTask[]> = {};
  tasks.forEach((t) => {
    if (!tasksByDate[t.task_date]) tasksByDate[t.task_date] = [];
    tasksByDate[t.task_date].push(t);
  });
  const allDates = Object.keys(tasksByDate).sort();

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-5 pb-24">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-display font-black">
          Hello, {profileName}! 👋
        </h1>
        <p className="text-base text-muted-foreground">Let's keep the momentum going</p>
      </div>

      {/* Missed progress warning */}
      {missedDays.count > 0 && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border border-destructive/30 bg-destructive/5 shadow-sm">
            <CardContent className="p-3 flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-destructive/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <XCircle className="h-4 w-4 text-destructive" />
              </div>
              <div>
                <p className="text-xs font-display font-bold text-destructive">
                  {missedDays.count} day{missedDays.count > 1 ? "s" : ""} missed this week!
                </p>
                <p className="text-[11px] text-destructive/80 mt-0.5">
                  You have unfinished topics from the past {missedDays.count} day{missedDays.count > 1 ? "s" : ""}. Staying consistent is key to success — update your progress daily!
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {missedDays.count === 0 && missedDays.todayHasPending && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border border-accent/30 bg-accent/5 shadow-sm">
            <CardContent className="p-3 flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Clock className="h-4 w-4 text-accent" />
              </div>
              <div>
                <p className="text-xs font-display font-bold text-accent">Today's tasks are pending</p>
                <p className="text-[11px] text-accent/80 mt-0.5">
                  Don't forget to complete today's topics and mark them done!
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Exam selector / single exam display */}
      {exams.length > 1 ? (
        <Select value={selectedExamId} onValueChange={handleExamSwitch}>
          <SelectTrigger className="h-10 text-sm font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {exams.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.exam_name} — {format(parseISO(e.exam_date), "MMM d, yyyy")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : exam ? (
        <div className="flex items-center justify-between gap-2 h-10 px-3 rounded-md border border-input bg-background text-sm font-medium">
          <span className="truncate">{exam.exam_name}</span>
          <span className="text-muted-foreground text-xs whitespace-nowrap">
            {format(parseISO(exam.exam_date), "MMM d, yyyy")}
          </span>
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2.5">
        {[
          { icon: Target, label: daysRemaining < 0 ? "Exam Passed" : "Days", value: daysRemaining < 0 ? "✅" : `${daysRemaining}`, color: daysRemaining < 0 ? "text-success" : "text-primary" },
          { icon: Trophy, label: "Streak", value: `${streak}🔥`, color: "text-accent" },
          { icon: CheckCircle2, label: "Done", value: `${progressPercent}%`, color: "text-success" },
          { icon: Clock, label: "Goal", value: `${exam?.hours_per_day}h`, color: "text-secondary" },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * (i + 1) }}>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-3.5 text-center">
                <stat.icon className={`h-5 w-5 mx-auto mb-1 ${stat.color}`} />
                <p className="text-xl font-display font-black text-foreground leading-tight">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Progress */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-semibold">Progress</span>
            <span className="font-bold text-primary">{completedTasks}/{totalTasks}</span>
          </div>
          <Progress value={progressPercent} className="h-3" />
        </CardContent>
      </Card>

      {/* Motivational Quote */}
      <MotivationalQuote />

      {/* Heatmap */}
      <CalendarHeatmap tasks={allTasks} examDate={exam?.exam_date} syllabus={syllabus} />

      {/* Weekly Stats */}
      <WeeklyStats examId={selectedExamId} />

      {/* Weak Topics */}
      <WeakTopicsWidget examId={selectedExamId} />

      {/* Study Timer (toggleable) */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-display font-bold flex items-center gap-1.5 text-muted-foreground">
          <Timer className="h-3.5 w-3.5 text-primary" /> Focus Timer
        </p>
        <Button variant="ghost" size="sm" onClick={toggleTimer} className="h-7 px-2 text-xs gap-1">
          {showTimer ? (<><EyeOff className="h-3.5 w-3.5" /> Hide</>) : (<><Timer className="h-3.5 w-3.5" /> Show</>)}
        </Button>
      </div>
      {showTimer && (
        <StudyTimer
          examId={selectedExamId}
          examName={selectedExam?.exam_name}
          availableTasks={tasks}
          onStartQuiz={() => navigate("/progress")}
        />
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="schedule" className="text-xs">📋 Schedule</TabsTrigger>
          <TabsTrigger value="syllabus" className="text-xs">📚 Syllabus</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="mt-3 space-y-2">
          {allDates.length > 0 && (
            <Button onClick={downloadSchedule} variant="outline" size="sm" className="w-full gap-2">
              <Download className="h-4 w-4" /> Download Schedule PDF
            </Button>
          )}
          {allDates.map((date) => {
            const dateTasks = tasksByDate[date];
            const isPast = date < format(new Date(), "yyyy-MM-dd");
            const isToday = date === format(new Date(), "yyyy-MM-dd");
            return (
              <Card key={date} className={`border-0 shadow-sm ${isToday ? "ring-2 ring-primary" : ""}`}>
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className={`text-xs font-display font-bold ${isToday ? "text-primary" : isPast ? "text-muted-foreground" : "text-foreground"}`}>
                      {isToday ? "📌 " : ""}{format(parseISO(date), "EEE, MMM d")}
                    </p>
                    <span className="text-[10px] text-muted-foreground">
                      {dateTasks.filter((t) => t.status === "completed").length}/{dateTasks.length}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dateTasks.map((t) => (
                      <div key={t.id} className="flex items-center justify-between text-xs py-1 px-2 rounded-md bg-muted/50">
                        <div className="flex items-center gap-1.5">
                          {t.status === "completed" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-success flex-shrink-0" />
                          ) : t.status === "failed" ? (
                            <XCircle className="h-3.5 w-3.5 text-destructive flex-shrink-0" />
                          ) : (
                            <div className="h-3.5 w-3.5 rounded-full border-2 border-muted-foreground/30 flex-shrink-0" />
                          )}
                          <span className={t.status === "completed" ? "line-through text-muted-foreground" : ""}>{t.topic}</span>
                        </div>
                        {t.subject && <span className="text-[10px] text-muted-foreground ml-1">{t.subject}</span>}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {allDates.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No study plan generated yet.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="syllabus" className="mt-3 space-y-2">
          {/* Download button */}
          {syllabus?.subjects?.length ? (
            <>
              <Button onClick={downloadSyllabus} variant="outline" size="sm" className="w-full gap-2">
                <Download className="h-4 w-4" /> Download Syllabus
              </Button>
              {syllabus.subjects.map((subject, si) => (
                <Card key={si} className="border-0 shadow-sm overflow-hidden">
                  <button
                    onClick={() => toggleSubject(subject.name)}
                    className="w-full text-left p-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <BookMarked className="h-4 w-4 text-primary" />
                      <span className="font-display font-bold text-sm">{subject.name}</span>
                      <span className="text-[10px] text-muted-foreground">({subject.topics.length})</span>
                    </div>
                    {expandedSubjects.has(subject.name) ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                  <AnimatePresence>
                    {expandedSubjects.has(subject.name) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3 pb-3 space-y-1.5">
                          {subject.topics.map((topic, ti) => (
                            <div key={ti} className="pl-3 border-l-2 border-primary/20">
                              <div className="flex items-center justify-between">
                                <p className="font-medium text-xs">{topic.name}</p>
                                <BookmarkButton examId={selectedExamId} subject={subject.name} topic={topic.name} />
                              </div>
                              {topic.subtopics?.length > 0 && (
                                <ul className="mt-0.5 space-y-0.5">
                                  {topic.subtopics.map((st, sti) => (
                                    <li key={sti} className="text-[10px] text-muted-foreground pl-2.5 relative before:content-['•'] before:absolute before:left-0 before:text-primary">
                                      {st}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              ))}
            </>
          ) : (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                Syllabus not available yet.
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Dashboard;
