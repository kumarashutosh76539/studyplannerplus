import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Crown, Lock, CheckCircle2, Flame, Trophy, AlertTriangle, Clock, BookOpen, Sparkles, ArrowRight } from "lucide-react";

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

interface ExpiredTrialLockScreenProps {
  pendingPayment?: boolean;
  trialEndsAt?: string | null;
}

const ExpiredTrialLockScreen = ({ pendingPayment = false, trialEndsAt }: ExpiredTrialLockScreenProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [completed, setCompleted] = useState<CompletedItem[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingItem[]>([]);
  const [streak, setStreak] = useState(0);
  const [totalTopics, setTotalTopics] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const offerDeadline = trialEndsAt ? new Date(trialEndsAt).getTime() + 24 * 60 * 60 * 1000 : 0;
  const getSecondsLeft = () => Math.max(0, Math.floor((offerDeadline - Date.now()) / 1000));
  const [secondsLeft, setSecondsLeft] = useState(getSecondsLeft);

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

  useEffect(() => {
    setSecondsLeft(getSecondsLeft());
    if (!offerDeadline) return;
    const timer = window.setInterval(() => setSecondsLeft(getSecondsLeft()), 1000);
    return () => window.clearInterval(timer);
  }, [offerDeadline]);

  const countdown = {
    days: Math.floor(secondsLeft / 86400),
    hours: Math.floor((secondsLeft % 86400) / 3600),
    minutes: Math.floor((secondsLeft % 3600) / 60),
    seconds: secondsLeft % 60,
  };

  const progressPct = totalTopics ? Math.round((completedCount / totalTopics) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pb-24 pt-5">
      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="border-b border-border bg-destructive/10 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4" />
            Your free trial has ended
          </div>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Lock className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-xs font-semibold uppercase text-primary">5-day free trial complete</p>
              <h1 className="text-2xl font-bold leading-tight sm:text-3xl">Keep your study plan moving</h1>
            </div>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            {pendingPayment
              ? "Your payment is being verified. Premium will activate shortly."
              : "Your completed work is safe. Upgrade to continue the remaining syllabus from exactly where you stopped."}
          </p>
          {!pendingPayment && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3">
                <div>
                  <p className="text-xs text-muted-foreground">Your plan</p>
                  <p className="font-semibold">Paused, not deleted</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Premium starts</p>
                  <p className="font-semibold text-primary">₹49 / 30 days</p>
                </div>
              </div>
              <div className="rounded-lg bg-background p-3 ring-1 ring-border">
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Clock className="h-4 w-4 text-destructive" />
                  {secondsLeft > 0 ? "Your upgrade offer ends in" : "Your special offer has ended"}
                </div>
                {secondsLeft > 0 && (
                  <div className="grid grid-cols-4 gap-2" aria-label="Special offer countdown">
                    {([
                      ["Days", countdown.days],
                      ["Hours", countdown.hours],
                      ["Min", countdown.minutes],
                      ["Sec", countdown.seconds],
                    ] as const).map(([label, value]) => (
                      <div key={label} className="rounded-md bg-muted px-1 py-2 text-center">
                        <div className="font-mono text-lg font-bold tabular-nums">{String(value).padStart(2, "0")}</div>
                        <div className="text-[10px] text-muted-foreground">{label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {!pendingPayment && (
            <Button onClick={() => navigate("/premium")} className="h-12 w-full gap-2 text-base">
              <Crown className="h-5 w-5" /> Continue with Premium <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          {pendingPayment && (
            <Button onClick={() => navigate("/premium/history")} variant="outline" className="w-full">
              View Payment Status
            </Button>
          )}
        </div>
      </section>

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
                <Trophy className="mx-auto mb-1 h-5 w-5 text-accent" />
                <div className="text-xl font-bold">{completedCount}</div>
                <div className="text-[10px] text-muted-foreground">Topics done</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <Flame className="mx-auto mb-1 h-5 w-5 text-destructive" />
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
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <h3 className="font-semibold text-sm">What you've studied</h3>
                </div>
                <div className="space-y-1.5">
                  {completed.slice(0, 6).map((t, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm p-2 rounded-lg bg-muted/40">
                       <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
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
                   "Your personalized study plan",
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
