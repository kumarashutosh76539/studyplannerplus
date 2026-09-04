import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { format, differenceInHours } from "date-fns";
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  BookCheck,
  Loader2,
  Trophy,
  ChevronDown,
  ChevronRight,
  Info,
  Sparkles,
  Save,
  Check,
  Clock,
  BookOpen,
  ArrowLeft,
  Timer,
  Star,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import DailyQuiz from "@/components/DailyQuiz";
import MockTest from "@/components/MockTest";
import BookmarkButton from "@/components/BookmarkButton";
import StudyTimer from "@/components/StudyTimer";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { normalizeMath } from "@/lib/normalizeMath";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { fetchCachedMaterial } from "@/lib/materialCache";
import { studyDataService } from "@/services/studyDataService";

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off|休息)/i;
const REST_DAY_CONTAINS = /(विश्राम|आराम\s*दिन|छुट्टी|no\s*study)/i;
const REVISION_CONTAINS = /(रिवीजन|पुनरीक्षण|revision|mock\s*test|मॉक\s*टेस्ट|समग्र\s*अभ्यास)/i;
const REVISION_PATTERNS = /^(final\s*revision|revision|revise|review\s*all)/i;
const PREEXAM_PATTERNS = /^(pre[- ]?exam|exam\s*prep|last[- ]?minute|exam\s*day)/i;
const PREEXAM_CONTAINS = /(परीक्षा\s*पूर्व|परीक्षा\s*के\s*लिए\s*आवश्यक|परीक्षा\s*केंद्र|एडमिट\s*कार्ड|pre[- ]?exam|exam\s*prep)/i;

const isRestDay = (topic: string) => {
  const t = topic.trim();
  return REST_DAY_PATTERNS.test(t) || REST_DAY_CONTAINS.test(t);
};

const isRevisionDay = (topic: string) => {
  const t = topic.trim();
  return REVISION_PATTERNS.test(t) || REVISION_CONTAINS.test(t);
};

const isPreExamDay = (topic: string) => {
  const t = topic.trim();
  return PREEXAM_PATTERNS.test(t) || PREEXAM_CONTAINS.test(t);
};

const isSpecialDay = (topic: string) => {
  return isRestDay(topic) || isRevisionDay(topic) || isPreExamDay(topic);
};

const getDifficulty = (task: DailyTask): { label: string; color: string } => {
  if (task.is_pending_redo) return { label: "Hard", color: "bg-destructive/15 text-destructive" };
  if (task.status === "failed") return { label: "Hard", color: "bg-destructive/15 text-destructive" };
  if (task.status === "completed" && task.quiz_score !== null) {
    if (task.quiz_score >= 80) return { label: "Easy", color: "bg-green-500/15 text-green-600 dark:text-green-400" };
    if (task.quiz_score >= 50) return { label: "Medium", color: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400" };
    return { label: "Hard", color: "bg-destructive/15 text-destructive" };
  }
  return { label: "New", color: "bg-primary/10 text-primary" };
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

const PLAN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-topic-plan`;
const MATERIAL_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-study-material`;

const TodayProgress = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [missedTasks, setMissedTasks] = useState<DailyTask[]>([]);
  const [showAllMissed, setShowAllMissed] = useState(false);
  const [upcomingTasks, setUpcomingTasks] = useState<DailyTask[]>([]);
  const [reschedulingIds, setReschedulingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [quizTask, setQuizTask] = useState<DailyTask | null>(null);
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [subtopicMap, setSubtopicMap] = useState<Record<string, SubtopicInfo>>({});
  const [examMediums, setExamMediums] = useState<Record<string, string>>({});
  const [examNames, setExamNames] = useState<Record<string, string>>({});
  const [examDates, setExamDates] = useState<Record<string, string>>({});
  
  // Mock test state - auto triggered after quiz pass
  const [showMockTest, setShowMockTest] = useState(false);
  const [mockTestExamInfo, setMockTestExamInfo] = useState<{ examId: string; examName: string } | null>(null);
  const [pendingMockTestAfterQuiz, setPendingMockTestAfterQuiz] = useState(false);

  // Topic plan state
  const [planOpen, setPlanOpen] = useState(false);
  const [planTopic, setPlanTopic] = useState("");
  const [planContent, setPlanContent] = useState("");
  const [planLoading, setPlanLoading] = useState(false);
  const [planTask, setPlanTask] = useState<DailyTask | null>(null);
  const [planSaved, setPlanSaved] = useState(false);
  const [planSaving, setPlanSaving] = useState(false);

  // Study material state (full screen)
  const [showMaterial, setShowMaterial] = useState(false);
  const [materialContent, setMaterialContent] = useState("");
  const [materialLoading, setMaterialLoading] = useState(false);
  const [materialSaving, setMaterialSaving] = useState(false);
  const [materialSaved, setMaterialSaved] = useState(false);
  const [materialActiveTasks, setMaterialActiveTasks] = useState<DailyTask[]>([]);
  const [showTimer, setShowTimer] = useState(false);
  const [timerTopic, setTimerTopic] = useState<string | undefined>(undefined);

  const today = format(new Date(), "yyyy-MM-dd");

  useEffect(() => {
    fetchTodayTasks();
  }, [user]);

  const fetchTodayTasks = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      // Fetch all tasks for the user using resilient service
      const allUserTasks = await studyDataService.getAllUserTasks(user.id);
      const castedAll = allUserTasks as unknown as DailyTask[];

      // Filter today's tasks
      const taskList = castedAll.filter(t => t.task_date === today);
      setTasks(taskList);

      // Fetch missed tasks (past pending/failed, not rest days)
      const missedList = castedAll
        .filter(t => t.task_date < today && (t.status === "pending" || t.status === "failed") && !isRestDay(t.topic) && !isSpecialDay(t.topic))
        .sort((a, b) => b.task_date.localeCompare(a.task_date));
      setMissedTasks(missedList);

      // Fetch upcoming tasks (next 14-30 days, pending, not special)
      const upcomingList = castedAll
        .filter(t => t.task_date > today && t.status === "pending" && !isRestDay(t.topic) && !isSpecialDay(t.topic))
        .sort((a, b) => a.task_date.localeCompare(b.task_date))
        .slice(0, 30);
      setUpcomingTasks(upcomingList);

      // Collect all exam IDs from all lists
      const activeTasks = [...taskList, ...missedList, ...upcomingList];
      if (activeTasks.length > 0) {
        const exams = await studyDataService.getExams(user.id);
        const map: Record<string, SubtopicInfo> = {};
        const mediums: Record<string, string> = {};
        const names: Record<string, string> = {};
        const datesMap: Record<string, string> = {};

        activeTasks.forEach((task) => {
          const exam = exams?.find((e) => e.id === task.exam_id);
          if (exam) {
            mediums[task.exam_id] = exam.medium || "english";
            names[task.exam_id] = exam.exam_name;
            datesMap[task.exam_id] = exam.exam_date;
            if (exam.syllabus) {
              const syllabus = exam.syllabus as { subjects?: { name: string; topics: { name: string; subtopics?: string[] }[] }[] };
              syllabus.subjects?.forEach((subject) => {
                subject.topics?.forEach((topic) => {
                  if (topic.name === task.topic && topic.subtopics?.length) {
                    map[task.id] = { subtopics: topic.subtopics };
                  }
                });
              });
            }
          }
        });
        setSubtopicMap(map);
        setExamMediums(mediums);
        setExamNames(names);
        setExamDates(datesMap);
      }
    } catch (err) {
      console.error("fetchTodayTasks error:", err);
    } finally {
      setLoading(false);
    }
  };

  const rescheduleTask = async (task: DailyTask) => {
    if (!user) return;
    setReschedulingIds(prev => new Set(prev).add(task.id));
    try {
      // Find the next available date (tomorrow or later) that doesn't have too many tasks
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Exam date upper bound — never reschedule beyond exam date
      const examDateStr = examDates[task.exam_id];
      const examDate = examDateStr ? new Date(examDateStr + "T00:00:00") : null;

      // Check next 7 days, but stay strictly before exam date
      const dates: string[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(tomorrow);
        d.setDate(d.getDate() + i);
        if (examDate && d >= examDate) break;
        dates.push(format(d, "yyyy-MM-dd"));
      }

      if (dates.length === 0) {
        toast({
          title: "Cannot reschedule",
          description: "No days left before the exam date.",
          variant: "destructive",
        });
        return;
      }

      const { data: futureTasks } = await supabase
        .from("daily_tasks")
        .select("task_date")
        .eq("user_id", user.id)
        .eq("exam_id", task.exam_id)
        .in("task_date", dates);

      // Count tasks per date, pick lightest
      const counts: Record<string, number> = {};
      dates.forEach(d => counts[d] = 0);
      (futureTasks || []).forEach(t => { counts[t.task_date] = (counts[t.task_date] || 0) + 1; });

      const bestDate = dates.reduce((best, d) => counts[d] < counts[best] ? d : best, dates[0]);

      await studyDataService.updateTask(user.id, task.id, {
        task_date: bestDate,
        status: "pending",
        failed_at: null,
        quiz_score: null,
      });

      toast({ title: `Rescheduled to ${format(new Date(bestDate + "T00:00:00"), "MMM d")} 📅` });
      setMissedTasks(prev => prev.filter(t => t.id !== task.id));
    } catch {
      toast({ title: "Failed to reschedule", variant: "destructive" });
    } finally {
      setReschedulingIds(prev => {
        const next = new Set(prev);
        next.delete(task.id);
        return next;
      });
    }
  };

  const toggleExpanded = (taskId: string) => {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      next.has(taskId) ? next.delete(taskId) : next.add(taskId);
      return next;
    });
  };

  const handleMarkCompleted = (task: DailyTask) => {
    setQuizTask(task);
  };

  const RETRY_WAIT_MINUTES = 15;

  const canRetry = (task: DailyTask): boolean => {
    if (task.status !== "failed" || !task.failed_at) return false;
    return (Date.now() - new Date(task.failed_at).getTime()) / 60000 >= RETRY_WAIT_MINUTES;
  };

  const getRetryTimeLeft = (task: DailyTask): string => {
    if (!task.failed_at) return "";
    const minutesLeft = Math.max(0, Math.ceil(RETRY_WAIT_MINUTES - ((Date.now() - new Date(task.failed_at).getTime()) / 60000)));
    if (minutesLeft <= 0) return "";
    return `${minutesLeft}m`;
  };

  // Live countdown ticker for failed tasks
  const [, setTick] = useState(0);
  useEffect(() => {
    const hasFailed = tasks.some(t => t.status === "failed" && t.failed_at && !canRetry(t));
    if (!hasFailed) return;
    const interval = setInterval(() => setTick(t => t + 1), 30000);
    return () => clearInterval(interval);
  }, [tasks]);

  const isMockTestTakenToday = () => {
    const lastDate = localStorage.getItem("mock_test_date");
    return lastDate === today;
  };

  const handleQuizComplete = async (taskId: string, score: number, passed: boolean) => {
    if (passed) {
      await studyDataService.updateTask(user.id, taskId, {
        status: "completed",
        quiz_score: score,
        completed_at: new Date().toISOString(),
        failed_at: null,
      });
      toast({ title: `Great job! 🎉`, description: `You scored ${score}%!` });
      
      // Check if all tasks are now completed → create pending mock test
      const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, status: "completed" } : t);
      const allDone = updatedTasks.every(t => isRestDay(t.topic) || t.status === "completed");
      
      if (allDone && user) {
        // Group by exam and create pending mock tests
        const examGroups = new Map<string, { topics: string[]; subjects: string[] }>();
        updatedTasks.filter(t => !isRestDay(t.topic)).forEach(t => {
          const existing = examGroups.get(t.exam_id) || { topics: [], subjects: [] };
          existing.topics.push(t.topic);
          existing.subjects.push(t.subject || "General");
          examGroups.set(t.exam_id, existing);
        });

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        const expiresStr = expiresAt.toISOString().split("T")[0];

        for (const [examId, info] of examGroups) {
          try {
            await supabase.from("pending_mock_tests" as any).upsert({
              user_id: user.id,
              exam_id: examId,
              task_date: today,
              topics: info.topics,
              subjects: info.subjects,
              status: "pending",
              expires_at: expiresStr,
            } as any, { onConflict: "user_id,exam_id,task_date" });
          } catch {}
        }
      }

      // Auto-trigger mock test if not taken today
      if (!isMockTestTakenToday()) {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          const exams = await studyDataService.getExams(user.id);
          const exam = exams.find(e => e.id === task.exam_id);
          setMockTestExamInfo({ examId: task.exam_id, examName: exam?.exam_name || "Exam" });
          setPendingMockTestAfterQuiz(true);
        }
      }
    } else {
      await studyDataService.updateTask(user.id, taskId, {
        status: "failed",
        quiz_score: score,
        failed_at: new Date().toISOString(),
      });
      toast({ title: `Score: ${score}% ⚠️`, description: "Re-study this topic. Retry after 15 minutes.", variant: "destructive" });
    }
    setQuizTask(null);
    fetchTodayTasks();
  };

  // When quiz completes and mock test should auto-start
  useEffect(() => {
    if (pendingMockTestAfterQuiz && mockTestExamInfo && !quizTask) {
      setPendingMockTestAfterQuiz(false);
      // Small delay so user sees the toast
      const timer = setTimeout(() => {
        setShowMockTest(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [pendingMockTestAfterQuiz, mockTestExamInfo, quizTask]);

  const generateTopicPlan = async (task: DailyTask) => {
    if (isSpecialDay(task.topic)) return;
    
    setPlanTask(task);
    setPlanTopic(task.topic);
    setPlanContent("");
    setPlanOpen(true);
    setPlanLoading(true);
    setPlanSaved(false);

    try {
      const subtopics = subtopicMap[task.id]?.subtopics || [];
      const medium = examMediums[task.exam_id] || "english";

      const resp = await fetch(PLAN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          topic: task.topic,
          subject: task.subject,
          subtopics,
          medium,
        }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({ error: "Failed to generate plan" }));
        toast({ title: err.error || "Failed to generate plan", variant: "destructive" });
        setPlanLoading(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let content = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              content += delta;
              setPlanContent(content);
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      // Flush remaining
      if (buffer.trim()) {
        for (let raw of buffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              content += delta;
              setPlanContent(content);
            }
          } catch { /* ignore */ }
        }
      }
    } catch (e) {
      console.error("Topic plan error:", e);
      toast({ title: "Failed to generate study plan", variant: "destructive" });
    } finally {
      setPlanLoading(false);
    }
  };

  const savePlan = async () => {
    if (!user || !planTask || !planContent || planSaving) return;
    setPlanSaving(true);
    const { error } = await supabase.from("saved_topic_plans" as any).insert({
      user_id: user.id,
      exam_id: planTask.exam_id,
      topic: planTask.topic,
      subject: planTask.subject,
      plan_content: planContent,
    } as any);
    if (error) {
      toast({ title: "Failed to save plan", variant: "destructive" });
    } else {
      setPlanSaved(true);
      toast({ title: "Study plan saved! 📌" });
    }
    setPlanSaving(false);
  };

  // Study material exam picker
  const [materialExamPicker, setMaterialExamPicker] = useState(false);
  const [materialExamId, setMaterialExamId] = useState<string | null>(null);

  const handleGenerateMaterial = () => {
    const uniqueExamIds = [...new Set(tasks.filter(t => !isSpecialDay(t.topic)).map(t => t.exam_id))];
    if (uniqueExamIds.length === 0) return;
    if (uniqueExamIds.length === 1) {
      generateStudyMaterial(uniqueExamIds[0]);
    } else {
      setMaterialExamPicker(true);
    }
  };

  const getMaterialCacheKey = (task: DailyTask) => {
    const medium = examMediums[task.exam_id] || "english";
    return `material:${user?.id || "anon"}:${task.exam_id}:${task.id}:${medium}`;
  };

  const generateStudyMaterialForTask = async (task: DailyTask) => {
    const examIdForMaterial = task.exam_id;
    setMaterialExamId(examIdForMaterial);
    setMaterialActiveTasks([task]);
    setMaterialSaved(false);
    setShowMaterial(true);

    // Check local cache first (exact medium match)
    const cacheKey = getMaterialCacheKey(task);
    const readCache = (k: string) => {
      try {
        const v = localStorage.getItem(k);
        return v && v.length > 50 ? v : null;
      } catch { return null; }
    };
    let cached = readCache(cacheKey);
    // Offline fallback: accept any cached medium for this task
    if (!cached && typeof navigator !== "undefined" && !navigator.onLine) {
      try {
        const prefix = `material:${user?.id || "anon"}:${task.exam_id}:${task.id}:`;
        const altKey = Object.keys(localStorage).find(k => k.startsWith(prefix));
        if (altKey) cached = readCache(altKey);
      } catch {}
    }
    if (cached) {
      setMaterialContent(cached);
      setMaterialLoading(false);
      return;
    }

    // Shared database cache (free — no AI call)
    if (typeof navigator === "undefined" || navigator.onLine) {
      const subMapForKey: Record<string, string[]> = {};
      const infoForKey = subtopicMap[task.id];
      if (infoForKey?.subtopics?.length) subMapForKey[task.topic] = infoForKey.subtopics;
      const dbCached = await fetchCachedMaterial(
        examNames[examIdForMaterial] || "Exam",
        [task.topic],
        subMapForKey,
        examMediums[examIdForMaterial] || "english"
      );
      if (dbCached) {
        setMaterialContent(dbCached);
        setMaterialLoading(false);
        try { localStorage.setItem(cacheKey, dbCached); } catch {}
        return;
      }
    }

    // No cache — require network
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMaterialContent("");
      setMaterialLoading(false);
      toast({
        title: "You're offline",
        description: "This topic's study material isn't cached yet. Connect to the internet to generate it.",
        variant: "destructive",
      });
      return;
    }

    setMaterialContent("");
    setMaterialLoading(true);
    try {
      const subtopicsMapData: Record<string, string[]> = {};
      const info = subtopicMap[task.id];
      if (info?.subtopics?.length) subtopicsMapData[task.topic] = info.subtopics;
      const medium = examMediums[examIdForMaterial] || "english";
      const examName = examNames[examIdForMaterial] || "Exam";
      const resp = await fetch(MATERIAL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          topics: [task.topic],
          subjects: [task.subject || "General"],
          subtopicsMap: subtopicsMapData,
          medium,
          examName,
        }),
      });
      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({ error: "Failed to generate study material" }));
        toast({ title: err.error || "Failed to generate material", variant: "destructive" });
        setMaterialLoading(false);
        return;
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let content = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              content += delta;
              setMaterialContent(content);
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
      // Persist to local cache for instant reopen
      if (content && content.length > 50) {
        try {
          localStorage.setItem(cacheKey, content);
        } catch (e) {
          // Quota exceeded — try to clear oldest material entries
          try {
            const keys = Object.keys(localStorage).filter(k => k.startsWith("material:"));
            keys.slice(0, Math.max(1, Math.floor(keys.length / 2))).forEach(k => localStorage.removeItem(k));
            localStorage.setItem(cacheKey, content);
          } catch {}
        }
      }
    } catch (e) {
      console.error("Study material error:", e);
      toast({ title: "Failed to generate study material", variant: "destructive" });
    } finally {
      setMaterialLoading(false);
    }
  };


  const generateStudyMaterial = async (examIdForMaterial: string) => {
    setMaterialExamPicker(false);
    setMaterialExamId(examIdForMaterial);
    const activeTasks = tasks.filter((t) => !isSpecialDay(t.topic) && t.exam_id === examIdForMaterial);
    if (activeTasks.length === 0) return;
    setMaterialActiveTasks(activeTasks);

    setMaterialContent("");
    setMaterialLoading(true);
    setShowMaterial(true);
    setMaterialSaved(false);

    try {
      const topicsList = activeTasks.map((t) => t.topic);
      const subjectsList = activeTasks.map((t) => t.subject || "General");
      const subtopicsMapData: Record<string, string[]> = {};
      activeTasks.forEach((t) => {
        const info = subtopicMap[t.id];
        if (info?.subtopics?.length) {
          subtopicsMapData[t.topic] = info.subtopics;
        }
      });

      const medium = examMediums[examIdForMaterial] || "english";
      const examName = examNames[examIdForMaterial] || "Exam";

      const dbCached = await fetchCachedMaterial(examName, topicsList, subtopicsMapData, medium);
      if (dbCached) {
        setMaterialContent(dbCached);
        setMaterialLoading(false);
        return;
      }

      const resp = await fetch(MATERIAL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          topics: topicsList,
          subjects: subjectsList,
          subtopicsMap: subtopicsMapData,
          medium,
          examName,
        }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({ error: "Failed to generate study material" }));
        toast({ title: err.error || "Failed to generate material", variant: "destructive" });
        setMaterialLoading(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let content = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              content += delta;
              setMaterialContent(content);
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    } catch (e) {
      console.error("Study material error:", e);
      toast({ title: "Failed to generate study material", variant: "destructive" });
    } finally {
      setMaterialLoading(false);
    }
  };

  const saveMaterial = async () => {
    if (!user || !materialExamId || !materialContent || materialSaving) return;
    setMaterialSaving(true);
    const topicNames = materialActiveTasks.map(t => t.topic).join(", ");
    const { error } = await supabase.from("saved_topic_plans").insert({
      user_id: user.id,
      exam_id: materialExamId,
      topic: `Study Material: ${topicNames.slice(0, 100)}`,
      subject: materialActiveTasks[0]?.subject || "General",
      plan_content: materialContent,
    });
    if (error) {
      toast({ title: "Failed to save", variant: "destructive" });
    } else {
      setMaterialSaved(true);
      toast({ title: "Study material saved! 📌", description: "Find it in your saved plans" });
    }
    setMaterialSaving(false);
  };

  // Full screen study material view
  if (showMaterial) {
    return (
      <div className="fixed inset-0 z-[60] bg-background flex flex-col overscroll-contain">
        <div
          className="flex-shrink-0 bg-card/90 backdrop-blur-2xl border-b border-border/60 px-3 py-2.5 flex items-center justify-between gap-2 shadow-sm"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)' }}
        >
          <button
            onClick={() => setShowMaterial(false)}
            className="flex items-center gap-1 h-9 px-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted active:scale-95 transition-all"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" /> {t("Back", "वापस")}
          </button>
          <h2 className="text-[13px] font-display font-bold flex items-center gap-1.5 truncate">
            <BookOpen className="h-4 w-4 text-primary flex-shrink-0" />
            <span className="truncate">{t("Study Material", "अध्ययन सामग्री")}</span>
          </h2>
          <div className="flex items-center gap-1.5 min-w-[64px] justify-end">
            {materialContent && !materialLoading && (
              <Button
                size="sm"
                variant={materialSaved ? "secondary" : "default"}
                className="h-8 text-[11px] gap-1 px-2.5 rounded-lg"
                onClick={saveMaterial}
                disabled={materialSaved || materialSaving}
              >
                {materialSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : materialSaved ? <Check className="h-3 w-3" /> : <Save className="h-3 w-3" />}
                {materialSaved ? t("Saved", "सहेजा गया") : t("Save", "सहेजें")}
              </Button>
            )}
          </div>
        </div>

        {/* Topic chips with per-topic plan generation */}
        {materialActiveTasks.length > 0 && (
          <div className="flex-shrink-0 border-b border-border/60 bg-muted/40 px-3 py-2 overflow-x-auto scrollbar-hide">
            <div className="flex gap-2 min-w-max">
              {materialActiveTasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => generateTopicPlan(task)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 active:scale-95 text-primary text-[11px] font-semibold transition-all whitespace-nowrap"
                >
                  <Sparkles className="h-3 w-3" />
                  {task.topic.length > 30 ? task.topic.slice(0, 30) + "…" : task.topic}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          className="flex-1 overflow-y-auto overscroll-contain"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }}
        >
          <div className="max-w-3xl mx-auto px-5 pt-6">
            {materialLoading && !materialContent && (
              <div className="flex items-center justify-center py-24">
                <div className="text-center">
                  <div className="relative w-14 h-14 mx-auto mb-4">
                    <div className="absolute inset-0 rounded-full bg-primary/10 animate-pulse" />
                    <Loader2 className="absolute inset-0 m-auto h-8 w-8 animate-spin text-primary" />
                  </div>
                  <p className="text-sm font-semibold">{t("Loading detailed study material…", "विस्तृत अध्ययन सामग्री लोड हो रही है…")}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t("This may take a moment", "इसमें थोड़ा समय लग सकता है")}</p>
                </div>
              </div>
            )}
            {materialContent && (
              <div className="study-material-content prose prose-sm dark:prose-invert max-w-none
                prose-headings:font-display prose-headings:text-foreground
                prose-h2:text-lg prose-h2:mt-8 prose-h2:mb-3 prose-h2:border-b prose-h2:border-primary/20 prose-h2:pb-2
                prose-h3:text-base prose-h3:mt-5 prose-h3:mb-2 prose-h3:text-primary
                prose-h4:text-sm prose-h4:mt-3 prose-h4:mb-1 prose-h4:font-bold
                prose-p:text-foreground/80 prose-p:text-sm prose-p:leading-relaxed
                prose-li:text-foreground/80 prose-li:text-sm
                prose-strong:text-foreground prose-strong:font-bold
                prose-ul:my-2 prose-ol:my-2
                prose-blockquote:border-l-4 prose-blockquote:border-accent prose-blockquote:bg-accent/10 prose-blockquote:rounded-r-lg prose-blockquote:py-2 prose-blockquote:px-4 prose-blockquote:not-italic prose-blockquote:text-accent-foreground
                prose-table:border-collapse prose-table:w-full prose-table:text-xs
                prose-th:bg-primary/10 prose-th:text-foreground prose-th:font-bold prose-th:px-3 prose-th:py-2 prose-th:text-left prose-th:border prose-th:border-border
                prose-td:px-3 prose-td:py-2 prose-td:border prose-td:border-border prose-td:text-foreground/80
                prose-hr:border-border prose-hr:my-6
              ">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{normalizeMath(materialContent)}</ReactMarkdown>
              </div>
            )}
            {materialLoading && materialContent && (
              <div className="flex items-center gap-2 mt-4 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>{t("Loading more content…", "अधिक सामग्री लोड हो रही है…")}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }


  if (showMockTest && mockTestExamInfo) {
    const mockTopics = tasks.map((t) => t.topic);
    const mockSubjects = tasks.map((t) => t.subject || "General");
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24">
        <MockTest
          examId={mockTestExamInfo.examId}
          examName={mockTestExamInfo.examName}
          topics={mockTopics}
          subjects={mockSubjects}
          onBack={() => setShowMockTest(false)}
          onComplete={() => { setShowMockTest(false); fetchTodayTasks(); }}
        />
      </div>
    );
  }

  if (quizTask) {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24">
        <DailyQuiz
          task={quizTask}
          onComplete={handleQuizComplete}
          onBack={() => setQuizTask(null)}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">{t("Loading today's tasks...", "आज के कार्य लोड हो रहे हैं...")}</p>
        </div>
      </div>
    );
  }

  const activeTasks = tasks.filter((t) => !isRestDay(t.topic));
  const restDayTasks = tasks.filter((t) => isRestDay(t.topic));
  const completed = activeTasks.filter((t) => t.status === "completed").length;
  const percent = activeTasks.length > 0 ? Math.round((completed / activeTasks.length) * 100) : 0;

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <h1 className="text-2xl font-display font-black gradient-text">{t("Today's Progress", "आज की प्रगति")}</h1>

      {/* Progress summary */}
      <Card className="border-0 shadow-lg">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">{t("Today's Tasks", "आज के कार्य")}</span>
            <span className="text-sm font-bold text-primary">{completed}/{activeTasks.length}</span>
          </div>
          <Progress value={percent} className="h-3 mb-2" />
          {percent === 100 && activeTasks.length > 0 && (
            <div className="flex items-center gap-2 text-success text-sm font-medium mt-2">
              <Trophy className="h-4 w-4" /> {t("All tasks completed for today! 🎉", "आज के सभी कार्य पूरे! 🎉")}
            </div>
          )}
          {activeTasks.length > 0 && (
            <Button
              onClick={handleGenerateMaterial}
              variant="outline"
              size="sm"
              className="w-full mt-3 h-9 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {t("Generate Study Material for Today's Topics", "आज के टॉपिक के लिए अध्ययन सामग्री बनाएँ")}
            </Button>
          )}

          {/* Exam picker for study material */}
          <AnimatePresence>
            {materialExamPicker && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-2 space-y-1.5">
                  <p className="text-xs text-muted-foreground font-medium">{t("Choose exam:", "परीक्षा चुनें:")}</p>
                  {[...new Set(tasks.filter(t => !isSpecialDay(t.topic)).map(t => t.exam_id))].map(eid => (
                    <Button
                      key={eid}
                      variant="outline"
                      size="sm"
                      className="w-full h-9 text-xs justify-start gap-2"
                      onClick={() => generateStudyMaterial(eid)}
                    >
                      <BookOpen className="h-3.5 w-3.5 text-primary" />
                      {examNames[eid] || t("Exam", "परीक्षा")}
                    </Button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Focus Study Timer */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-display font-bold flex items-center gap-1.5 text-muted-foreground">
            <Timer className="h-3.5 w-3.5 text-primary" /> {t("Focus Study Timer", "फोकस अध्ययन टाइमर")}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowTimer(!showTimer)}
            className="h-7 px-2 text-xs gap-1 text-primary"
            id="btn-toggle-today-timer"
          >
            {showTimer ? t("Hide Timer", "टाइमर छिपाएँ") : t("Open Timer", "टाइमर खोलें")}
          </Button>
        </div>

        {showTimer && (
          <div id="today-focus-timer">
            <StudyTimer
              examId={tasks[0]?.exam_id}
              examName={tasks[0] ? examNames[tasks[0].exam_id] : undefined}
              topic={timerTopic}
              availableTasks={tasks}
              onStartQuiz={(quizTopic) => {
                const found = tasks.find((t) => t.topic === quizTopic);
                if (found) setQuizTask(found);
              }}
            />
          </div>
        )}
      </div>

      {tasks.length === 0 ? (
        <Card className="border-0 shadow-lg">
          <CardContent className="p-8 text-center">
            <p className="text-4xl mb-2">🎉</p>
            <p className="text-muted-foreground">{t("No tasks scheduled for today!", "आज के लिए कोई कार्य निर्धारित नहीं!")}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("Enjoy your rest day or review past topics.", "आराम के दिन का आनंद लें या पुराने टॉपिक का पुनरीक्षण करें।")}</p>
          </CardContent>
        </Card>
      ) : (
        tasks.map((task, i) => {
          const info = subtopicMap[task.id];
          const isExpanded = expandedTasks.has(task.id);
          const hasDetails = info && info.subtopics.length > 0;
          const special = isSpecialDay(task.topic);
          const rest = isRestDay(task.topic);

          return (
            <motion.div key={task.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
              <Card className={cn(
                "border-0 shadow-lg overflow-hidden",
                rest ? "bg-[hsl(var(--rest-day)/0.12)] border-l-4 border-l-[hsl(var(--rest-day))]" : "",
                task.is_pending_redo && !rest ? "ring-2 ring-accent" : ""
              )}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {rest ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[hsl(var(--rest-day)/0.2)] text-[hsl(var(--rest-day))]">
                            😴 {t("Rest Day", "विश्राम दिन")}
                          </span>
                        ) : (
                          <>
                            {(() => {
                              const diff = getDifficulty(task);
                              return (
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${diff.color}`}>
                                  {diff.label}
                                </span>
                              );
                            })()}
                            {task.is_pending_redo && (
                              <span className="text-[10px] bg-accent/20 text-accent-foreground px-2 py-0.5 rounded-full font-bold">🔄 {t("Redo", "फिर से")}</span>
                            )}
                          </>
                        )}
                        {task.subject && !rest && (
                          <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">{task.subject}</span>
                        )}
                        {examNames[task.exam_id] && !rest && (
                          <span className="text-[10px] bg-secondary/10 text-secondary px-2 py-0.5 rounded-full font-bold">{examNames[task.exam_id]}</span>
                        )}
                        {/* Topic Confidence Badge */}
                        {(() => {
                          if (!user || rest) return null;
                          const conf = studyDataService.getTopicConfidence(user.id, task.topic);
                          if (!conf) return null;
                          return (
                            <span
                              className={cn(
                                "text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 border",
                                conf.rating >= 4
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : conf.rating === 3
                                  ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                              )}
                              title={`Confidence: ${conf.rating}/5 (${conf.level})`}
                            >
                              <Star className="h-2.5 w-2.5 fill-current" />
                              {conf.rating}/5
                            </span>
                          );
                        })()}
                      </div>
                      <p
                        className={cn(
                          "font-medium text-sm leading-snug",
                          rest ? "text-[hsl(var(--rest-day))]" : "",
                          !rest ? "cursor-pointer hover:text-primary transition-colors" : ""
                        )}
                        onClick={() => !rest && generateTopicPlan(task)}
                      >
                        {rest ? t("🌿 Rest Day — Recharge & Relax", "🌿 विश्राम दिन — रिचार्ज और आराम") : task.topic}
                      </p>
                      {rest && (
                        <p className="text-[11px] text-muted-foreground mt-0.5 italic">{t("Take a break. You deserve it! 💤", "ब्रेक लें। आप इसके हकदार हैं! 💤")}</p>
                      )}
                      {!rest && (
                        <>
                          <BookmarkButton examId={task.exam_id} subject={task.subject || "General"} topic={task.topic} />
                          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[10px] gap-1 border-primary/40 text-primary"
                              onClick={() => generateTopicPlan(task)}
                            >
                              <Sparkles className="h-3 w-3" /> {t("Study Plan", "अध्ययन योजना")}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[10px] gap-1 border-primary/60 text-foreground bg-background hover:bg-primary/10 dark:bg-background/60"
                              onClick={() => generateStudyMaterialForTask(task)}
                            >
                              <BookOpen className="h-3 w-3 text-primary" /> {t("Material", "सामग्री")}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[10px] gap-1 border-border text-foreground hover:text-primary hover:border-primary/40"
                              onClick={() => {
                                setTimerTopic(task.topic);
                                setShowTimer(true);
                                document.getElementById("today-focus-timer")?.scrollIntoView({ behavior: "smooth" });
                              }}
                              title={t("Study with Focus Timer", "फोकस टाइमर के साथ अध्ययन करें")}
                            >
                              <Timer className="h-3 w-3 text-primary" /> {t("Timer", "टाइमर")}
                            </Button>
                          </div>
                        </>
                      )}
                      {task.quiz_score !== null && !rest && (
                        <p className="text-xs text-muted-foreground mt-0.5">{t("Quiz", "क्विज़")}: {task.quiz_score}%</p>
                      )}
                    </div>
                    <div className="flex-shrink-0">
                      {rest ? (
                        <span className="text-lg">☕</span>
                      ) : task.status === "completed" ? (
                        <div className="flex items-center gap-1 text-success">
                          <CheckCircle2 className="h-5 w-5" />
                          <span className="text-xs font-bold">{task.quiz_score !== null ? `${task.quiz_score}%` : t("Done", "हो गया")}</span>
                        </div>
                      ) : task.status === "failed" ? (
                        canRetry(task) ? (
                          <Button size="sm" variant="outline" className="h-9 text-xs border-accent" onClick={() => setQuizTask(task)}>
                            <RefreshCw className="h-3.5 w-3.5 mr-1" /> {t("Retry", "पुनः प्रयास")}
                          </Button>
                        ) : (
                          <div className="text-center space-y-0.5">
                            <div className="flex items-center gap-1 text-destructive">
                              <XCircle className="h-4 w-4" />
                              <span className="text-xs font-bold">{task.quiz_score}%</span>
                            </div>
                            {getRetryTimeLeft(task) && (
                              <div className="flex items-center gap-1 bg-destructive/10 text-destructive rounded-md px-1.5 py-0.5">
                                <Clock className="h-3 w-3" />
                                <span className="text-[10px] font-semibold">{t("Retry in", "पुनः प्रयास")} {getRetryTimeLeft(task)}</span>
                              </div>
                            )}
                          </div>
                        )
                      ) : (
                        <Button size="sm" className="h-9 text-xs gradient-primary" onClick={() => handleMarkCompleted(task)}>
                          <BookCheck className="h-3.5 w-3.5 mr-1" /> {t("Mark Done", "पूरा करें")}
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
                      <span className="font-medium">{t("What to study", "क्या पढ़ना है")}</span>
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
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{t("Topics to cover", "कवर करने योग्य टॉपिक")}</p>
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

      {/* Missed tasks section */}
      {missedTasks.length > 0 && (
        <Card className="border-0 shadow-lg border-l-4 border-l-accent">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="h-4 w-4 text-accent" />
              <h3 className="text-sm font-display font-bold">{t("Missed Topics", "छूटे हुए टॉपिक")}</h3>
              <span className="text-[10px] bg-accent/15 text-accent px-2 py-0.5 rounded-full font-bold">{missedTasks.length}</span>
            </div>
            <div className="space-y-2">
              {(showAllMissed ? missedTasks : missedTasks.slice(0, 5)).map((task) => (
                <div key={task.id} className="bg-muted/50 rounded-lg p-2.5 space-y-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium">{task.topic}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {format(new Date(task.task_date + "T00:00:00"), "MMM d")}
                      {examNames[task.exam_id] && ` · ${examNames[task.exam_id]}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[10px] gap-1 border-primary/40 text-primary"
                      onClick={() => generateTopicPlan(task)}
                    >
                      <Sparkles className="h-3 w-3" /> {t("Study Plan", "अध्ययन योजना")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[10px] gap-1 border-primary/60 text-foreground bg-background hover:bg-primary/10 dark:bg-background/60"
                      onClick={() => generateStudyMaterialForTask(task)}
                    >
                      <BookOpen className="h-3 w-3 text-primary" /> {t("Material", "सामग्री")}
                    </Button>
                    <Button
                      size="sm"
                      className="h-7 text-[10px] gap-1 gradient-primary"
                      onClick={() => handleMarkCompleted(task)}
                    >
                      <BookCheck className="h-3 w-3" /> {t("Mark Done", "पूरा करें")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[10px] gap-1 border-accent/40"
                      onClick={() => rescheduleTask(task)}
                      disabled={reschedulingIds.has(task.id)}
                    >
                      {reschedulingIds.has(task.id) ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      {t("Reschedule", "पुनर्निर्धारण")}
                    </Button>
                  </div>
                </div>
              ))}
              {missedTasks.length > 5 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full h-8 text-[11px] text-accent font-semibold"
                  onClick={() => setShowAllMissed((v) => !v)}
                >
                  {showAllMissed
                    ? t("Show less", "कम दिखाएँ")
                    : `${t("Show all", "सभी देखें")} ${missedTasks.length} ${t("missed topics", "छूटे हुए टॉपिक")}`}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bonus: study upcoming topics early */}
      {upcomingTasks.length > 0 && (
        <Card className="border-0 shadow-lg border-l-4 border-l-primary">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-display font-bold">{t("Got extra time? Study ahead", "अतिरिक्त समय है? आगे की पढ़ाई करें")}</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">
              {t("Finish today early? Get a head start on upcoming topics.", "आज जल्दी ख़त्म कर लिया? आगामी टॉपिक की शुरुआत करें।")}
            </p>
            <div className="space-y-2">
              {upcomingTasks.slice(0, 5).map((task) => (
                <div key={task.id} className="bg-muted/50 rounded-lg p-2.5 space-y-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium">{task.topic}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {format(new Date(task.task_date + "T00:00:00"), "MMM d")}
                      {task.subject && ` · ${task.subject}`}
                      {examNames[task.exam_id] && ` · ${examNames[task.exam_id]}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[10px] gap-1 border-primary/40 text-primary"
                      onClick={() => generateTopicPlan(task)}
                    >
                      <Sparkles className="h-3 w-3" /> {t("Study Plan", "अध्ययन योजना")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[10px] gap-1 border-primary/60 text-foreground bg-background hover:bg-primary/10 dark:bg-background/60"
                      onClick={() => generateStudyMaterialForTask(task)}
                    >
                      <BookOpen className="h-3 w-3 text-primary" /> {t("Material", "सामग्री")}
                    </Button>
                    <Button
                      size="sm"
                      className="h-7 text-[10px] gap-1 gradient-primary"
                      onClick={() => handleMarkCompleted(task)}
                    >
                      <BookCheck className="h-3 w-3" /> {t("Mark Done", "पूरा करें")}
                    </Button>
                  </div>
                </div>
              ))}
              {upcomingTasks.length > 5 && (
                <p className="text-[10px] text-muted-foreground text-center">+{upcomingTasks.length - 5} {t("more upcoming topics", "और आगामी टॉपिक")}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}


      <Sheet open={planOpen} onOpenChange={setPlanOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl overflow-hidden flex flex-col">
          <SheetHeader className="flex-shrink-0 pb-2 border-b border-border">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-base font-display flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" />
                {t("Study Plan", "अध्ययन योजना")}
              </SheetTitle>
              {planContent && !planLoading && (
                <Button
                  size="sm"
                  variant={planSaved ? "secondary" : "default"}
                  className="h-8 text-xs gap-1.5"
                  onClick={savePlan}
                  disabled={planSaved || planSaving}
                >
                  {planSaving ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : planSaved ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Save className="h-3 w-3" />
                  )}
                  {planSaved ? t("Saved", "सहेजा गया") : t("Save", "सहेजें")}
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground text-left">{planTopic}</p>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto py-4">
            {planLoading && !planContent && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">{t("Loading your study plan...", "आपकी अध्ययन योजना लोड हो रही है...")}</p>
                </div>
              </div>
            )}
            {planContent && (
              <div className="study-plan-content prose prose-sm dark:prose-invert max-w-none
                prose-headings:font-display prose-headings:text-foreground
                prose-h2:text-base prose-h2:mt-6 prose-h2:mb-2 prose-h2:border-b prose-h2:border-primary/20 prose-h2:pb-2
                prose-h3:text-sm prose-h3:mt-4 prose-h3:mb-1.5 prose-h3:text-primary
                prose-h4:text-sm prose-h4:mt-3 prose-h4:mb-1 prose-h4:font-bold
                prose-p:text-foreground/80 prose-p:text-sm prose-p:leading-relaxed
                prose-li:text-foreground/80 prose-li:text-sm
                prose-strong:text-foreground
                prose-ul:my-1.5 prose-ol:my-1.5
                prose-blockquote:not-italic prose-blockquote:text-accent-foreground
                prose-table:border-collapse prose-table:w-full prose-table:text-xs
                prose-th:bg-primary/10 prose-th:text-foreground prose-th:font-bold prose-th:px-3 prose-th:py-2 prose-th:text-left prose-th:border prose-th:border-border
                prose-td:px-3 prose-td:py-2 prose-td:border prose-td:border-border prose-td:text-foreground/80
              ">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{normalizeMath(planContent)}</ReactMarkdown>
              </div>
            )}
            {planLoading && planContent && (
              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>{t("Loading...", "लोड हो रहा है...")}</span>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default TodayProgress;
