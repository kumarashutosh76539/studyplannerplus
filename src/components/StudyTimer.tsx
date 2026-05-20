import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, Coffee, Brain, Timer, Maximize2, X, Volume2, VolumeX, SkipForward, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

interface StudyTimerProps {
  examId?: string;
  topic?: string;
}

const PRESETS = [
  { label: "Pomodoro", focus: 25, break: 5, icon: Brain },
  { label: "Long Focus", focus: 50, break: 10, icon: Timer },
  { label: "Quick", focus: 15, break: 3, icon: Play },
];

const StudyTimer = ({ examId, topic }: StudyTimerProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [preset, setPreset] = useState(0);
  const [timeLeft, setTimeLeft] = useState(PRESETS[0].focus * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [sessionsCompleted, setSessions] = useState(0);
  const [totalMinutesToday, setTotalMinutes] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [focusDark, setFocusDark] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const sessionStartRef = useRef<Date | null>(null);

  const currentPreset = PRESETS[preset];
  const totalSeconds = (isBreak ? currentPreset.break : currentPreset.focus) * 60;
  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100;

  useEffect(() => {
    fetchTodaySessions();
  }, [user]);

  const fetchTodaySessions = async () => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];
    const { data } = await supabase
      .from("study_sessions")
      .select("duration_minutes")
      .eq("user_id", user.id)
      .gte("started_at", `${today}T00:00:00`)
      .not("completed_at", "is", null);
    const total = (data || []).reduce((s, r) => s + (r as any).duration_minutes, 0);
    setTotalMinutes(total);
    setSessions((data || []).length);
  };

  const playSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      gain.gain.value = 0.3;
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.stop(ctx.currentTime + 0.5);
    } catch {}
  }, [soundEnabled]);

  const saveSession = useCallback(async (minutes: number) => {
    if (!user || minutes < 1) return;
    await supabase.from("study_sessions").insert({
      user_id: user.id,
      exam_id: examId || "00000000-0000-0000-0000-000000000000",
      duration_minutes: minutes,
      session_type: isBreak ? "break" : "pomodoro",
      started_at: sessionStartRef.current?.toISOString() || new Date().toISOString(),
      completed_at: new Date().toISOString(),
      topic: topic || null,
    } as any);
    fetchTodaySessions();
  }, [user, examId, topic, isBreak]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            setIsRunning(false);
            playSound();
            const mins = isBreak ? currentPreset.break : currentPreset.focus;
            if (!isBreak) {
              saveSession(mins);
              toast({ title: "Session complete! 🎉", description: `${mins} min focus done. Time for a break!` });
              setIsBreak(true);
              setTimeLeft(currentPreset.break * 60);
            } else {
              toast({ title: "Break over! ☕", description: "Ready for the next session?" });
              setIsBreak(false);
              setTimeLeft(currentPreset.focus * 60);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, isBreak, currentPreset, saveSession, toast, playSound]);

  const handleStart = () => {
    if (!isRunning) sessionStartRef.current = new Date();
    setIsRunning(true);
  };

  const handlePause = () => setIsRunning(false);

  const handleReset = () => {
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(currentPreset.focus * 60);
  };

  const handleSkipBreak = () => {
    if (isBreak) {
      setIsRunning(false);
      setIsBreak(false);
      setTimeLeft(currentPreset.focus * 60);
    }
  };

  const switchPreset = (idx: string) => {
    const i = parseInt(idx);
    setPreset(i);
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(PRESETS[i].focus * 60);
  };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const elapsedMins = Math.floor((totalSeconds - timeLeft) / 60);

  const timerContent = (fullscreen: boolean) => (
    <>
      {/* Circular progress */}
      <div className="flex justify-center">
        <div className={cn("relative", fullscreen ? "w-64 h-64" : "w-44 h-44")}>
          <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
            <circle cx="80" cy="80" r="70" fill="none" stroke="hsl(var(--muted))" strokeWidth={fullscreen ? 6 : 8} />
            <circle
              cx="80" cy="80" r="70" fill="none"
              stroke={isBreak ? "hsl(var(--accent))" : "hsl(var(--primary))"}
              strokeWidth={fullscreen ? 6 : 8} strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 70}`}
              strokeDashoffset={`${2 * Math.PI * 70 * (1 - progress / 100)}`}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn("font-display font-black tabular-nums text-foreground", fullscreen ? "text-6xl" : "text-4xl")}>
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </span>
            <span className={cn("text-muted-foreground mt-1", fullscreen ? "text-sm" : "text-[10px]")}>
              {isBreak ? "break" : "focus"} · {elapsedMins}m elapsed
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center items-center gap-3">
        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={handleReset}>
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          className={cn("h-14 w-14 rounded-full", isBreak ? "bg-accent hover:bg-accent/90" : "gradient-primary")}
          onClick={isRunning ? handlePause : handleStart}
        >
          {isRunning ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-0.5" />}
        </Button>
        {isBreak && (
          <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={handleSkipBreak} title="Skip break">
            <SkipForward className="h-4 w-4" />
          </Button>
        )}
        {!isBreak && !isRunning && (
          <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={() => setSoundEnabled(!soundEnabled)} title={soundEnabled ? "Mute" : "Unmute"}>
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        )}
      </div>

      {/* Today's stats */}
      <div className={cn("grid grid-cols-2 gap-2 pt-3 border-t border-border", fullscreen && "max-w-xs mx-auto w-full")}>
        <div className="text-center">
          <p className={cn("font-display font-black text-foreground", fullscreen ? "text-2xl" : "text-lg")}>{sessionsCompleted}</p>
          <p className={cn("text-muted-foreground", fullscreen ? "text-xs" : "text-[10px]")}>Sessions</p>
        </div>
        <div className="text-center">
          <p className={cn("font-display font-black text-foreground", fullscreen ? "text-2xl" : "text-lg")}>{totalMinutesToday}m</p>
          <p className={cn("text-muted-foreground", fullscreen ? "text-xs" : "text-[10px]")}>Focus Today</p>
        </div>
      </div>
    </>
  );

  return (
    <>
      <Card className="border-0 shadow-lg overflow-hidden">
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isBreak ? <Coffee className="h-5 w-5 text-accent" /> : <Brain className="h-5 w-5 text-primary" />}
              <h3 className="font-display font-bold text-sm">
                {isBreak ? "Break Time" : "Focus Timer"}
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <Select value={String(preset)} onValueChange={switchPreset}>
                <SelectTrigger className="h-8 w-28 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRESETS.map((p, i) => (
                    <SelectItem key={i} value={String(i)}>{p.label} ({p.focus}m)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-primary"
                onClick={() => setIsFullscreen(true)}
                title="Fullscreen"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {timerContent(false)}
        </CardContent>
      </Card>

      {/* Fullscreen overlay (portaled to body to escape any ancestor transforms/stacking) */}
      {createPortal(
        <AnimatePresence>
          {isFullscreen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100vw",
                height: "100dvh",
                paddingTop: "max(1.5rem, env(safe-area-inset-top))",
                paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
                paddingLeft: "max(1.5rem, env(safe-area-inset-left))",
                paddingRight: "max(1.5rem, env(safe-area-inset-right))",
              }}
              className={cn("z-[9999] flex flex-col items-center justify-center", focusDark ? "dark bg-[hsl(222,22%,6%)]" : "bg-background")}
            >
              {/* Top-right buttons */}
              <div className="absolute top-4 right-4 flex items-center gap-2" style={{ top: "max(1rem, env(safe-area-inset-top))" }}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
                  onClick={() => setFocusDark(!focusDark)}
                  title={focusDark ? "Light mode" : "Dark mode"}
                >
                  {focusDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
                  onClick={() => { setIsFullscreen(false); setFocusDark(false); }}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {/* Fullscreen header */}
              <div className="flex items-center gap-2 mb-2">
                {isBreak ? <Coffee className="h-6 w-6 text-accent" /> : <Brain className="h-6 w-6 text-primary" />}
                <h2 className="font-display font-extrabold text-lg">
                  {isBreak ? "Break Time" : "Focus Mode"}
                </h2>
              </div>
              {topic && (
                <p className="text-xs text-muted-foreground mb-6 text-center max-w-xs truncate">{topic}</p>
              )}

              <div className="space-y-6 w-full max-w-sm">
                {timerContent(true)}
              </div>

              {/* Motivational text */}
              <p className="text-xs text-muted-foreground mt-8 text-center italic">
                {isBreak ? "Recharge and come back stronger ☕" : "Stay focused, you've got this! 💪"}
              </p>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
      </AnimatePresence>
    </>
  );
};

export default StudyTimer;
