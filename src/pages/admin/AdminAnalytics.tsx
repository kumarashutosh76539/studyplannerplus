import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { format, subDays } from "date-fns";

const AdminAnalytics = () => {
  const [data, setData] = useState<{
    recentSignups: number;
    activeExams: number;
    completedTasks: number;
    avgQuizScore: number;
    popularExams: { exam_name: string; count: number }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const weekAgo = subDays(new Date(), 7).toISOString();

      const [profilesRes, examsRes, tasksRes, quizzesRes] = await Promise.all([
        supabase.from("profiles").select("created_at").gte("created_at", weekAgo),
        supabase.from("exams").select("exam_name, status"),
        supabase.from("daily_tasks").select("status").eq("status", "completed"),
        supabase.from("quiz_results").select("score, total"),
      ]);

      const examsData = examsRes.data || [];
      const examCounts: Record<string, number> = {};
      examsData.forEach((e) => {
        examCounts[e.exam_name] = (examCounts[e.exam_name] || 0) + 1;
      });
      const popularExams = Object.entries(examCounts)
        .map(([exam_name, count]) => ({ exam_name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      const quizData = quizzesRes.data || [];
      const avgScore = quizData.length > 0
        ? Math.round(quizData.reduce((s, q) => s + (q.score / q.total) * 100, 0) / quizData.length)
        : 0;

      setData({
        recentSignups: profilesRes.data?.length || 0,
        activeExams: examsData.filter((e) => e.status === "active" || e.status === "generating").length,
        completedTasks: tasksRes.data?.length || 0,
        avgQuizScore: avgScore,
        popularExams,
      });
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!data) return null;

  return (
    <div>
      <h2 className="text-xl font-display font-bold mb-4">Analytics</h2>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "New Users (7d)", value: data.recentSignups },
          { label: "Active Exams", value: data.activeExams },
          { label: "Tasks Completed", value: data.completedTasks.toLocaleString() },
          { label: "Avg Quiz Score", value: `${data.avgQuizScore}%` },
        ].map((s) => (
          <Card key={s.label} className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-2xl font-display font-black">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <h3 className="font-display font-bold text-sm mb-3">Popular Exams</h3>
          {data.popularExams.length === 0 ? (
            <p className="text-sm text-muted-foreground">No exam data yet</p>
          ) : (
            <div className="space-y-2">
              {data.popularExams.map((e, i) => (
                <div key={e.exam_name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-5">{i + 1}.</span>
                    <span className="text-sm font-medium">{e.exam_name}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{e.count} users</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminAnalytics;
