import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { format, differenceInHours } from "date-fns";
import { CheckCircle2, XCircle, RefreshCw, BookCheck, Loader2, Trophy } from "lucide-react";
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

const TodayProgress = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [quizTask, setQuizTask] = useState<DailyTask | null>(null);

  const today = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    fetchTodayTasks();
  }, [user]);

  const fetchTodayTasks = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("daily_tasks")
      .select("*")
      .eq("user_id", user.id)
      .eq("task_date", today)
      .order("created_at", { ascending: true });
    setTasks((data || []) as DailyTask[]);
    setLoading(false);
  };

  const handleMarkCompleted = async (task: DailyTask) => {
    await supabase.from("daily_tasks").update({
      status: "completed",
      completed_at: new Date().toISOString(),
    }).eq("id", task.id);
    toast({ title: "Topic completed! ✅", description: `"${task.topic}" marked as done.` });
    fetchTodayTasks();
  };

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
      toast({ title: `Great job! 🎉`, description: `You scored ${score}%!` });
    } else {
      await supabase.from("daily_tasks").update({
        status: "failed", quiz_score: score,
        failed_at: new Date().toISOString(),
      }).eq("id", taskId);
      toast({ title: `Score: ${score}% ⚠️`, description: "Retry after 3 hours.", variant: "destructive" });
    }
    setQuizTask(null);
    fetchTodayTasks();
  };

  if (quizTask) {
    return <DailyQuiz task={quizTask} onComplete={handleQuizComplete} onBack={() => setQuizTask(null)} />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const completed = tasks.filter((t) => t.status === "completed").length;
  const percent = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-display font-black gradient-text">Today's Progress</h1>

      {/* Progress summary */}
      <Card className="border-0 shadow-md">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Today's Tasks</span>
            <span className="text-sm font-bold text-primary">{completed}/{tasks.length}</span>
          </div>
          <Progress value={percent} className="h-3 mb-2" />
          {percent === 100 && tasks.length > 0 && (
            <div className="flex items-center gap-2 text-success text-sm font-medium mt-2">
              <Trophy className="h-4 w-4" /> All tasks completed for today! 🎉
            </div>
          )}
        </CardContent>
      </Card>

      {/* Task list */}
      {tasks.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="p-8 text-center">
            <p className="text-4xl mb-2">🎉</p>
            <p className="text-muted-foreground">No tasks scheduled for today!</p>
            <p className="text-sm text-muted-foreground mt-1">Enjoy your rest day or review past topics.</p>
          </CardContent>
        </Card>
      ) : (
        tasks.map((task, i) => (
          <motion.div key={task.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
            <Card className={`border-0 shadow-md ${task.is_pending_redo ? "ring-2 ring-accent" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      {task.is_pending_redo && (
                        <span className="text-[10px] bg-accent/20 text-accent-foreground px-2 py-0.5 rounded-full font-bold">🔄 Redo</span>
                      )}
                      {task.subject && (
                        <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">{task.subject}</span>
                      )}
                    </div>
                    <p className="font-medium text-sm leading-snug">{task.topic}</p>
                    {task.quiz_score !== null && (
                      <p className="text-xs text-muted-foreground mt-0.5">Quiz: {task.quiz_score}%</p>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    {task.status === "completed" ? (
                      <div className="flex items-center gap-1 text-success">
                        <CheckCircle2 className="h-5 w-5" />
                        <span className="text-xs font-bold">{task.quiz_score !== null ? `${task.quiz_score}%` : "Done"}</span>
                      </div>
                    ) : task.status === "failed" ? (
                      canRetry(task) ? (
                        <Button size="sm" variant="outline" className="h-9 text-xs border-accent" onClick={() => setQuizTask(task)}>
                          <RefreshCw className="h-3.5 w-3.5 mr-1" /> Retry
                        </Button>
                      ) : (
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-destructive">
                            <XCircle className="h-4 w-4" />
                            <span className="text-xs">{task.quiz_score}%</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">{getRetryTimeLeft(task)}</span>
                        </div>
                      )
                    ) : (
                      <Button
                        size="sm"
                        className="h-9 text-xs gradient-primary"
                        onClick={() => handleMarkCompleted(task)}
                      >
                        <BookCheck className="h-3.5 w-3.5 mr-1" /> Mark Done
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))
      )}
    </div>
  );
};

export default TodayProgress;
