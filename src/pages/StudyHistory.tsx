import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { studyDataService } from "@/services/studyDataService";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import {
  History,
  Loader2,
  BookOpen,
  Search,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Save,
  Check,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { normalizeMath } from "@/lib/normalizeMath";
import { cn } from "@/lib/utils";
import { fetchCachedMaterial } from "@/lib/materialCache";

interface CompletedTask {
  id: string;
  exam_id: string;
  task_date: string;
  topic: string;
  subject: string | null;
  quiz_score: number | null;
}

const MATERIAL_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-study-material`;

const StudyHistory = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();

  const [tasks, setTasks] = useState<CompletedTask[]>([]);
  const [examNames, setExamNames] = useState<Record<string, string>>({});
  const [examMediums, setExamMediums] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState<string>("all");

  // Material viewer
  const [activeTask, setActiveTask] = useState<CompletedTask | null>(null);
  const [materialContent, setMaterialContent] = useState("");
  const [materialLoading, setMaterialLoading] = useState(false);
  const [materialSaving, setMaterialSaving] = useState(false);
  const [materialSaved, setMaterialSaved] = useState(false);

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchHistory = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const allTasks = await studyDataService.getAllUserTasks(user.id);
      const list = allTasks
        .filter((t) => t.status === "completed")
        .sort((a, b) => b.task_date.localeCompare(a.task_date)) as unknown as CompletedTask[];

      setTasks(list);

      const examIds = [...new Set(list.map((x) => x.exam_id))];
      if (examIds.length) {
        const exams = await studyDataService.getExams(user.id);
        const names: Record<string, string> = {};
        const mediums: Record<string, string> = {};
        exams.forEach((e: any) => {
          names[e.id] = e.exam_name;
          mediums[e.id] = e.medium || "english";
        });
        setExamNames(names);
        setExamMediums(mediums);
      }
    } catch (e) {
      console.warn("fetchHistory error:", e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((x) => {
      if (examFilter !== "all" && x.exam_id !== examFilter) return false;
      if (!q) return true;
      return (
        x.topic.toLowerCase().includes(q) ||
        (x.subject || "").toLowerCase().includes(q)
      );
    });
  }, [tasks, search, examFilter]);

  const grouped = useMemo(() => {
    const map: Record<string, CompletedTask[]> = {};
    filtered.forEach((x) => {
      const key = format(parseISO(x.task_date), "MMMM yyyy");
      if (!map[key]) map[key] = [];
      map[key].push(x);
    });
    return Object.entries(map);
  }, [filtered]);

  const cacheKey = (task: CompletedTask) =>
    `material:${user?.id || "anon"}:${task.exam_id}:${task.id}:${examMediums[task.exam_id] || "english"}`;

  const openMaterial = async (task: CompletedTask) => {
    setActiveTask(task);
    setMaterialSaved(false);
    setMaterialContent("");

    // 1. Local cache (shared with Today's Progress)
    try {
      const cached = localStorage.getItem(cacheKey(task));
      if (cached && cached.length > 50) {
        setMaterialContent(cached);
        return;
      }
    } catch {}

    setMaterialLoading(true);

    // 2. Previously saved material in the library
    const { data: saved } = await supabase
      .from("saved_topic_plans")
      .select("plan_content")
      .eq("user_id", user!.id)
      .eq("topic", `Study Material: ${task.topic.slice(0, 100)}`)
      .order("created_at", { ascending: false })
      .limit(1);

    if (saved && saved.length && saved[0].plan_content) {
      setMaterialContent(saved[0].plan_content);
      setMaterialSaved(true);
      setMaterialLoading(false);
      try { localStorage.setItem(cacheKey(task), saved[0].plan_content); } catch {}
      return;
    }

    // 3. Shared AI cache in the database (free — no AI call)
    const dbCached = await fetchCachedMaterial(
      examNames[task.exam_id] || "Exam",
      [task.topic],
      {},
      examMediums[task.exam_id] || "english"
    );
    if (dbCached) {
      setMaterialContent(dbCached);
      setMaterialLoading(false);
      try { localStorage.setItem(cacheKey(task), dbCached); } catch {}
      return;
    }

    // 4. Generate fresh
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMaterialLoading(false);
      toast({
        title: t("You're offline", "आप ऑफ़लाइन हैं"),
        description: t(
          "This topic's material isn't saved yet. Connect to the internet to generate it.",
          "इस टॉपिक की सामग्री अभी सहेजी नहीं गई है। बनाने के लिए इंटरनेट से जुड़ें।"
        ),
        variant: "destructive",
      });
      return;
    }

    try {
      const resp = await fetch(MATERIAL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          topics: [task.topic],
          subjects: [task.subject || "General"],
          subtopicsMap: {},
          medium: examMediums[task.exam_id] || "english",
          examName: examNames[task.exam_id] || "Exam",
        }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({ error: "" }));
        toast({
          title: err.error || t("Failed to generate material", "सामग्री बनाने में विफल"),
          variant: "destructive",
        });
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
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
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
      if (content.length > 50) {
        try { localStorage.setItem(cacheKey(task), content); } catch {}
      }
    } catch (e) {
      console.error("history material error", e);
      toast({ title: t("Failed to generate material", "सामग्री बनाने में विफल"), variant: "destructive" });
    } finally {
      setMaterialLoading(false);
    }
  };

  const saveMaterial = async () => {
    if (!user || !activeTask || !materialContent || materialSaving || materialSaved) return;
    setMaterialSaving(true);
    const { error } = await supabase.from("saved_topic_plans").insert({
      user_id: user.id,
      exam_id: activeTask.exam_id,
      topic: `Study Material: ${activeTask.topic.slice(0, 100)}`,
      subject: activeTask.subject || "General",
      plan_content: materialContent,
    });
    if (error) {
      toast({ title: t("Failed to save", "सहेजने में विफल"), variant: "destructive" });
    } else {
      setMaterialSaved(true);
      toast({ title: t("Saved to your library 📌", "आपकी लाइब्रेरी में सहेजा गया 📌") });
    }
    setMaterialSaving(false);
  };

  // ---------- Full screen material view ----------
  if (activeTask) {
    return (
      <div className="fixed inset-0 z-[60] bg-background flex flex-col overscroll-contain">
        <div
          className="flex-shrink-0 bg-card/90 backdrop-blur-2xl border-b border-border/60 px-3 py-2.5 flex items-center justify-between gap-2 shadow-sm"
          style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 0.5rem)" }}
        >
          <button
            onClick={() => setActiveTask(null)}
            className="flex items-center gap-1 h-9 px-2.5 rounded-xl text-sm font-semibold hover:bg-muted active:scale-95 transition-all"
          >
            <ArrowLeft className="h-4 w-4" /> {t("Back", "वापस")}
          </button>
          <h2 className="text-[13px] font-display font-bold flex items-center gap-1.5 truncate">
            <BookOpen className="h-4 w-4 text-primary flex-shrink-0" />
            <span className="truncate">{activeTask.topic}</span>
          </h2>
          <div className="min-w-[64px] flex justify-end">
            {materialContent && !materialLoading && (
              <Button
                size="sm"
                variant={materialSaved ? "secondary" : "default"}
                className="h-9 rounded-xl text-xs"
                onClick={saveMaterial}
                disabled={materialSaving || materialSaved}
              >
                {materialSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : materialSaved ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
              </Button>
            )}
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto px-4 py-4"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 2rem)" }}
        >
          {materialLoading && !materialContent ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                {t("Preparing your revision material…", "आपकी रिवीज़न सामग्री तैयार हो रही है…")}
              </p>
            </div>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none
              prose-headings:font-display prose-headings:text-foreground
              prose-p:text-foreground/85 prose-li:text-foreground/85
              prose-strong:text-foreground">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex]}
              >
                {normalizeMath(materialContent)}
              </ReactMarkdown>
              {materialLoading && (
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" /> {t("Generating…", "बन रहा है…")}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------- List view ----------
  const examOptions = Object.entries(examNames);

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <div className="flex items-center gap-2">
        <History className="h-5 w-5 text-primary" />
        <h1 className="text-2xl font-display font-black gradient-text">
          {t("Study History", "अध्ययन इतिहास")}
        </h1>
      </div>
      <p className="text-sm text-muted-foreground -mt-2">
        {t(
          "Every topic you've completed, with its study material — perfect for exam-time revision.",
          "आपके द्वारा पूरे किए गए सभी टॉपिक, उनकी अध्ययन सामग्री के साथ — परीक्षा के समय रिवीज़न के लिए।"
        )}
      </p>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("Search topic or subject…", "टॉपिक या विषय खोजें…")}
          className="pl-9 rounded-xl"
        />
      </div>

      {examOptions.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setExamFilter("all")}
            className={cn(
              "text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-colors",
              examFilter === "all" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}
          >
            {t("All exams", "सभी परीक्षाएँ")}
          </button>
          {examOptions.map(([id, name]) => (
            <button
              key={id}
              onClick={() => setExamFilter(id)}
              className={cn(
                "text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-colors",
                examFilter === id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-8 text-center">
            <History className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-60" />
            <p className="text-sm text-muted-foreground">
              {tasks.length === 0
                ? t(
                    "No completed topics yet. Finish a topic from Today's Progress and it will appear here.",
                    "अभी कोई पूरा किया गया टॉपिक नहीं। आज की प्रगति से कोई टॉपिक पूरा करें, वह यहाँ दिखेगा।"
                  )
                : t("No topics match your search.", "आपकी खोज से कोई टॉपिक मेल नहीं खाता।")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
            {filtered.length} {t("topics completed", "टॉपिक पूरे")}
          </div>
          {grouped.map(([month, items]) => (
            <div key={month} className="space-y-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                {month} · {items.length}
              </p>
              {items.map((task, i) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.03, 0.3) }}
                >
                  <Card className="border-0 shadow-sm">
                    <CardContent className="p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{task.topic}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {task.subject && (
                            <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">
                              {task.subject}
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground">
                            {format(parseISO(task.task_date), "d MMM yyyy")}
                          </span>
                          {task.quiz_score !== null && (
                            <span className="text-[10px] font-bold text-success">
                              {t("Quiz", "क्विज़")} {task.quiz_score}%
                            </span>
                          )}
                          {examOptions.length > 1 && examNames[task.exam_id] && (
                            <span className="text-[10px] text-muted-foreground truncate">
                              · {examNames[task.exam_id]}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-9 rounded-xl text-xs gap-1.5 flex-shrink-0"
                        onClick={() => openMaterial(task)}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        {t("Revise", "रिवाइज़")}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  );
};

export default StudyHistory;
