import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { studyDataService } from "@/services/studyDataService";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingDown, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

interface WeakTopic {
  topic: string;
  subject: string;
  avgScore: number;
}

const WeakTopicsWidget = ({ examId }: { examId: string }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);

  useEffect(() => {
    if (!user || !examId) return;
    const fetch = async () => {
      try {
        const [tasks, quizzesRes] = await Promise.all([
          studyDataService.getTasks(user.id, examId),
          Promise.resolve(supabase.from("quiz_results").select("task_id, score, total")
            .eq("user_id", user.id)).catch(() => ({ data: [] })),
        ]);
        if (!tasks || !tasks.length) return;
        const quizzes = (quizzesRes as any)?.data || [];

      const taskIds = new Set(tasks.map(t => t.id));
      const relevantQuizzes = (quizzes || []).filter(q => taskIds.has(q.task_id));

      const map = new Map<string, { topic: string; subject: string; scores: number[] }>();
      tasks.forEach(t => {
        const key = `${t.subject || "General"}::${t.topic}`;
        if (!map.has(key)) map.set(key, { topic: t.topic, subject: t.subject || "General", scores: [] });
        if (t.quiz_score !== null) map.get(key)!.scores.push(t.quiz_score);
      });
      relevantQuizzes.forEach(q => {
        const task = tasks.find(t => t.id === q.task_id);
        if (task) {
          const key = `${task.subject || "General"}::${task.topic}`;
          map.get(key)?.scores.push((q.score / q.total) * 100);
        }
      });

      const weak: WeakTopic[] = [];
      map.forEach(v => {
        const avg = v.scores.length > 0 ? Math.round(v.scores.reduce((a, b) => a + b, 0) / v.scores.length) : -1;
        if (avg >= 0 && avg < 50) weak.push({ topic: v.topic, subject: v.subject, avgScore: avg });
      });

      // Factor in low confidence ratings from study sessions
      const confidences = studyDataService.getAllTopicConfidences(user.id);
      Object.values(confidences).forEach(conf => {
        if (conf.rating <= 2) {
          const alreadyAdded = weak.some(w => w.topic.toLowerCase() === conf.topic.toLowerCase());
          if (!alreadyAdded) {
            const matchTask = tasks.find(t => t.topic.toLowerCase() === conf.topic.toLowerCase());
            weak.push({
              topic: conf.topic,
              subject: conf.subject || matchTask?.subject || "General",
              avgScore: Math.round((conf.rating / 5) * 100),
            });
          }
        }
      });

      setWeakTopics(weak.sort((a, b) => a.avgScore - b.avgScore).slice(0, 5));
      } catch (e) {
        console.warn("WeakTopicsWidget fetch error:", e);
      }
    };
    fetch();
  }, [user, examId]);

  if (weakTopics.length === 0) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="border border-destructive/20 shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <h3 className="text-xs font-display font-bold">Weak Topics</h3>
            </div>
            <button onClick={() => navigate("/stats")} className="text-[10px] text-primary font-semibold flex items-center gap-0.5 hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="space-y-1.5">
            {weakTopics.map((t, i) => (
              <div key={i} className="flex items-center justify-between bg-destructive/5 rounded-lg px-2.5 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold truncate">{t.topic}</p>
                  <p className="text-[9px] text-muted-foreground">{t.subject}</p>
                </div>
                <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 text-[10px] flex-shrink-0">
                  <TrendingDown className="h-2.5 w-2.5 mr-0.5" />{t.avgScore}%
                </Badge>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">💡 Focus extra revision on these topics</p>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default WeakTopicsWidget;
