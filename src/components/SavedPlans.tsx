import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Sparkles, Trash2, Loader2, BookOpen } from "lucide-react";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { normalizeMath } from "@/lib/normalizeMath";

interface SavedPlan {
  id: string;
  topic: string;
  subject: string | null;
  plan_content: string;
  created_at: string;
}

const SavedPlans = ({ filterPrefix }: { filterPrefix?: string }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewPlan, setViewPlan] = useState<SavedPlan | null>(null);

  useEffect(() => { fetchPlans(); }, [user]);

  const fetchPlans = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("saved_topic_plans" as any)
      .select("id, topic, subject, plan_content, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }) as { data: SavedPlan[] | null };
    let filtered = (data || []) as SavedPlan[];
    if (filterPrefix) {
      if (filterPrefix.startsWith("!")) {
        const prefix = filterPrefix.slice(1);
        filtered = filtered.filter(p => !p.topic.startsWith(prefix));
      } else {
        filtered = filtered.filter(p => p.topic.startsWith(filterPrefix));
      }
    }
    setPlans(filtered);
    setLoading(false);
  };

  const deletePlan = async (id: string) => {
    await supabase.from("saved_topic_plans" as any).delete().eq("id", id);
    setPlans((prev) => prev.filter((p) => p.id !== id));
    toast({ title: "Plan deleted" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <Card className="border-0 shadow-lg">
        <CardContent className="p-8 text-center">
          <Sparkles className="h-10 w-10 text-accent mx-auto mb-3 opacity-50" />
          <p className="text-muted-foreground font-medium">No saved study plans yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Generate a study plan from Today's Progress and save it here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {plans.map((plan, i) => (
          <motion.div key={plan.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => setViewPlan(plan)}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="font-medium text-sm text-foreground hover:text-primary transition-colors">
                      {plan.topic}
                    </p>
                    {plan.subject && (
                      <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold inline-block mt-1">
                        {plan.subject}
                      </span>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Saved {format(new Date(plan.created_at), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                  </button>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewPlan(plan)}>
                      <BookOpen className="h-4 w-4 text-primary" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deletePlan(plan.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Sheet open={!!viewPlan} onOpenChange={(open) => !open && setViewPlan(null)}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl overflow-hidden flex flex-col">
          <SheetHeader className="flex-shrink-0 pb-2 border-b border-border">
            <SheetTitle className="text-base font-display flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              {viewPlan?.topic}
            </SheetTitle>
            {viewPlan?.subject && (
              <p className="text-xs text-muted-foreground text-left">{viewPlan.subject}</p>
            )}
          </SheetHeader>
          <div className="flex-1 overflow-y-auto py-4">
            {viewPlan && (
              <div className="prose prose-sm dark:prose-invert max-w-none
                prose-headings:font-display prose-headings:text-foreground
                prose-h2:text-base prose-h2:mt-4 prose-h2:mb-2
                prose-h3:text-sm prose-h3:mt-3 prose-h3:mb-1
                prose-p:text-foreground/80 prose-p:text-sm prose-p:leading-relaxed
                prose-li:text-foreground/80 prose-li:text-sm
                prose-strong:text-foreground
                prose-ul:my-1 prose-ol:my-1
              ">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{normalizeMath(viewPlan.plan_content)}</ReactMarkdown>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default SavedPlans;
