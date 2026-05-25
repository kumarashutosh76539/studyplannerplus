import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { format, parseISO, differenceInDays } from "date-fns";
import { Plus, Trash2, Calendar, Clock, BookOpen, Loader2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Exam {
  id: string;
  exam_name: string;
  exam_date: string;
  hours_per_day: number;
  days_per_week: number;
  medium: string;
  status: string;
}

const MyExams = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExams();
  }, [user]);

  const fetchExams = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("exams")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setExams((data || []) as Exam[]);
    setLoading(false);
  };

  const handleDelete = async (examId: string) => {
    // Delete all related data first
    const { data: taskIds } = await supabase.from("daily_tasks").select("id").eq("exam_id", examId);
    if (taskIds && taskIds.length > 0) {
      await supabase.from("quiz_results").delete().in("task_id", taskIds.map(t => t.id));
    }
    await supabase.from("daily_tasks").delete().eq("exam_id", examId);
    await supabase.from("bookmarked_topics").delete().eq("exam_id", examId);
    await supabase.from("study_sessions").delete().eq("exam_id", examId);
    await supabase.from("saved_topic_plans" as any).delete().eq("exam_id", examId);
    await supabase.from("exams").delete().eq("id", examId);
    toast({ title: t("Exam and all related data removed 🗑️", "परीक्षा और सभी संबंधित डेटा हटा दिया गया 🗑️") });
    setExams((prev) => prev.filter((e) => e.id !== examId));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-black gradient-text">{t("My Exams", "मेरी परीक्षाएँ")}</h1>
        {exams.length < 3 && (
          <Button onClick={() => navigate("/setup")} size="sm" className="gradient-primary h-10 px-4 font-bold">
            <Plus className="h-4 w-4 mr-1" /> {t("Add Exam", "परीक्षा जोड़ें")}
          </Button>
        )}
      </div>
      <p className="text-sm text-muted-foreground font-medium">{exams.length}/3 {t("exams", "परीक्षाएँ")}</p>

      {exams.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="p-8 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground mb-4 font-medium">{t("No exams yet. Set up your first exam!", "अभी कोई परीक्षा नहीं। अपनी पहली परीक्षा सेट करें!")}</p>
            <Button onClick={() => navigate("/setup")} className="gradient-primary h-12 px-6 font-bold">
              <Plus className="h-4 w-4 mr-2" /> {t("Create Exam Plan", "परीक्षा योजना बनाएँ")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        exams.map((exam, i) => {
          const daysLeft = differenceInDays(parseISO(exam.exam_date), new Date());
          return (
            <motion.div key={exam.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <Card className="border-0 shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1" onClick={() => navigate("/dashboard")} role="button">
                      <h3 className="font-display font-bold text-lg">{exam.exam_name}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-sm text-muted-foreground font-medium">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {format(parseISO(exam.exam_date), "MMM d, yyyy")}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {exam.hours_per_day}{t("h/day", " घं/दिन")}
                        </span>
                        <span>•</span>
                        <span>{exam.medium === "hindi" ? "हिंदी" : "English"}</span>
                      </div>
                      <div className="mt-2">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          daysLeft <= 7 ? "bg-destructive/10 text-destructive" :
                          daysLeft <= 30 ? "bg-accent/20 text-accent-foreground" :
                          "bg-primary/10 text-primary"
                        }`}>
                          {daysLeft > 0 ? `${daysLeft} ${t("days left", "दिन बचे")}` : t("Exam passed", "परीक्षा हो चुकी")}
                        </span>
                      </div>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 flex-shrink-0">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t(`Delete "${exam.exam_name}"?`, `"${exam.exam_name}" हटाएँ?`)}</AlertDialogTitle>
                          <AlertDialogDescription className="space-y-2">
                            <p>{t("This action cannot be undone. Deleting this exam will permanently remove:", "यह क्रिया वापस नहीं की जा सकती। इस परीक्षा को हटाने से ये स्थायी रूप से हट जाएगा:")}</p>
                            <ul className="list-disc pl-5 text-sm space-y-0.5">
                              <li>{t("Your entire study schedule & daily tasks", "आपका पूरा अध्ययन शेड्यूल और दैनिक कार्य")}</li>
                              <li>{t("All quiz scores & progress stats", "सभी क्विज़ स्कोर और प्रगति आँकड़े")}</li>
                              <li>{t("Bookmarked topics for this exam", "इस परीक्षा के बुकमार्क टॉपिक")}</li>
                              <li>{t("Saved AI study plans", "सहेजी गई AI अध्ययन योजनाएँ")}</li>
                              <li>{t("Study session history", "अध्ययन सत्र इतिहास")}</li>
                            </ul>
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t("Cancel", "रद्द करें")}</AlertDialogCancel>
                          <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => handleDelete(exam.id)}>
                            {t("Delete", "हटाएँ")}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })
      )}
    </div>
  );
};

export default MyExams;
