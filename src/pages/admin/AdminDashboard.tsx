import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BookOpen, ClipboardList, Trophy, Loader2 } from "lucide-react";

const AdminDashboard = () => {
  const [stats, setStats] = useState({ users: 0, exams: 0, tasks: 0, quizzes: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [profiles, exams, tasks, quizzes] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("exams").select("*", { count: "exact", head: true }),
        supabase.from("daily_tasks").select("*", { count: "exact", head: true }),
        supabase.from("quiz_results").select("*", { count: "exact", head: true }),
      ]);
      setStats({
        users: profiles.count || 0,
        exams: exams.count || 0,
        tasks: tasks.count || 0,
        quizzes: quizzes.count || 0,
      });
      setLoading(false);
    };
    fetchStats();
  }, []);

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const cards = [
    { label: "Total Users", value: stats.users, icon: Users, color: "text-primary" },
    { label: "Total Exams", value: stats.exams, icon: BookOpen, color: "text-secondary" },
    { label: "Total Tasks", value: stats.tasks, icon: ClipboardList, color: "text-accent" },
    { label: "Quiz Attempts", value: stats.quizzes, icon: Trophy, color: "text-success" },
  ];

  return (
    <div>
      <h2 className="text-xl font-display font-bold mb-4">Overview</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Card key={card.label} className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <card.icon className={cn("h-5 w-5", card.color)} />
              </div>
              <p className="text-2xl font-display font-black">{card.value.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">{card.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// Need cn import
import { cn } from "@/lib/utils";

export default AdminDashboard;
