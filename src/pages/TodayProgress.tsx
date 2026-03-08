import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { format, differenceInHours } from "date-fns";
import { CheckCircle2, XCircle, RefreshCw, BookCheck, Loader2, Trophy, ChevronDown, ChevronRight, Info } from "lucide-react";
import DailyQuiz from "@/components/DailyQuiz";
import BookmarkButton from "@/components/BookmarkButton";

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off|休息)/i;
const REST_DAY_CONTAINS = /(विश्राम|आराम\s*दिन|छुट्टी|no\s*study)/i;
const REVISION_CONTAINS = /(रिवीजन|पुनरीक्षण|revision|mock\s*test|मॉक\s*टेस्ट|समग्र\s*अभ्यास)/i;
const REVISION_PATTERNS = /^(final\s*revision|revision|revise|review\s*all)/i;
const PREEXAM_PATTERNS = /^(pre[- ]?exam|exam\s*prep|last[- ]?minute|exam\s*day)/i;
const PREEXAM_CONTAINS = /(परीक्षा\s*पूर्व|परीक्षा\s*के\s*लिए\s*आवश्यक|परीक्षा\s*केंद्र|एडमिट\s*कार्ड|pre[- ]?exam|exam\s*prep)/i;

const isSpecialDay = (topic: string) => {
  const t = topic.trim();
  return REST_DAY_PATTERNS.test(t) || REST_DAY_CONTAINS.test(t) ||
    REVISION_PATTERNS.test(t) || REVISION_CONTAINS.test(t) ||
    PREEXAM_PATTERNS.test(t) || PREEXAM_CONTAINS.test(t);
};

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

interface SubtopicInfo {
  subtopics: string[];
}

const TodayProgress = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [quizTask, setQuizTask] = useState<DailyTask | null>(null);
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [subtopicMap, setSubtopicMap] = useState<Record<string, SubtopicInfo>>({});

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
    const taskList = (data || []) as DailyTask[];
    setTasks(taskList);

    // Fetch subtopics from exam syllabus
    if (taskList.length > 0) {
      const examIds = [...new Set(taskList.map((t) => t.exam_id))];
      const { data: exams } = await supabase
        .from("exams")
        .select("id, syllabus")
        .in("id", examIds);

      const map: Record<string, SubtopicInfo> = {};
      taskList.forEach((task) => {
        const exam = exams?.find((e) => e.id === task.exam_id);
        if (exam?.syllabus) {
          const syllabus = exam.syllabus as { subjects?: { name: string; topics: { name: string; subtopics?: string[] }[] }[] };
          syllabus.subjects?.forEach((subject) => {
            subject.topics.forEach((topic) => {
              if (topic.name === task.topic && topic.subtopics?.length) {
                map[task.id] = { subtopics: topic.subtopics };
              }
            });
          });
        }
      });
      setSubtopicMap(map);
    }

    setLoading(false);
  };

  const toggleExpanded = (taskId: string) => {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      next.has(taskId) ? next.delete(taskId) : next.add(taskId);
      return next;
    });
  };

  const handleMarkCompleted = (task: DailyTask) => {
    // Instead of directly completing, launch the quiz
    setQuizTask(task);
  };

  const canRetry = (task: DailyTask): boolean => {
    if (task.status !== "failed" || !task.failed_at) return false;
    return differenceInHours(new Date(), new Date(task.failed_at)) >= 2;
  };

  const getRetryTimeLeft = (task: DailyTask): string => {
    if (!task.failed_at) return "";
    const minutesLeft = Math.max(0, Math.ceil((2 * 60) - ((Date.now() - new Date(task.failed_at).getTime()) / 60000)));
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
      toast({ title: `Score: ${score}% ⚠️`, description: "Re-study this topic. Retry after 2 hours.", variant: "destructive" });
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
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <h1 className="text-2xl font-display font-black gradient-text">Today's Progress</h1>

      {/* Progress summary */}
      <Card className="border-0 shadow-lg">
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
        <Card className="border-0 shadow-lg">
          <CardContent className="p-8 text-center">
            <p className="text-4xl mb-2">🎉</p>
            <p className="text-muted-foreground">No tasks scheduled for today!</p>
            <p className="text-sm text-muted-foreground mt-1">Enjoy your rest day or review past topics.</p>
          </CardContent>
        </Card>
      ) : (
        tasks.map((task, i) => {
          const info = subtopicMap[task.id];
          const isExpanded = expandedTasks.has(task.id);
          const hasDetails = info && info.subtopics.length > 0;

          return (
            <motion.div key={task.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
              <Card className={`border-0 shadow-lg overflow-hidden ${task.is_pending_redo ? "ring-2 ring-accent" : ""}`}>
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
                      {!isSpecialDay(task.topic) && (
                        <BookmarkButton examId={task.exam_id} subject={task.subject || "General"} topic={task.topic} />
                      )}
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
                        <Button size="sm" className="h-9 text-xs gradient-primary" onClick={() => handleMarkCompleted(task)}>
                          <BookCheck className="h-3.5 w-3.5 mr-1" /> Mark Done
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Subtopics toggle */}
                  {hasDetails && (
                    <button
                      onClick={() => toggleExpanded(task.id)}
                      className="flex items-center gap-1.5 mt-2.5 text-xs text-primary hover:text-primary/80 transition-colors"
                    >
                      <Info className="h-3.5 w-3.5" />
                      <span className="font-medium">What to study</span>
                      {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    </button>
                  )}
                </CardContent>

                {/* Expanded subtopics detail */}
                <AnimatePresence>
                  {hasDetails && isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-0">
                        <div className="bg-muted rounded-lg p-3 space-y-1.5">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Topics to cover</p>
                          {info.subtopics.map((st, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-xs">
                              <span className="text-primary font-bold mt-0.5">•</span>
                              <span className="text-foreground/80">{st}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>
          );
        })
      )}
    </div>
  );
};

export default TodayProgress;
