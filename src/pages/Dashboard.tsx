import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { format, differenceInDays, differenceInHours, parseISO } from "date-fns";
import {
  BookOpen, Calendar, CheckCircle2, Clock, LogOut, Plus, Target, Trophy,
  XCircle, Loader2, RefreshCw, Trash2, ChevronDown, ChevronRight, BookMarked,
  User
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import CalendarHeatmap from "@/components/CalendarHeatmap";
import DailyQuiz from "@/components/DailyQuiz";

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
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [todayTasks, setTodayTasks] = useState<DailyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [quizTask, setQuizTask] = useState<DailyTask | null>(null);
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState("today");
  const [, setTick] = useState(0);
  const [profileName, setProfileName] = useState("");

  useEffect(() => {
    fetchExams();
    fetchProfile();
  }, [user]);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchProfile = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).single();
    setProfileName(data?.full_name || user.email?.split("@")[0] || "Student");
  };

  const fetchExams = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("exams")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!data?.length) {
      navigate("/setup");
      return;
    }

    setExams(data as Exam[]);
    const examId = selectedExamId || data[0].id;
    setSelectedExamId(examId);
    await fetchTasks(examId);
    setLoading(false);
  };

  const fetchTasks = async (examId: string) => {
    const { data: allTasks } = await supabase
      .from("daily_tasks")
      .select("*")
      .eq("exam_id", examId)
      .order("task_date", { ascending: true });

    setTasks((allTasks || []) as DailyTask[]);
    const today = format(new Date(), "yyyy-MM-dd");
    setTodayTasks(((allTasks || []) as DailyTask[]).filter((t) => t.task_date === today));
  };

  const handleExamSwitch = async (examId: string) => {
    setSelectedExamId(examId);
    setLoading(true);
    await fetchTasks(examId);
    setLoading(false);
  };

  const handleDeleteExam = async (examId: string) => {
    await supabase.from("daily_tasks").delete().eq("exam_id", examId);
    await supabase.from("exams").delete().eq("id", examId);
    toast({ title: "Exam removed 🗑️", description: "Exam and its study plan have been deleted." });

    const remaining = exams.filter(e => e.id !== examId);
    if (remaining.length === 0) {
      navigate("/setup");
    } else {
      setExams(remaining);
      setSelectedExamId(remaining[0].id);
      await fetchTasks(remaining[0].id);
    }
  };

  const handleMarkCompleted = (task: DailyTask) => setQuizTask(task);

  const canRetry = (task: DailyTask): boolean => {
    if (task.status !== "failed" || !task.failed_at) return false;
    return differenceInHours(new Date(), new Date(task.failed_at)) >= 3;
  };

  const getRetryTimeLeft = (task: DailyTask): string => {
    if (!task.failed_at) return "";
    const minutesLeft = Math.max(0, Math.ceil((3 * 60) - ((Date.now() - new Date(task.failed_at).getTime()) / 60000)));
    if (minutesLeft <= 0) return "";
    const h = Math.floor(minutesLeft / 60);
    const m = minutesLeft % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const handleQuizComplete = async (taskId: string, score: number, passed: boolean) => {
    if (passed) {
      await supabase.from("daily_tasks").update({
        status: "completed", quiz_score: score,
        completed_at: new Date().toISOString(), failed_at: null,
      }).eq("id", taskId);
      toast({ title: `Great job! 🎉`, description: `You scored ${score}%! Topic marked as completed.` });
    } else {
      await supabase.from("daily_tasks").update({
        status: "failed", quiz_score: score,
        failed_at: new Date().toISOString(),
      }).eq("id", taskId);
      toast({
        title: `Score: ${score}% ⚠️`,
        description: "Re-study this topic. You can retry the quiz after 3 hours.",
        variant: "destructive",
      });
    }
    setQuizTask(null);
    await fetchTasks(selectedExamId);
  };

  const toggleSubject = (name: string) => {
    setExpandedSubjects(prev => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-3" />
          <p className="text-muted-foreground">Loading your study plan...</p>
        </div>
      </div>
    );
  }

  if (quizTask) {
    return <DailyQuiz task={quizTask} onComplete={handleQuizComplete} onBack={() => setQuizTask(null)} />;
  }

  const exam = exams.find((e) => e.id === selectedExamId);
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const totalTasks = tasks.length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const daysRemaining = exam ? differenceInDays(parseISO(exam.exam_date), new Date()) : 0;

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

  const syllabus = exam?.syllabus as { subjects?: { name: string; topics: { name: string; subtopics: string[] }[] }[] } | null;

  // Group all tasks by date for full schedule view
  const tasksByDate: Record<string, DailyTask[]> = {};
  tasks.forEach(t => {
    if (!tasksByDate[t.task_date]) tasksByDate[t.task_date] = [];
    tasksByDate[t.task_date].push(t);
  });
  const allDates = Object.keys(tasksByDate).sort();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-primary p-4 md:p-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-display font-black text-primary-foreground">
              StudyPilot 🎓
            </h1>
            <p className="text-primary-foreground/70 text-sm flex items-center gap-1">
              <User className="h-3 w-3" /> {profileName}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {exams.length < 3 && (
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/10" onClick={() => navigate("/setup")}>
                <Plus className="h-5 w-5" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/10" onClick={signOut}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        {/* Exam selector with management */}
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <Select value={selectedExamId} onValueChange={handleExamSwitch}>
                  <SelectTrigger className="h-10 text-base font-medium">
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
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="icon" className="text-destructive border-destructive/30 hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete {exam?.exam_name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete this exam, its study plan, and all quiz results. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => handleDeleteExam(selectedExamId)}>
                      Delete Exam
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
            <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
              <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                {exam?.medium === "hindi" ? "हिंदी" : "English"}
              </span>
              <span>{exam?.hours_per_day}h/day</span>
              <span>•</span>
              <span>{exam?.days_per_week} days/week</span>
              <span>•</span>
              <span>{exams.length}/3 exams</span>
            </div>
          </CardContent>
        </Card>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Target, label: "Days Left", value: `${daysRemaining}`, color: "text-primary" },
            { icon: Trophy, label: "Day Streak", value: `${streak}🔥`, color: "text-accent" },
            { icon: CheckCircle2, label: "Complete", value: `${progressPercent}%`, color: "text-success" },
            { icon: Clock, label: "Daily Goal", value: `${exam?.hours_per_day}h`, color: "text-secondary" },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * (i + 1) }}>
              <Card className="border-0 shadow-md">
                <CardContent className="p-4 text-center">
                  <stat.icon className={`h-6 w-6 mx-auto mb-1 ${stat.color}`} />
                  <p className="text-2xl font-display font-black text-foreground">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Progress bar */}
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium">Overall Progress</span>
              <span className="font-bold text-primary">{completedTasks}/{totalTasks} topics</span>
            </div>
            <Progress value={progressPercent} className="h-3" />
          </CardContent>
        </Card>

        {/* Calendar Heatmap */}
        <CalendarHeatmap tasks={tasks} />

        {/* Tabs: Today / Full Schedule / Syllabus */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="today">📅 Today</TabsTrigger>
            <TabsTrigger value="schedule">📋 Full Schedule</TabsTrigger>
            <TabsTrigger value="syllabus">📚 Syllabus</TabsTrigger>
          </TabsList>

          {/* Today's Tasks */}
          <TabsContent value="today" className="mt-4 space-y-3">
            {todayTasks.length === 0 ? (
              <Card className="border-0 shadow-md">
                <CardContent className="p-8 text-center">
                  <p className="text-4xl mb-2">🎉</p>
                  <p className="text-muted-foreground">No tasks scheduled for today!</p>
                  <p className="text-sm text-muted-foreground mt-1">Enjoy your day off or review past topics.</p>
                </CardContent>
              </Card>
            ) : (
              todayTasks.map((task, i) => (
                <motion.div key={task.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
                  <Card className={`border-0 shadow-md ${task.is_pending_redo ? "ring-2 ring-accent" : ""}`}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {task.is_pending_redo && (
                            <span className="text-xs bg-accent/20 text-accent-foreground px-2 py-0.5 rounded-full font-medium">🔄 Redo</span>
                          )}
                          {task.subject && (
                            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{task.subject}</span>
                          )}
                        </div>
                        <p className="font-medium mt-1">{task.topic}</p>
                        {task.quiz_score !== null && (
                          <p className="text-sm text-muted-foreground">Quiz score: {task.quiz_score}%</p>
                        )}
                      </div>
                      <div>
                        {task.status === "completed" ? (
                          <div className="flex items-center gap-1 text-success">
                            <CheckCircle2 className="h-5 w-5" />
                            <span className="text-sm font-medium">{task.quiz_score}%</span>
                          </div>
                        ) : task.status === "failed" ? (
                          canRetry(task) ? (
                            <Button size="sm" variant="outline" className="border-accent text-accent-foreground" onClick={() => setQuizTask(task)}>
                              <RefreshCw className="h-4 w-4 mr-1" /> Restudied? Retry
                            </Button>
                          ) : (
                            <div className="text-center">
                              <div className="flex items-center gap-1 text-destructive mb-1">
                                <XCircle className="h-5 w-5" />
                                <span className="text-sm">{task.quiz_score}%</span>
                              </div>
                              <span className="text-xs text-muted-foreground">Retry in {getRetryTimeLeft(task)}</span>
                            </div>
                          )
                        ) : (
                          <Button size="sm" className="gradient-primary" onClick={() => handleMarkCompleted(task)}>
                            <BookOpen className="h-4 w-4 mr-1" /> Take Quiz
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </TabsContent>

          {/* Full Schedule */}
          <TabsContent value="schedule" className="mt-4 space-y-3">
            {allDates.map((date) => {
              const dateTasks = tasksByDate[date];
              const isPast = date < format(new Date(), "yyyy-MM-dd");
              const isToday = date === format(new Date(), "yyyy-MM-dd");
              return (
                <Card key={date} className={`border-0 shadow-sm ${isToday ? "ring-2 ring-primary" : ""}`}>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className={`text-sm font-display font-bold ${isToday ? "text-primary" : isPast ? "text-muted-foreground" : "text-foreground"}`}>
                        {isToday ? "📌 Today" : ""} {format(parseISO(date), "EEE, MMM d, yyyy")}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {dateTasks.filter(t => t.status === "completed").length}/{dateTasks.length} done
                      </span>
                    </div>
                    <div className="space-y-1">
                      {dateTasks.map((t) => (
                        <div key={t.id} className="flex items-center justify-between text-sm py-1 px-2 rounded-lg bg-muted/50">
                          <div className="flex items-center gap-2">
                            {t.status === "completed" ? (
                              <CheckCircle2 className="h-4 w-4 text-success flex-shrink-0" />
                            ) : t.status === "failed" ? (
                              <XCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                            ) : (
                              <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30 flex-shrink-0" />
                            )}
                            <span className={t.status === "completed" ? "line-through text-muted-foreground" : ""}>{t.topic}</span>
                          </div>
                          {t.subject && <span className="text-xs text-muted-foreground">{t.subject}</span>}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {allDates.length === 0 && (
              <Card className="border-0 shadow-md">
                <CardContent className="p-8 text-center text-muted-foreground">
                  No study plan generated yet.
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Full Syllabus */}
          <TabsContent value="syllabus" className="mt-4 space-y-3">
            {syllabus?.subjects?.length ? (
              syllabus.subjects.map((subject, si) => (
                <Card key={si} className="border-0 shadow-sm overflow-hidden">
                  <button
                    onClick={() => toggleSubject(subject.name)}
                    className="w-full text-left p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <BookMarked className="h-5 w-5 text-primary" />
                      <span className="font-display font-bold">{subject.name}</span>
                      <span className="text-xs text-muted-foreground">({subject.topics.length} topics)</span>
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
                        <div className="px-4 pb-4 space-y-2">
                          {subject.topics.map((topic, ti) => (
                            <div key={ti} className="pl-4 border-l-2 border-primary/20">
                              <p className="font-medium text-sm">{topic.name}</p>
                              {topic.subtopics?.length > 0 && (
                                <ul className="mt-1 space-y-0.5">
                                  {topic.subtopics.map((st, sti) => (
                                    <li key={sti} className="text-xs text-muted-foreground pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-primary">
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
              ))
            ) : (
              <Card className="border-0 shadow-md">
                <CardContent className="p-8 text-center text-muted-foreground">
                  Syllabus not available. It will be generated when you set up an exam.
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;
