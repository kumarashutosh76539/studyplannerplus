import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { format, differenceInDays } from "date-fns";
import { Loader2, AlertCircle, CheckCircle2, FileText, ArrowRight, Clock, Info, Calendar } from "lucide-react";
import MockTest from "@/components/MockTest";

interface ExamInfo {
  id: string;
  exam_name: string;
}

interface PendingTest {
  id: string;
  exam_id: string;
  task_date: string;
  topics: string[];
  subjects: string[];
  status: string;
  expires_at: string;
  exam_name?: string;
}

const MockTestPage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [todayTasks, setTodayTasks] = useState<any[]>([]);
  const [allCompleted, setAllCompleted] = useState(false);
  const [hasTasks, setHasTasks] = useState(false);
  const [mockTestTaken, setMockTestTaken] = useState(false);
  const [exams, setExams] = useState<ExamInfo[]>([]);
  const [selectedExam, setSelectedExam] = useState<ExamInfo | null>(null);
  const [startTest, setStartTest] = useState(false);
  const [pendingTests, setPendingTests] = useState<PendingTest[]>([]);
  const [activePendingTest, setActivePendingTest] = useState<PendingTest | null>(null);

  const today = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);

    // Fetch today's tasks
    const { data: tasks } = await supabase
      .from("daily_tasks")
      .select("*")
      .eq("user_id", user.id)
      .eq("task_date", today);

    const taskList = tasks || [];
    setTodayTasks(taskList);
    setHasTasks(taskList.length > 0);

    const completed = taskList.length > 0 && taskList.every((t: any) => t.status === "completed");
    setAllCompleted(completed);

    // Check if mock test already taken today
    const lastDate = localStorage.getItem("mock_test_date");
    setMockTestTaken(lastDate === today);

    // Fetch user's exams for today
    if (completed) {
      const examIds = [...new Set(taskList.map((t: any) => t.exam_id))];
      const { data: examData } = await supabase
        .from("exams")
        .select("id, exam_name")
        .in("id", examIds);
      setExams(examData || []);
      if (examData && examData.length === 1) {
        setSelectedExam(examData[0]);
      }
    }

    // Fetch pending mock tests (not expired, not completed)
    const { data: pending } = await supabase
      .from("pending_mock_tests" as any)
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .gte("expires_at", today)
      .neq("task_date", today)
      .order("task_date", { ascending: false });

    if (pending && pending.length > 0) {
      // Fetch exam names
      const examIds = [...new Set((pending as any[]).map((p: any) => p.exam_id))];
      const { data: examData } = await supabase
        .from("exams")
        .select("id, exam_name")
        .in("id", examIds);
      
      const enriched = (pending as any[]).map((p: any) => ({
        ...p,
        exam_name: examData?.find((e: any) => e.id === p.exam_id)?.exam_name || "Exam",
      }));
      setPendingTests(enriched);
    }

    setLoading(false);
  };

  const handleCompletePendingTest = async (testId: string) => {
    await supabase
      .from("pending_mock_tests" as any)
      .update({ status: "completed", completed_at: new Date().toISOString() } as any)
      .eq("id", testId);
    setActivePendingTest(null);
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Active mock test (today's)
  if (startTest && selectedExam) {
    const topics = todayTasks.filter((t: any) => t.exam_id === selectedExam.id).map((t: any) => t.topic);
    const subjects = todayTasks.filter((t: any) => t.exam_id === selectedExam.id).map((t: any) => t.subject || "General");
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24">
        <MockTest
          examId={selectedExam.id}
          examName={selectedExam.exam_name}
          topics={topics}
          subjects={subjects}
          onBack={() => setStartTest(false)}
          onComplete={() => {
            setStartTest(false);
            setMockTestTaken(true);
            // Mark today's pending test as completed
            supabase.from("pending_mock_tests" as any)
              .update({ status: "completed", completed_at: new Date().toISOString() } as any)
              .eq("user_id", user?.id)
              .eq("task_date", today);
            fetchData();
          }}
        />
      </div>
    );
  }

  // Active pending mock test (from previous days)
  if (activePendingTest) {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24">
        <MockTest
          examId={activePendingTest.exam_id}
          examName={activePendingTest.exam_name || "Exam"}
          topics={activePendingTest.topics}
          subjects={activePendingTest.subjects}
          onBack={() => setActivePendingTest(null)}
          onComplete={() => handleCompletePendingTest(activePendingTest.id)}
        />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <h1 className="text-2xl font-display font-black gradient-text">Mock Test</h1>
      <p className="text-sm text-muted-foreground">AI-generated mock test based on your study topics.</p>

      {/* Info banner */}
      <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-0 shadow-sm bg-gradient-to-r from-primary/5 to-secondary/5">
          <CardContent className="p-3">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <div className="text-[11px] text-muted-foreground leading-relaxed space-y-1">
                <p><strong className="text-foreground">🧠 Auto Mock Test:</strong> When you complete all daily topics, a mock test is automatically created.</p>
                <p><strong className="text-foreground">📅 7-Day Access:</strong> Missed a mock test? No worries — it stays available for 7 days!</p>
                <p><strong className="text-foreground">✨ AI Quote:</strong> A fresh motivational quote is generated daily at midnight.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Already taken today */}
      {mockTestTaken && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-lg ring-1 ring-primary/20">
            <CardContent className="p-5 text-center space-y-2">
              <CheckCircle2 className="h-10 w-10 text-primary mx-auto" />
              <h2 className="text-lg font-display font-bold">Today's Mock Test Completed!</h2>
              <p className="text-sm text-muted-foreground">You've already taken today's mock test. Come back tomorrow for a new one.</p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* No tasks today */}
      {!mockTestTaken && !hasTasks && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-lg">
            <CardContent className="p-5 text-center space-y-2">
              <FileText className="h-10 w-10 text-muted-foreground mx-auto" />
              <h2 className="text-lg font-display font-bold">No Tasks Today</h2>
              <p className="text-sm text-muted-foreground">There are no study tasks scheduled for today. Set up an exam to get started.</p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Tasks exist but not all completed */}
      {!mockTestTaken && hasTasks && !allCompleted && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-lg ring-1 ring-destructive/20">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-destructive/10 flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                </div>
                <div>
                  <h2 className="text-base font-display font-bold">Complete Today's Topics First</h2>
                  <p className="text-sm text-muted-foreground">
                    Finish all {todayTasks.length} topic{todayTasks.length > 1 ? "s" : ""} and pass the quizzes to unlock the mock test.
                  </p>
                </div>
              </div>

              <div className="space-y-2 mt-2">
                {todayTasks.map((task: any) => (
                  <div key={task.id} className="flex items-center gap-2 text-sm">
                    {task.status === "completed" ? (
                      <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                    ) : (
                      <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30 flex-shrink-0" />
                    )}
                    <span className={task.status === "completed" ? "text-muted-foreground line-through" : "text-foreground"}>
                      {task.topic}
                    </span>
                  </div>
                ))}
              </div>

              <Button onClick={() => window.location.href = "/today"} variant="outline" className="w-full mt-2 text-sm gap-2">
                Go to Today's Progress <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* All completed - ready for mock test */}
      {!mockTestTaken && hasTasks && allCompleted && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="border-0 shadow-lg ring-1 ring-primary/20">
            <CardContent className="p-5 space-y-4">
              <div className="text-center space-y-2">
                <div className="text-4xl">🧠</div>
                <h2 className="text-lg font-display font-bold">Ready for Mock Test!</h2>
                <p className="text-sm text-muted-foreground">
                  All topics completed. Take a 30-question timed mock test based on today's topics.
                </p>
              </div>

              {exams.length > 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Select exam:</p>
                  {exams.map((exam) => (
                    <button
                      key={exam.id}
                      onClick={() => setSelectedExam(exam)}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all text-sm ${
                        selectedExam?.id === exam.id
                          ? "border-primary bg-primary/5 font-medium"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      {exam.exam_name}
                    </button>
                  ))}
                </div>
              )}

              <Button
                onClick={() => setStartTest(true)}
                disabled={!selectedExam}
                className="w-full h-12 gradient-primary text-base font-bold gap-2"
              >
                <FileText className="h-5 w-5" />
                Start Mock Test
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Pending mock tests from previous days */}
      {pendingTests.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-display font-bold flex items-center gap-2">
            <Clock className="h-4 w-4 text-accent" />
            Pending Mock Tests
          </h2>
          <p className="text-[11px] text-muted-foreground -mt-1">These mock tests are from previous days. They expire after 7 days.</p>
          {pendingTests.map((test, i) => {
            const daysLeft = differenceInDays(new Date(test.expires_at), new Date());
            return (
              <motion.div key={test.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className="border-0 shadow-sm ring-1 ring-accent/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-display font-bold text-sm">{test.exam_name}</h3>
                          <Badge variant="outline" className="text-[9px]">
                            <Calendar className="h-2.5 w-2.5 mr-0.5" />
                            {format(new Date(test.task_date), "dd MMM")}
                          </Badge>
                          <Badge className={`text-[9px] ${daysLeft <= 2 ? "bg-destructive/10 text-destructive" : "bg-accent/10 text-accent-foreground"}`}>
                            {daysLeft}d left
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {test.topics.slice(0, 3).join(", ")}{test.topics.length > 3 ? ` +${test.topics.length - 3} more` : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        className="h-9 text-xs gradient-primary flex-shrink-0"
                        onClick={() => setActivePendingTest(test)}
                      >
                        Take Test
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MockTestPage;
