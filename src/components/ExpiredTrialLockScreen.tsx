import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Crown, Lock, CheckCircle2, Flame, Trophy, AlertTriangle, Clock, BookOpen, Sparkles, ShieldAlert } from "lucide-react";

interface CompletedItem {
  topic: string;
  subject: string | null;
  task_date: string;
}

interface UpcomingItem {
  topic: string;
  subject: string | null;
  task_date: string;
}

const ExpiredTrialLockScreen = ({ pendingPayment = false }: { pendingPayment?: boolean }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [completed, setCompleted] = useState<CompletedItem[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingItem[]>([]);
  const [streak, setStreak] = useState(0);
  const [totalTopics, setTotalTopics] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(24 * 60 * 60);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const today = new Date().toISOString().slice(0, 10);

        const [{ data: done }, { data: upc }, { data: allTasks }] = await Promise.all([
          Promise.resolve(supabase
            .from("daily_tasks")
            .select("topic,subject,task_date")
            .eq("user_id", user.id)
            .eq("status", "completed")
            .order("task_date", { ascending: false })
            .limit(10)).catch(() => ({ data: [] })),
          Promise.resolve(supabase
            .from("daily_tasks")
            .select("topic,subject,task_date")
            .eq("user_id", user.id)
            .neq("status", "completed")
            .gte("task_date", today)
            .order("task_date", { ascending: true })
            .limit(8)).catch(() => ({ data: [] })),
          Promise.resolve(supabase
            .from("daily_tasks")
            .select("status,task_date")
            .eq("user_id", user.id)).catch(() => ({ data: [] })),
        ]);

        setCompleted(done || []);
        setUpcoming(upc || []);

        const total = allTasks?.length || 0;
        const doneCount = (allTasks || []).filter((t: any) => t.status === "completed").length;
        setTotalTopics(total);
        setCompletedCount(doneCount);

        // streak: count distinct consecutive completed dates ending today/yesterday
        const dates = Array.from<string>(
          new Set<string>((allTasks || []).filter((t: any) => t.status === "completed").map((t: any) => String(t.task_date)))
        ).sort()
          .reverse();
        let s = 0;
        let cur = new Date();
        for (const d of dates) {
          const diff = Math.floor((cur.getTime() - new Date(d).getTime()) / 86400000);
          if (diff <= s + 1) {
            s++;
            cur = new Date(d);
          } else break;
        }
        setStreak(s);
      } catch (e) {
        console.warn(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  // 24h countdown for urgency
  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const fmtTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const progressPct = totalTopics ? Math.round((completedCount / totalTopics) * 100) : 0;

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-4 pb-24">
      {/* Urgent banner */}
      <Card className="border-2 border-destructive/50 bg-gradient-to-br from-destructive/10 to-primary/10 overflow-hidden">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive animate-pulse" />
            <Badge variant="destructive" className="font-bold">FREE TRIAL ENDED</Badge>
          </div>
          <h1 className="text-2xl font-bold leading-tight">
            Your 7-day trial progress is locked 🔒
          </h1>
          <p className="text-sm text-muted-foreground">
            {pendingPayment
              ? "Your payment is being verified. Premium will activate shortly."
              : "You can still see what you built, but the remaining syllabus stays incomplete until Premium is active."}
          </p>
          {!pendingPayment && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2">
                <ShieldAlert className="h-3.5 w-3.5 text-destructive mb-1" />
                <span className="font-semibold">Plan paused</span>
              </div>
              <div className="rounded-lg bg-primary/10 border border-primary/20 px-3 py-2">
                <Crown className="h-3.5 w-3.5 text-primary mb-1" />
                <span className="font-semibold">Resume from ₹49</span>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs bg-background/60 rounded-lg px-3 py-2 w-fit">
            <Clock className="h-3.5 w-3.5 text-destructive" />
            <span className="font-mono font-bold">{fmtTime(secondsLeft)}</span>
            <span className="text-muted-foreground">special offer expires</span>
          </div>
          {!pendingPayment && (
            <Button onClick={() => navigate("/premium")} className="w-full gap-2 h-12 text-base bg-gradient-to-r from-primary to-primary/80">
              <Crown className="h-5 w-5" /> Unlock Premium — from ₹49
            </Button>
          )}
          {pendingPayment && (
            <Button onClick={() => navigate("/premium/history")} variant="outline" className="w-full">
              View Payment Status
            </Button>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2">
            <Card>
              <CardContent className="p-3 text-center">
                <Trophy className="h-5 w-5 text-yellow-500 mx-auto mb-1" />
                <div className="text-xl font-bold">{completedCount}</div>
                <div className="text-[10px] text-muted-foreground">Topics done</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <Flame className="h-5 w-5 text-orange-500 mx-auto mb-1" />
                <div className="text-xl font-bold">{streak}</div>
                <div className="text-[10px] text-muted-foreground">Day streak</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <BookOpen className="h-5 w-5 text-primary mx-auto mb-1" />
                <div className="text-xl font-bold">{progressPct}%</div>
                <div className="text-[10px] text-muted-foreground">Syllabus</div>
              </CardContent>
            </Card>
          </div>

          {/* Syllabus progress */}
          <Card>
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-semibold">Your Syllabus Progress</span>
                <span className="text-muted-foreground">{completedCount} / {totalTopics}</span>
              </div>
              <Progress value={progressPct} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {totalTopics - completedCount} topics are still hidden. Upgrade to complete the plan without restarting.
              </p>
            </CardContent>
          </Card>

          {/* Completed topics */}
          {completed.length > 0 && (
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <h3 className="font-semibold text-sm">What you've studied</h3>
                </div>
                <div className="space-y-1.5">
                  {completed.slice(0, 6).map((t, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm p-2 rounded-lg bg-muted/40">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{t.topic}</div>
                        {t.subject && <div className="text-[11px] text-muted-foreground">{t.subject}</div>}
                      </div>
                      <span className="text-[10px] text-muted-foreground">{t.task_date}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Upcoming - LOCKED */}
          <Card className="relative overflow-hidden">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold text-sm">Upcoming Syllabus</h3>
                </div>
                <Badge variant="secondary" className="gap-1"><Lock className="h-3 w-3" /> Locked</Badge>
              </div>
              <div className="relative">
                <div className="space-y-1.5 select-none">
                  {(upcoming.length > 0 ? upcoming : Array.from({ length: 5 }).map((_, i) => ({
                    topic: `Premium-only chapter ${i + 1}`,
                    subject: "Locked subject",
                    task_date: "—",
                  }))).slice(0, 6).map((t, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 text-sm p-2 rounded-lg bg-muted/40"
                      style={{ filter: i === 0 ? "blur(0px)" : `blur(${Math.min(4 + i, 8)}px)` }}
                    >
                      <Lock className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{t.topic}</div>
                        {t.subject && <div className="text-[11px] text-muted-foreground">{t.subject}</div>}
                      </div>
                      <span className="text-[10px] text-muted-foreground">{t.task_date}</span>
                    </div>
                  ))}
                </div>
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/60 to-background flex items-end justify-center pb-2">
                  <Button onClick={() => navigate("/premium")} size="sm" className="gap-2 shadow-lg">
                    <Crown className="h-4 w-4" /> Unlock {upcoming.length || "all"} upcoming topics
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Loss-aversion list */}
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-4 space-y-2">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                Without Premium you'll lose access to:
              </h3>
              <ul className="text-sm space-y-1.5">
                {[
                  "Your AI-generated personalized study plan",
                  "Daily quizzes & mock tests",
                  "Doubt solver & flashcards",
                  "Progress tracking & streak",
                  "Saved topic plans & bookmarks",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Lock className="h-3.5 w-3.5 text-destructive mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button onClick={() => navigate("/premium")} className="w-full mt-3 gap-2">
                <Crown className="h-4 w-4" /> Continue my journey — Upgrade Now
              </Button>
              <p className="text-[11px] text-center text-muted-foreground">
                Starts at just ₹49 • Cancel anytime
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default ExpiredTrialLockScreen;
