import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, XCircle, Loader2, Info } from "lucide-react";

interface MCQ {
  question: string;
  options: string[];
  correct: number;
  explanation?: string;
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
  const [showReview, setShowReview] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    generateQuiz();
  }, []);

  const generateQuiz = async () => {
    try {
      const { data: exam } = await supabase.from("exams").select("exam_name, syllabus").eq("id", task.exam_id).single();

      // Extract subtopics for this topic
      let subtopics: string[] = [];
      if (exam?.syllabus) {
        const syllabus = exam.syllabus as { subjects?: { name: string; topics: { name: string; subtopics?: string[] }[] }[] };
        syllabus.subjects?.forEach((s) => {
          s.topics.forEach((t) => {
            if (t.name === task.topic && t.subtopics?.length) {
              subtopics = t.subtopics;
            }
          });
        });
      }

      const res = await supabase.functions.invoke("generate-quiz", {
        body: {
          topic: task.topic,
          subject: task.subject,
          examName: exam?.exam_name || "",
          subtopics,
        },
      });

      if (res.error) throw res.error;
      setQuestions(res.data.questions || []);
    } catch (e) {
      console.error("Quiz generation failed:", e);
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
      const correct = newAnswers.filter((a, i) => a === questions[i].correct).length;
      const scorePercent = Math.round((correct / questions.length) * 100);
      const passed = correct >= 10;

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
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 md:h-10 md:w-10 animate-spin text-primary mx-auto mb-3" />
          <p className="text-base md:text-lg font-display font-bold">Generating quiz...</p>
          <p className="text-sm text-primary mt-1">{task.topic}</p>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-4">
        <Card className="max-w-md w-full border-0 shadow-lg">
          <CardContent className="p-6 text-center">
            <p className="text-base md:text-lg mb-4">Could not generate quiz. Please try again.</p>
            <Button onClick={onBack}>Go Back</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Review mode - show all questions with answers and explanations
  if (showReview) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between mb-2">
          <Button variant="ghost" size="sm" onClick={() => setShowReview(false)}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Results
          </Button>
          <span className="text-xs md:text-sm font-medium text-muted-foreground">{task.topic}</span>
        </div>
        <h2 className="text-lg md:text-xl font-display font-bold">Detailed Review</h2>

        {questions.map((q, qi) => {
          const userAnswer = answers[qi];
          const isCorrect = userAnswer === q.correct;
          return (
            <Card key={qi} className={`border-0 shadow-md ${isCorrect ? "ring-1 ring-success/30" : "ring-1 ring-destructive/30"}`}>
              <CardContent className="p-3 md:p-4 space-y-2">
                <div className="flex items-start gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-success flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 md:h-5 md:w-5 text-destructive flex-shrink-0 mt-0.5" />
                  )}
                  <p className="text-sm md:text-base font-medium leading-relaxed">
                    Q{qi + 1}. {q.question}
                  </p>
                </div>

                <div className="space-y-1.5 pl-6 md:pl-7">
                  {q.options.map((opt, oi) => {
                    let cls = "text-xs md:text-sm py-1.5 px-2.5 rounded-lg ";
                    if (oi === q.correct) cls += "bg-success/10 text-success font-medium";
                    else if (oi === userAnswer) cls += "bg-destructive/10 text-destructive line-through";
                    else cls += "text-muted-foreground";
                    return (
                      <div key={oi} className={cls}>
                        {String.fromCharCode(65 + oi)}. {opt}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="ml-6 md:ml-7 mt-2 p-2.5 md:p-3 bg-accent/10 rounded-lg border border-accent/20">
                    <div className="flex items-start gap-1.5">
                      <Info className="h-3.5 w-3.5 text-accent flex-shrink-0 mt-0.5" />
                      <p className="text-xs md:text-sm text-accent-foreground leading-relaxed">{q.explanation}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        <Button onClick={() => {
          const correct = answers.filter((a, i) => a === questions[i].correct).length;
          const scorePercent = Math.round((correct / questions.length) * 100);
          const passed = correct >= 10;
          onComplete(task.id, scorePercent, passed);
        }} className="w-full h-11 md:h-12 gradient-primary text-sm md:text-base">
          Done Reviewing ✅
        </Button>
      </div>
    );
  }

  // Result screen
  if (showResult) {
    const correct = answers.filter((a, i) => a === questions[i].correct).length;
    const scorePercent = Math.round((correct / questions.length) * 100);
    const passed = correct >= 10;

    return (
      <div className="flex items-center justify-center min-h-[60vh] p-4">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md">
          <Card className={`border-0 shadow-2xl ${passed ? "ring-4 ring-success/30" : "ring-4 ring-destructive/30"}`}>
            <CardContent className="p-6 md:p-8 text-center">
              <div className="text-5xl md:text-6xl mb-3">{passed ? "🎉" : "📚"}</div>
              <h2 className="text-2xl md:text-3xl font-display font-black mb-2">
                {passed ? "Well Done!" : "Keep Going!"}
              </h2>
              <p className="text-4xl md:text-5xl font-display font-black gradient-text mb-2">{scorePercent}%</p>
              <p className="text-sm md:text-base text-muted-foreground">
                {correct}/{questions.length} correct answers
              </p>
              {!passed && (
                <p className="mt-3 text-xs md:text-sm text-destructive font-medium">
                  ⚠️ You need at least 10/15. Re-study and retry after 2 hours.
                </p>
              )}
              <div className="mt-5 space-y-2">
                <Button onClick={() => setShowReview(true)} variant="outline" className="w-full h-10 md:h-11 text-sm md:text-base gap-2">
                  <Info className="h-4 w-4" /> Review Answers & Explanations
                </Button>
                <Button onClick={() => onComplete(task.id, scorePercent, passed)} className="w-full h-10 md:h-11 text-sm md:text-base gradient-primary">
                  Continue →
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  // Quiz question screen
  const q = questions[currentQ];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-xs md:text-sm">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <span className="text-xs md:text-sm font-bold text-muted-foreground">
          {currentQ + 1} / {questions.length}
        </span>
      </div>

      <Progress value={((currentQ + 1) / questions.length) * 100} className="mb-4 md:mb-6 h-2" />

      <div className="mb-2 flex items-center gap-2">
        <span className="text-[10px] md:text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{task.topic}</span>
        {task.subject && (
          <span className="text-[10px] md:text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{task.subject}</span>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={currentQ} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
          <Card className="border-0 shadow-lg mb-3 md:mb-4">
            <CardHeader className="pb-2 md:pb-3">
              <CardTitle className="text-sm md:text-lg font-display leading-relaxed">
                Q{currentQ + 1}. {q.question}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 md:space-y-3">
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
                    className={`w-full text-left p-3 md:p-4 rounded-xl transition-all ${style}`}
                  >
                    <div className="flex items-start gap-2 md:gap-3">
                      <span className="flex-shrink-0 w-7 h-7 md:w-8 md:h-8 rounded-full bg-muted flex items-center justify-center text-xs md:text-sm font-bold">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="text-xs md:text-sm pt-1 leading-relaxed">{opt}</span>
                      {revealed && i === q.correct && <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-success flex-shrink-0 mt-1 ml-auto" />}
                      {revealed && i === selectedAnswer && i !== q.correct && <XCircle className="h-4 w-4 md:h-5 md:w-5 text-destructive flex-shrink-0 mt-1 ml-auto" />}
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Explanation after answering */}
          {revealed && q.explanation && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-0 shadow-md mb-3 md:mb-4 bg-accent/5 border-l-4 border-l-accent">
                <CardContent className="p-3 md:p-4">
                  <div className="flex items-start gap-2">
                    <Info className="h-4 w-4 text-accent flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-accent mb-1">Explanation</p>
                      <p className="text-xs md:text-sm text-foreground/80 leading-relaxed">{q.explanation}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {revealed && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Button onClick={handleNext} className="w-full h-10 md:h-12 gradient-primary text-sm md:text-base">
                {currentQ < questions.length - 1 ? "Next Question →" : "See Results 🏆"}
              </Button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default DailyQuiz;
