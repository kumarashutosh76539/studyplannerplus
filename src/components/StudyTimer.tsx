import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { studyDataService } from "@/services/studyDataService";
import { StudySessionSummaryModal } from "@/components/StudySessionSummaryModal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Brain,
  Timer,
  Maximize2,
  X,
  Volume2,
  VolumeX,
  SkipForward,
  Moon,
  Sun,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AvailableTaskItem {
  topic: string;
  subject?: string | null;
  task_date?: string;
}

interface StudyTimerProps {
  examId?: string;
  examName?: string;
  topic?: string;
  availableTasks?: AvailableTaskItem[];
  onStartQuiz?: (topic: string) => void;
}

const PRESETS = [
  { label: "Pomodoro", focus: 25, break: 5, icon: Brain },
  { label: "Long Focus", focus: 50, break: 10, icon: Timer },
  { label: "Quick", focus: 15, break: 3, icon: Play },
];

const StudyTimer = ({ examId, examName, topic, availableTasks = [], onStartQuiz }: StudyTimerProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [preset, setPreset] = useState(0);
  const [timeLeft, setTimeLeft] = useState(PRESETS[0].focus * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [sessionsCompleted, setSessions] = useState(0);
  const [totalMinutesToday, setTotalMinutes] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [focusDark, setFocusDark] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string>(topic || "");

  // Summary Modal states
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [summaryDurationMinutes, setSummaryDurationMinutes] = useState(25);
  const [summaryTopics, setSummaryTopics] = useState<string[]>([]);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const sessionStartRef = useRef<Date | null>(null);

  // Sync prop topic changes
  useEffect(() => {
    if (topic) {
      setSelectedTopic(topic);
    }
  }, [topic]);

  const currentPreset = PRESETS[preset];
  const totalSeconds = (isBreak ? currentPreset.break : currentPreset.focus) * 60;
  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100;
  const elapsedSeconds = totalSeconds - timeLeft;

  const todayStr = new Date().toISOString().split("T")[0];
  const todayTasks = availableTasks.filter((t) => t.task_date === todayStr);

  const getTodayTopicNames = useCallback(() => {
    if (selectedTopic) return [selectedTopic];
    if (todayTasks.length > 0) return todayTasks.map((t) => t.topic);
    if (availableTasks.length > 0) return [availableTasks[0].topic];
    return [];
  }, [selectedTopic, todayTasks, availableTasks]);

  useEffect(() => {
    fetchTodaySessions();
  }, [user]);

  const fetchTodaySessions = async () => {
    if (!user) return;
    try {
      const today = new Date().toISOString().split("T")[0];
      const { data } = await supabase
        .from("study_sessions")
        .select("duration_minutes")
        .eq("user_id", user.id)
        .gte("started_at", `${today}T00:00:00`)
        .not("completed_at", "is", null);
      const total = (data || []).reduce((s, r) => s + ((r as any).duration_minutes || 0), 0);
      setTotalMinutes(total);
      setSessions((data || []).length);
    } catch {
      // Local fallback
      try {
        const key = `sp_study_sessions_${user.id}`;
        const local = JSON.parse(localStorage.getItem(key) || "[]");
        const today = new Date().toISOString().split("T")[0];
        const filtered = local.filter((s: any) => s.started_at?.startsWith(today));
        setTotalMinutes(filtered.reduce((sum: number, s: any) => sum + (s.duration_minutes || 0), 0));
        setSessions(filtered.length);
      } catch {}
    }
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

  const saveSessionRecord = useCallback(
    async (minutes: number, topicName?: string) => {
      if (!user || minutes < 1) return;
      await studyDataService.recordStudySession({
        userId: user.id,
        examId,
        durationMinutes: minutes,
        sessionType: isBreak ? "break" : "pomodoro",
        topic: topicName || selectedTopic || null,
        startedAt: sessionStartRef.current?.toISOString() || new Date().toISOString(),
        completedAt: new Date().toISOString(),
      });
      fetchTodaySessions();
    },
    [user, examId, isBreak, selectedTopic]
  );

  // Trigger end of focus session & summary modal
  const handleCompleteFocusSession = useCallback(
    async (minsStudied: number) => {
      const duration = Math.max(1, minsStudied);
      await saveSessionRecord(duration, selectedTopic);

      // Open Summary Modal with topics covered
      setSummaryDurationMinutes(duration);
      setSummaryTopics(getTodayTopicNames());
      setIsFullscreen(false);
      setSummaryModalOpen(true);

      // Switch to break preparation
      setIsBreak(true);
      setTimeLeft(currentPreset.break * 60);
      setIsRunning(false);
    },
    [saveSessionRecord, selectedTopic, getTodayTopicNames, currentPreset.break]
  );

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
              handleCompleteFocusSession(mins);
            } else {
              toast({ title: t("Break over! ☕", "ब्रेक समाप्त! ☕"), description: t("Ready for the next session?", "अगले सत्र के लिए तैयार हैं?") });
              setIsBreak(false);
              setTimeLeft(currentPreset.focus * 60);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, isBreak, currentPreset, handleCompleteFocusSession, toast, playSound, t]);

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

  // User manually finishes or logs study session early
  const handleFinishEarly = () => {
    const elapsedMins = Math.max(1, Math.round(elapsedSeconds / 60));
    handleCompleteFocusSession(elapsedMins);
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
  const elapsedMins = Math.floor(elapsedSeconds / 60);

  const timerContent = (fullscreen: boolean) => (
    <>
      {/* Circular progress */}
      <div className="flex justify-center">
        <div className={cn("relative", fullscreen ? "w-64 h-64" : "w-44 h-44")}>
          <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
            <circle cx="80" cy="80" r="70" fill="none" stroke="hsl(var(--muted))" strokeWidth={fullscreen ? 6 : 8} />
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke={isBreak ? "hsl(var(--accent))" : "hsl(var(--primary))"}
              strokeWidth={fullscreen ? 6 : 8}
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 70}`}
              strokeDashoffset={`${2 * Math.PI * 70 * (1 - progress / 100)}`}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={cn(
                "font-display font-black tabular-nums text-foreground",
                fullscreen ? "text-6xl" : "text-4xl"
              )}
            >
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </span>
            <span className={cn("text-muted-foreground mt-1", fullscreen ? "text-sm" : "text-[10px]")}>
              {isBreak ? t("break", "ब्रेक") : t("focus", "एकाग्रता")} · {elapsedMins}m {t("elapsed", "बीते")}
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          className="h-10 w-10 rounded-full"
          onClick={handleReset}
          title={t("Reset timer", "रीसेट करें")}
          id="btn-timer-reset"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>

        <Button
          className={cn("h-14 w-14 rounded-full", isBreak ? "bg-accent hover:bg-accent/90" : "gradient-primary")}
          onClick={isRunning ? handlePause : handleStart}
          id="btn-timer-play-pause"
        >
          {isRunning ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-0.5" />}
        </Button>

        {/* Finish Session button (active when not in break and elapsed >= 30s or timer running) */}
        {!isBreak && (isRunning || elapsedSeconds >= 30) && (
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
            onClick={handleFinishEarly}
            title={t("Finish Session & Rate Topics", "सत्र समाप्त करें और टॉपिक रेट करें")}
            id="btn-timer-finish-session"
          >
            <CheckCircle2 className="h-4 w-4" />
          </Button>
        )}

        {isBreak && (
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={handleSkipBreak}
            title={t("Skip break", "ब्रेक छोड़ें")}
            id="btn-timer-skip-break"
          >
            <SkipForward className="h-4 w-4" />
          </Button>
        )}

        {!isBreak && !isRunning && elapsedSeconds < 30 && (
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? t("Mute chime", "म्यूट करें") : t("Unmute chime", "अनम्यूट करें")}
            id="btn-timer-sound-toggle"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        )}
      </div>

      {/* Today's stats & Rate Topics link */}
      <div className={cn("grid grid-cols-2 gap-2 pt-3 border-t border-border", fullscreen && "max-w-xs mx-auto w-full")}>
        <div className="text-center">
          <p className={cn("font-display font-black text-foreground", fullscreen ? "text-2xl" : "text-lg")}>
            {sessionsCompleted}
          </p>
          <p className={cn("text-muted-foreground", fullscreen ? "text-xs" : "text-[10px]")}>
            {t("Sessions", "सत्र")}
          </p>
        </div>
        <div className="text-center">
          <p className={cn("font-display font-black text-foreground", fullscreen ? "text-2xl" : "text-lg")}>
            {totalMinutesToday}m
          </p>
          <p className={cn("text-muted-foreground", fullscreen ? "text-xs" : "text-[10px]")}>
            {t("Focus Today", "आज की पढ़ाई")}
          </p>
        </div>
      </div>

      {/* Manual button to open topic confidence summary */}
      {sessionsCompleted > 0 && !fullscreen && (
        <div className="flex justify-center pt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSummaryDurationMinutes(currentPreset.focus);
              setSummaryTopics(getTodayTopicNames());
              setSummaryModalOpen(true);
            }}
            className="text-[11px] h-6 text-muted-foreground hover:text-primary gap-1"
            id="btn-open-session-summary"
          >
            <Sparkles className="h-3 w-3 text-amber-500" />
            {t("Review & Rate Topics", "टॉपिक समीक्षा व रेटिंग")}
          </Button>
        </div>
      )}
    </>
  );

  return (
    <>
      <Card className="border-0 shadow-lg overflow-hidden" id="focus-timer-card">
        <CardContent className="p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isBreak ? <Coffee className="h-5 w-5 text-accent" /> : <Brain className="h-5 w-5 text-primary" />}
              <h3 className="font-display font-bold text-sm">
                {isBreak ? t("Break Time", "ब्रेक का समय") : t("Focus Timer", "फोकस टाइमर")}
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <Select value={String(preset)} onValueChange={switchPreset}>
                <SelectTrigger className="h-8 w-28 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRESETS.map((p, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {p.label} ({p.focus}m)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-primary"
                onClick={() => setIsFullscreen(true)}
                title={t("Fullscreen", "फुलस्क्रीन")}
                id="btn-timer-fullscreen"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Topic selector */}
          <div className="flex items-center gap-1.5 bg-muted/40 p-1.5 rounded-lg border border-border/40">
            <span className="text-[11px] font-semibold text-muted-foreground whitespace-nowrap pl-1">
              {t("Topic:", "विषय:")}
            </span>
            <Select
              value={selectedTopic || "general"}
              onValueChange={(v) => setSelectedTopic(v === "general" ? "" : v)}
            >
              <SelectTrigger className="h-7 text-xs bg-background/80 flex-1 border-0 shadow-none">
                <SelectValue placeholder={t("General Study / Pick Topic", "सामान्य अध्ययन / टॉपिक चुनें")} />
              </SelectTrigger>
              <SelectContent className="max-h-56">
                <SelectItem value="general">
                  📚 {t("General Study / All Topics", "सामान्य अध्ययन / सभी टॉपिक")}
                </SelectItem>
                {todayTasks.map((task) => (
                  <SelectItem key={`today-${task.topic}`} value={task.topic} className="text-xs">
                    ⭐ {task.topic} {task.subject ? `(${task.subject})` : ""}
                  </SelectItem>
                ))}
                {availableTasks
                  .filter((task) => task.task_date !== todayStr)
                  .slice(0, 20)
                  .map((task) => (
                    <SelectItem key={`other-${task.topic}`} value={task.topic} className="text-xs">
                      📖 {task.topic} {task.subject ? `(${task.subject})` : ""}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {timerContent(false)}
        </CardContent>
      </Card>

      {/* Fullscreen overlay */}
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
              className={cn(
                "z-[9999] flex flex-col items-center justify-center",
                focusDark ? "dark bg-[hsl(222,22%,6%)]" : "bg-background"
              )}
            >
              {/* Top-right buttons */}
              <div
                className="absolute top-4 right-4 flex items-center gap-2"
                style={{ top: "max(1rem, env(safe-area-inset-top))" }}
              >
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
                  onClick={() => {
                    setIsFullscreen(false);
                    setFocusDark(false);
                  }}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {/* Fullscreen header */}
              <div className="flex items-center gap-2 mb-1">
                {isBreak ? <Coffee className="h-6 w-6 text-accent" /> : <Brain className="h-6 w-6 text-primary" />}
                <h2 className="font-display font-extrabold text-lg">
                  {isBreak ? t("Break Time", "ब्रेक का समय") : t("Focus Mode", "फोकस मोड")}
                </h2>
              </div>
              <p className="text-xs text-muted-foreground mb-6 text-center max-w-xs truncate font-medium">
                {selectedTopic || topic || (examName ? `${examName}` : t("General Focus Study", "सामान्य अध्ययन"))}
              </p>

              <div className="space-y-6 w-full max-w-sm">{timerContent(true)}</div>

              {/* Motivational text */}
              <p className="text-xs text-muted-foreground mt-8 text-center italic">
                {isBreak
                  ? t("Recharge and come back stronger ☕", "तरोताजा हों और मजबूत वापसी करें ☕")
                  : t("Stay focused, you've got this! 💪", "एकाग्र रहें, आप यह कर सकते हैं! 💪")}
              </p>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Summary Modal after study session */}
      <StudySessionSummaryModal
        isOpen={summaryModalOpen}
        onClose={() => setSummaryModalOpen(false)}
        durationMinutes={summaryDurationMinutes}
        sessionType={isBreak ? "break" : "pomodoro"}
        examId={examId}
        examName={examName}
        initialTopics={summaryTopics}
        availableTopics={availableTasks.map((t) => ({ topic: t.topic, subject: t.subject || "General" }))}
        onStartBreak={() => {
          setIsBreak(true);
          setTimeLeft(currentPreset.break * 60);
          setIsRunning(true);
        }}
        onStartQuiz={onStartQuiz}
      />
    </>
  );
};

export default StudyTimer;

