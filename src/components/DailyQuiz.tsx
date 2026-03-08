import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, XCircle, Loader2 } from "lucide-react";

interface MCQ {
  question: string;
  options: string[];
  correct: number;
}

interface DailyQuizProps {
  task: {
    id: string;
    topic: string;
    subject: string | null;
    exam_id: string;
  };
  onComplete: (taskId: string, score: number, passed: boolean) => void;
  onBack: () => void;
}

const DailyQuiz = ({ task, onComplete, onBack }: DailyQuizProps) => {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<MCQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    generateQuiz();
  }, []);

  const generateQuiz = async () => {
    try {
      // Get exam name
      const { data: exam } = await supabase.from("exams").select("exam_name").eq("id", task.exam_id).single();

      const res = await supabase.functions.invoke("generate-quiz", {
        body: {
          topic: task.topic,
          subject: task.subject,
          examName: exam?.exam_name || "",
        },
      });

      if (res.error) throw res.error;
      setQuestions(res.data.questions || []);
    } catch (e) {
      console.error("Quiz generation failed:", e);
      // Fallback empty
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (optionIndex: number) => {
    if (revealed) return;
    setSelectedAnswer(optionIndex);
    setRevealed(true);
  };

  const handleNext = () => {
    if (selectedAnswer === null) return;
    const newAnswers = [...answers, selectedAnswer];
    setAnswers(newAnswers);

    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
      setSelectedAnswer(null);
      setRevealed(false);
    } else {
      // Calculate score
      const correct = newAnswers.filter((a, i) => a === questions[i].correct).length;
      const scorePercent = Math.round((correct / questions.length) * 100);
      const passed = correct >= 10;

      // Save to DB
      if (user) {
        supabase.from("quiz_results").insert({
          task_id: task.id,
          user_id: user.id,
          questions: questions as any,
          answers: newAnswers as any,
          score: scorePercent,
          total: questions.length,
          passed,
        });
      }

      setShowResult(true);
      setTimeout(() => onComplete(task.id, scorePercent, passed), 3000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-4" />
          <p className="text-lg font-display font-bold">Generating quiz for</p>
          <p className="text-primary font-medium">{task.topic}</p>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <p className="text-lg mb-4">Could not generate quiz questions. Please try again.</p>
            <Button onClick={onBack}>Go Back</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showResult) {
    const correct = answers.filter((a, i) => a === questions[i].correct).length;
    const scorePercent = Math.round((correct / questions.length) * 100);
    const passed = correct >= 10;

    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className={`max-w-md w-full border-0 shadow-2xl ${passed ? "ring-4 ring-success/30" : "ring-4 ring-destructive/30"}`}>
            <CardContent className="p-8 text-center">
              <div className="text-6xl mb-4">{passed ? "🎉" : "📚"}</div>
              <h2 className="text-3xl font-display font-black mb-2">
                {passed ? "Well Done!" : "Keep Going!"}
              </h2>
              <p className="text-5xl font-display font-black gradient-text mb-2">{scorePercent}%</p>
              <p className="text-muted-foreground">
                {correct}/{questions.length} correct answers
              </p>
              {!passed && (
                <p className="mt-4 text-sm text-destructive font-medium">
                  ⚠️ You need at least 10/15 correct. Re-study this topic and retry after 2 hours.
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const q = questions[currentQ];

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <span className="text-sm font-medium text-muted-foreground">
            {currentQ + 1}/{questions.length}
          </span>
        </div>

        <Progress value={((currentQ + 1) / questions.length) * 100} className="mb-6 h-2" />

        <div className="mb-2">
          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{task.topic}</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={currentQ} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card className="border-0 shadow-lg mb-4">
              <CardHeader>
                <CardTitle className="text-lg font-display leading-relaxed">
                  Q{currentQ + 1}. {q.question}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {q.options.map((opt, i) => {
                  let style = "border-2 border-border hover:border-primary cursor-pointer";
                  if (revealed) {
                    if (i === q.correct) style = "border-2 border-success bg-success/10";
                    else if (i === selectedAnswer) style = "border-2 border-destructive bg-destructive/10";
                    else style = "border-2 border-border opacity-50";
                  } else if (selectedAnswer === i) {
                    style = "border-2 border-primary bg-primary/10";
                  }

                  return (
                    <button
                      key={i}
                      onClick={() => handleSelect(i)}
                      className={`w-full text-left p-4 rounded-xl transition-all ${style}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-bold">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="pt-1">{opt}</span>
                        {revealed && i === q.correct && <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-1 ml-auto" />}
                        {revealed && i === selectedAnswer && i !== q.correct && <XCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-1 ml-auto" />}
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {revealed && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Button onClick={handleNext} className="w-full h-12 gradient-primary text-lg">
                  {currentQ < questions.length - 1 ? "Next Question →" : "See Results 🏆"}
                </Button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DailyQuiz;
