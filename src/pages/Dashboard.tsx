import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { format, differenceInDays, differenceInHours, parseISO } from "date-fns";
import { BookOpen, Calendar, CheckCircle2, Clock, LogOut, Plus, Target, Trophy, XCircle, Loader2, RefreshCw } from "lucide-react";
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
  const [, setTick] = useState(0); // for re-rendering countdown

  useEffect(() => {
    fetchExams();
  }, [user]);

  // Tick every minute to update retry countdowns
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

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

  const handleMarkCompleted = (task: DailyTask) => {
    setQuizTask(task);
  };

  const canRetry = (task: DailyTask): boolean => {
    if (task.status !== "failed" || !task.failed_at) return false;
    return differenceInHours(new Date(), new Date(task.failed_at)) >= 3;
  };

  const getRetryTimeLeft = (task: DailyTask): string => {
    if (!task.failed_at) return "";
    const hoursLeft = 3 - differenceInHours(new Date(), new Date(task.failed_at));
    if (hoursLeft <= 0) return "";
    const minutesLeft = Math.max(0, Math.ceil((3 * 60) - ((Date.now() - new Date(task.failed_at).getTime()) / 60000)));
    const h = Math.floor(minutesLeft / 60);
    const m = minutesLeft % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const handleRetry = (task: DailyTask) => {
    setQuizTask(task);
  };

  const handleQuizComplete = async (taskId: string, score: number, passed: boolean) => {
    if (passed) {
      await supabase.from("daily_tasks").update({
        status: "completed",
        quiz_score: score,
        completed_at: new Date().toISOString(),
        failed_at: null,
      }).eq("id", taskId);

      toast({ title: `Great job! 🎉`, description: `You scored ${score}%! Topic marked as completed.` });
    } else {
      await supabase.from("daily_tasks").update({
        status: "failed",
        quiz_score: score,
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (quizTask) {
    return (
      <DailyQuiz
        task={quizTask}
        onComplete={handleQuizComplete}
        onBack={() => setQuizTask(null)}
      />
    );
  }

  const exam = exams.find((e) => e.id === selectedExamId);
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const totalTasks = tasks.length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const daysRemaining = exam ? differenceInDays(parseISO(exam.exam_date), new Date()) : 0;

  // Streak calculation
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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-primary p-4 md:p-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-display font-black text-primary-foreground">
              StudyPilot 🎓
            </h1>
            {exams.length > 1 ? (
              <Select value={selectedExamId} onValueChange={handleExamSwitch}>
                <SelectTrigger className="bg-white/10 border-white/20 text-primary-foreground h-8 text-sm mt-1 w-auto min-w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {exams.map((e) => (
                    <SelectItem key={e.id} value={e.id}>{e.exam_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-primary-foreground/70 text-sm">{exam?.exam_name}</p>
            )}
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
        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-0 shadow-md">
              <CardContent className="p-4 text-center">
                <Target className="h-6 w-6 mx-auto text-primary mb-1" />
                <p className="text-2xl font-display font-black text-foreground">{daysRemaining}</p>
                <p className="text-xs text-muted-foreground">Days Left</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-0 shadow-md">
              <CardContent className="p-4 text-center">
                <Trophy className="h-6 w-6 mx-auto text-accent mb-1" />
                <p className="text-2xl font-display font-black text-foreground">{streak}🔥</p>
                <p className="text-xs text-muted-foreground">Day Streak</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-0 shadow-md">
              <CardContent className="p-4 text-center">
                <CheckCircle2 className="h-6 w-6 mx-auto text-success mb-1" />
                <p className="text-2xl font-display font-black text-foreground">{progressPercent}%</p>
                <p className="text-xs text-muted-foreground">Complete</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card className="border-0 shadow-md">
              <CardContent className="p-4 text-center">
                <Clock className="h-6 w-6 mx-auto text-secondary mb-1" />
                <p className="text-2xl font-display font-black text-foreground">{exam?.hours_per_day}h</p>
                <p className="text-xs text-muted-foreground">Daily Goal</p>
              </CardContent>
            </Card>
          </motion.div>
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

        {/* Today's tasks */}
        <div>
          <h2 className="text-xl font-display font-bold mb-3 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Today's Study Plan
          </h2>

          {todayTasks.length === 0 ? (
            <Card className="border-0 shadow-md">
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">No tasks scheduled for today! 🎉</p>
                <p className="text-sm text-muted-foreground mt-1">Enjoy your day off or review past topics.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {todayTasks.map((task, i) => (
                <motion.div key={task.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
                  <Card className={`border-0 shadow-md ${task.is_pending_redo ? "ring-2 ring-accent" : ""}`}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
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
                            <Button size="sm" variant="outline" className="border-accent text-accent-foreground" onClick={() => handleRetry(task)}>
                              <RefreshCw className="h-4 w-4 mr-1" /> Restudied? Retry
                            </Button>
                          ) : (
                            <div className="text-center">
                              <div className="flex items-center gap-1 text-destructive mb-1">
                                <XCircle className="h-5 w-5" />
                                <span className="text-sm">{task.quiz_score}%</span>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                Retry in {getRetryTimeLeft(task)}
                              </span>
                            </div>
                          )
                        ) : (
                          <Button size="sm" className="gradient-primary" onClick={() => handleMarkCompleted(task)}>
                            <BookOpen className="h-4 w-4 mr-1" /> Done
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming tasks preview */}
        <div>
          <h2 className="text-xl font-display font-bold mb-3">📋 Upcoming Topics</h2>
          <div className="space-y-2">
            {tasks
              .filter((t) => t.task_date > format(new Date(), "yyyy-MM-dd") && t.status === "pending")
              .slice(0, 5)
              .map((task) => (
                <Card key={task.id} className="border-0 shadow-sm bg-muted/50">
                  <CardContent className="p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{task.topic}</p>
                      <p className="text-xs text-muted-foreground">{format(parseISO(task.task_date), "EEE, MMM d")}</p>
                    </div>
                    {task.subject && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{task.subject}</span>}
                  </CardContent>
                </Card>
              ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
