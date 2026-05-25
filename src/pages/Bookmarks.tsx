import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Bookmark, Trash2, Loader2, BookOpen, Sparkles } from "lucide-react";
import SavedPlans from "@/components/SavedPlans";

interface BookmarkedTopic {
  id: string;
  exam_id: string;
  subject: string;
  topic: string;
  note: string | null;
  created_at: string;
  exam_name?: string;
}

const Bookmarks = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [bookmarks, setBookmarks] = useState<BookmarkedTopic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchBookmarks(); }, [user]);

  const fetchBookmarks = async () => {
    if (!user) return;
    const { data: bm } = await supabase
      .from("bookmarked_topics")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (bm && bm.length > 0) {
      const examIds = [...new Set((bm as any[]).map((b) => b.exam_id))];
      const { data: exams } = await supabase
        .from("exams")
        .select("id, exam_name")
        .in("id", examIds);
      
      const examMap = new Map((exams || []).map((e) => [e.id, e.exam_name]));
      setBookmarks((bm as any[]).map((b) => ({ ...b, exam_name: examMap.get(b.exam_id) || t("Unknown", "अज्ञात") })));
    } else {
      setBookmarks([]);
    }
    setLoading(false);
  };

  const handleRemove = async (id: string) => {
    await supabase.from("bookmarked_topics").delete().eq("id", id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
    toast({ title: t("Bookmark removed", "बुकमार्क हटा दिया गया") });
  };

  const grouped = bookmarks.reduce<Record<string, BookmarkedTopic[]>>((acc, b) => {
    const key = `${b.exam_name} → ${b.subject}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(b);
    return acc;
  }, {});

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <div className="flex items-center gap-2">
        <Bookmark className="h-5 w-5 text-accent" />
        <h1 className="text-2xl font-display font-black gradient-text">{t("Saved Items", "सहेजे गए आइटम")}</h1>
      </div>

      <Tabs defaultValue="bookmarks">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="bookmarks" className="text-xs gap-1.5">
            <Bookmark className="h-3.5 w-3.5" /> {t("Bookmarks", "बुकमार्क")}
          </TabsTrigger>
          <TabsTrigger value="materials" className="text-xs gap-1.5">
            <BookOpen className="h-3.5 w-3.5" /> {t("Materials", "सामग्री")}
          </TabsTrigger>
          <TabsTrigger value="plans" className="text-xs gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> {t("Plans", "योजनाएँ")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bookmarks" className="mt-3 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : bookmarks.length === 0 ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8 text-center">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">{t("No bookmarks yet. Tap the bookmark icon on any topic to save it for revision.", "अभी कोई बुकमार्क नहीं। रिवीज़न के लिए किसी भी टॉपिक पर बुकमार्क आइकन दबाएँ।")}</p>
              </CardContent>
            </Card>
          ) : (
            Object.entries(grouped).map(([group, items]) => (
              <div key={group}>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">{group}</p>
                <div className="space-y-2">
                  {items.map((b, i) => (
                    <motion.div key={b.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      <Card className="border-0 shadow-sm">
                        <CardContent className="p-3 flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <Bookmark className="h-4 w-4 text-accent flex-shrink-0" />
                            <span className="text-sm font-medium truncate">{b.topic}</span>
                          </div>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive flex-shrink-0" onClick={() => handleRemove(b.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="materials" className="mt-3">
          <SavedPlans filterPrefix="Study Material:" />
        </TabsContent>

        <TabsContent value="plans" className="mt-3">
          <SavedPlans filterPrefix="!Study Material:" />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Bookmarks;
