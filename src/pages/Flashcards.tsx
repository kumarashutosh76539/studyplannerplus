import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, RotateCcw, ChevronLeft, ChevronRight, Layers, Sparkles, BookOpen } from "lucide-react";

interface Flashcard {
  front: string;
  back: string;
  category: string;
}

interface Exam {
  id: string;
  exam_name: string;
  medium: string;
  syllabus: any;
}

const categoryColors: Record<string, string> = {
  definition: "bg-primary/10 text-primary border-primary/20",
  fact: "bg-success/10 text-success border-success/20",
  comparison: "bg-secondary/10 text-secondary border-secondary/20",
  mnemonic: "bg-accent/10 text-accent border-accent/20",
  application: "bg-destructive/10 text-destructive border-destructive/20",
};

const Flashcards = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [topics, setTopics] = useState<{ topic: string; subject: string }[]>([]);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase.from("exams").select("id, exam_name, medium, syllabus")
        .eq("user_id", user.id).order("created_at", { ascending: false });
      if (data?.length) {
        setExams(data as Exam[]);
        setSelectedExamId(data[0].id);
        extractTopics(data[0]);
      }
      setInitialLoading(false);
    };
    load();
  }, [user]);

  const extractTopics = (exam: Exam) => {
    const syllabus = exam.syllabus as { subjects?: { name: string; topics: { name: string }[] }[] } | null;
    const t: { topic: string; subject: string }[] = [];
    syllabus?.subjects?.forEach(s => {
      s.topics.forEach(tp => t.push({ topic: tp.name, subject: s.name }));
    });
    setTopics(t);
    setSelectedTopic("");
    setCards([]);
  };

  const handleExamChange = (id: string) => {
    setSelectedExamId(id);
    const exam = exams.find(e => e.id === id);
    if (exam) extractTopics(exam);
  };

  const generateFlashcards = async () => {
    const exam = exams.find(e => e.id === selectedExamId);
    const topicData = topics.find(t => `${t.subject}::${t.topic}` === selectedTopic);
    if (!exam || !topicData) {
      toast({ title: t("Select a topic first", "पहले एक टॉपिक चुनें"), variant: "destructive" });
      return;
    }

    setLoading(true);
    setCards([]);
    setCurrentIndex(0);
    setFlipped(false);

    try {
      const { data, error } = await supabase.functions.invoke("generate-flashcards", {
        body: { topic: topicData.topic, subject: topicData.subject, examName: exam.exam_name, medium: language === "hindi" ? "hindi" : exam.medium },
      });
      if (error) throw error;
      setCards(data.flashcards || []);
    } catch (e: any) {
      toast({ title: t("Failed to generate flashcards", "फ्लैशकार्ड बनाने में विफल"), description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const next = () => { setFlipped(false); setTimeout(() => setCurrentIndex(i => Math.min(i + 1, cards.length - 1)), 150); };
  const prev = () => { setFlipped(false); setTimeout(() => setCurrentIndex(i => Math.max(i - 1, 0)), 150); };

  if (initialLoading) {
    return <div className="flex items-center justify-center min-h-[50vh]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const currentCard = cards[currentIndex];

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <div>
        <h1 className="text-xl font-display font-black flex items-center gap-2">
          <Layers className="h-5 w-5 text-primary" /> {t("Flashcards", "फ्लैशकार्ड")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("Quick revision cards for any topic", "किसी भी टॉपिक के लिए त्वरित रिवीज़न कार्ड")}</p>
      </div>

      {/* Selectors */}
      <div className="space-y-2">
        {exams.length > 1 && (
          <Select value={selectedExamId} onValueChange={handleExamChange}>
            <SelectTrigger className="h-10 text-sm"><SelectValue placeholder={t("Select exam", "परीक्षा चुनें")} /></SelectTrigger>
            <SelectContent>
              {exams.map(e => <SelectItem key={e.id} value={e.id}>{e.exam_name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}

        <Select value={selectedTopic} onValueChange={setSelectedTopic}>
          <SelectTrigger className="h-10 text-sm"><SelectValue placeholder={t("Select a topic", "टॉपिक चुनें")} /></SelectTrigger>
          <SelectContent>
            {topics.map((tp, i) => (
              <SelectItem key={i} value={`${tp.subject}::${tp.topic}`}>
                {tp.topic} <span className="text-muted-foreground ml-1">({tp.subject})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button onClick={generateFlashcards} disabled={loading || !selectedTopic} className="w-full gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? t("Loading...", "लोड हो रहा है...") : t("Generate Flashcards", "फ्लैशकार्ड बनाएँ")}
        </Button>
      </div>

      {/* Flashcard display */}
      {cards.length > 0 && currentCard && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className={categoryColors[currentCard.category] || ""}>{currentCard.category}</Badge>
            <span className="text-xs text-muted-foreground font-semibold">{currentIndex + 1} / {cards.length}</span>
          </div>

          {/* Card */}
          <div
            className="relative cursor-pointer select-none"
            style={{ perspective: "1000px", minHeight: "220px" }}
            onClick={() => setFlipped(!flipped)}
          >
            <motion.div
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              style={{ transformStyle: "preserve-3d", position: "relative", width: "100%", minHeight: "220px" }}
            >
              {/* Front */}
              <Card
                className="absolute inset-0 border-0 shadow-lg"
                style={{ backfaceVisibility: "hidden" }}
              >
                <CardContent className="p-6 flex flex-col items-center justify-center min-h-[220px] text-center">
                  <BookOpen className="h-5 w-5 text-primary mb-3 opacity-50" />
                  <p className="text-sm font-semibold leading-relaxed">{currentCard.front}</p>
                  <p className="text-[10px] text-muted-foreground mt-4">{t("Tap to reveal answer", "उत्तर देखने के लिए दबाएँ")}</p>
                </CardContent>
              </Card>

              {/* Back */}
              <Card
                className="absolute inset-0 border-0 shadow-lg gradient-primary"
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              >
                <CardContent className="p-6 flex flex-col items-center justify-center min-h-[220px] text-center">
                  <p className="text-sm font-medium text-primary-foreground leading-relaxed">{currentCard.back}</p>
                  <p className="text-[10px] text-primary-foreground/60 mt-4">{t("Tap to see question", "प्रश्न देखने के लिए दबाएँ")}</p>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={prev} disabled={currentIndex === 0}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setFlipped(false); setCurrentIndex(0); }} className="gap-1 text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> {t("Restart", "फिर से शुरू")}
            </Button>
            <Button variant="outline" size="sm" onClick={next} disabled={currentIndex === cards.length - 1}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Card dots */}
          <div className="flex justify-center gap-1 flex-wrap">
            {cards.map((_, i) => (
              <button
                key={i}
                onClick={() => { setFlipped(false); setCurrentIndex(i); }}
                className={`h-2 w-2 rounded-full transition-colors ${i === currentIndex ? "bg-primary" : "bg-muted-foreground/20"}`}
              />
            ))}
          </div>
        </motion.div>
      )}

      {cards.length === 0 && !loading && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-8 text-center">
            <Layers className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-30" />
            <p className="text-sm text-muted-foreground">{t("Select a topic and generate flashcards to start revising", "रिवीज़न शुरू करने के लिए एक टॉपिक चुनें और फ्लैशकार्ड बनाएँ")}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Flashcards;
