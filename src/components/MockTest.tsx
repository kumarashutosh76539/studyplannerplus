import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, Info, Clock, Brain, TrendingUp, Timer, FileText, ChevronLeft, ChevronRight, Send } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { readQuestionResponse } from "@/lib/questionResponse";
import { useLanguage } from "@/contexts/LanguageContext";

interface MockMCQ {
  question: string;
  options: string[];
  correct: number;
  explanation?: string;
  topic?: string;
}

interface MockTestProps {
  examId: string;
  examName: string;
  topics: string[];
  subjects: string[];
  onBack: () => void;
  onComplete: () => void;
}

const QUESTION_TIME = 90;
const TOTAL_TIME = 45 * 60;

const formatTime = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

const MockTest = ({ examId, examName, topics, subjects, onBack, onComplete }: MockTestProps) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<MockMCQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  const [totalTime, setTotalTime] = useState(TOTAL_TIME);
  const [questionTimeTaken, setQuestionTimeTaken] = useState<number[]>([]);
  const [currentQuestionElapsed, setCurrentQuestionElapsed] = useState(0);
  const questionStartRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const paletteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    generateMockTest();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    if (questions.length > 0 && !showResult) {
      setTotalTime(TOTAL_TIME);
      setAnswers(new Array(questions.length).fill(null));
      setQuestionTimeTaken(new Array(questions.length).fill(0));
      questionStartRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setTotalTime((prev) => {
          if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
          return prev - 1;
        });
        setCurrentQuestionElapsed(Math.round((Date.now() - questionStartRef.current) / 1000));
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [questions.length, showResult]);

  useEffect(() => {
    if (totalTime === 0 && questions.length > 0 && !showResult && !loading) {
      handleSubmitTest();
    }
  }, [totalTime]);

  const generateMockTest = async () => {
    setLoading(true);
    setGenerationError(null);
    try {
      const res = await supabase.functions.invoke("generate-mock-test", {
        body: { topics, subjects, examName },
      });
      if (res.error) throw res.error;
      setQuestions(readQuestionResponse<MockMCQ>(res.data, t("Could not prepare verified test questions. Please try again.", "सत्यापित परीक्षा प्रश्न तैयार नहीं हो सके। कृपया फिर से प्रयास करें।")));
    } catch (e) {
      console.error("Mock test generation failed:", e);
      setGenerationError(e instanceof Error ? e.message : t("Could not prepare the test. Please try again.", "परीक्षा तैयार नहीं हो सकी। कृपया फिर से प्रयास करें।"));
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const trackTime = () => {
    const timeTaken = Math.round((Date.now() - questionStartRef.current) / 1000);
    setQuestionTimeTaken((prev) => {
      const updated = [...prev];
      updated[currentQ] = (updated[currentQ] || 0) + timeTaken;
      return updated;
    });
  };

  const handleSelect = (optionIndex: number) => {
    setAnswers((prev) => {
      const updated = [...prev];
      updated[currentQ] = optionIndex;
      return updated;
    });
  };

  const goToQuestion = (index: number) => {
    if (index < 0 || index >= questions.length) return;
    trackTime();
    setCurrentQ(index);
    questionStartRef.current = Date.now();
    setCurrentQuestionElapsed(0);

    // Auto-scroll palette to keep current question visible
    requestAnimationFrame(() => {
      const container = paletteRef.current;
      if (!container) return;
      const btn = container.children[0]?.children[index] as HTMLElement;
      if (btn) {
        const containerRect = container.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();
        const scrollLeft = btn.offsetLeft - containerRect.width / 2 + btn.offsetWidth / 2;
        container.scrollTo({ left: Math.max(0, scrollLeft), behavior: "smooth" });
      }
    });
  };

  const handleSubmitTest = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    trackTime();
    const finalAnswers = answers.map((a) => (a === null ? -1 : a));
    const finalTimes = questionTimeTaken.map((t) => Math.min(t, QUESTION_TIME));
    setAnswers(finalAnswers.map(a => a === -1 ? null : a));
    finishTest(finalAnswers, finalTimes);
  };

  const finishTest = async (finalAnswers: number[], finalTimes: number[]) => {
    setShowResult(true);
    setShowConfirmSubmit(false);
    localStorage.setItem("mock_test_date", new Date().toISOString().split("T")[0]);

    if (user) {
      const analysis = computeAnalysis(finalAnswers, finalTimes);
      try {
        await supabase.from("mock_test_results" as any).insert({
          user_id: user.id,
          exam_id: examId,
          score: analysis.correct,
          total: questions.length,
          accuracy: analysis.accuracy,
          learning_score: analysis.learningScore,
          speed_rating: analysis.speedRating,
          confidence: analysis.confidence,
          avg_time_per_question: Math.round(analysis.avgTime),
          total_time_taken: analysis.totalTimeTaken,
          timed_out: analysis.timedOut,
          topic_stats: analysis.topicStats,
        } as any);
      } catch (e) {
        console.error("Failed to save mock test result:", e);
      }
    }
  };

  const computeAnalysis = (ans: number[], times: number[]) => {
    const correct = ans.filter((a, i) => a === questions[i].correct).length;
    const avgTime = times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : QUESTION_TIME;
    const totalTimeTaken = times.reduce((a, b) => a + b, 0);
    const timedOut = ans.filter((a) => a === -1).length;
    const attempted = questions.length - timedOut;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const scorePercent = Math.round((correct / questions.length) * 100);

    const fastCorrect = ans.filter((a, i) => a === questions[i].correct && times[i] < 30).length;
    const moderateCorrect = ans.filter((a, i) => a === questions[i].correct && times[i] >= 30 && times[i] < 60).length;
    const slowCorrect = ans.filter((a, i) => a === questions[i].correct && times[i] >= 60).length;
    const learningScore = Math.min(100, Math.round((fastCorrect * 10 + moderateCorrect * 6 + slowCorrect * 3) / questions.length * 100 / 10));

    const fastAnswers = ans.filter((_, i) => times[i] < 20).length;
    const confidence = Math.round((fastAnswers / questions.length) * 100);

    let speedRating = "Average";
    if (avgTime < 25) speedRating = "Lightning Fast";
    else if (avgTime < 45) speedRating = "Fast";
    else if (avgTime > 70) speedRating = "Needs Improvement";

    const topicStats: Record<string, { correct: number; total: number }> = {};
    questions.forEach((q, i) => {
      const t = q.topic || "General";
      if (!topicStats[t]) topicStats[t] = { correct: 0, total: 0 };
      topicStats[t].total++;
      if (ans[i] === q.correct) topicStats[t].correct++;
    });

    return { correct, avgTime, totalTimeTaken, timedOut, attempted, accuracy, scorePercent, learningScore, confidence, speedRating, topicStats };
  };

  const getAnalysis = () => {
    const finalAnswers = answers.map((a) => (a === null ? -1 : a));
    const finalTimes = questionTimeTaken.map((t) => Math.min(t, QUESTION_TIME));
    return computeAnalysis(finalAnswers, finalTimes);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div className="text-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <motion.div
            className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center"
            animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            <FileText className="h-8 w-8 md:h-10 md:w-10 text-primary" />
          </motion.div>
          <p className="text-base md:text-lg font-display font-bold">Preparing Your Test...</p>
          <div className="flex items-center justify-center gap-1 mt-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                className="w-2 h-2 rounded-full bg-primary"
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3">30 questions based on today's topics</p>
        </motion.div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-4">
        <Card className="max-w-md w-full border-0 shadow-lg">
          <CardContent className="p-6 text-center">
            <p role="alert" className="text-base md:text-lg mb-4">{generationError || t("Could not prepare the test. Please try again.", "परीक्षा तैयार नहीं हो सकी। कृपया फिर से प्रयास करें।")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={onBack}>{t("Go Back", "वापस जाएँ")}</Button>
              <Button onClick={generateMockTest}>{t("Try Again", "फिर से प्रयास करें")}</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Review answers after submission
  if (showReview) {
    const finalAnswers = answers.map((a) => (a === null ? -1 : a));
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between mb-2">
          <Button variant="ghost" size="sm" onClick={() => setShowReview(false)}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Results
          </Button>
          <span className="text-xs md:text-sm font-medium text-muted-foreground">Answer Key</span>
        </div>
        <h2 className="text-lg md:text-xl font-display font-bold">Answers & Explanations</h2>

        {questions.map((q, qi) => {
          const userAnswer = finalAnswers[qi];
          const isCorrect = userAnswer === q.correct;
          const timedOut = userAnswer === -1;
          return (
            <Card key={qi} className={`border-0 shadow-md ${isCorrect ? "ring-1 ring-success/30" : "ring-1 ring-destructive/30"}`}>
              <CardContent className="p-3 md:p-4 space-y-2">
                <div className="flex items-start gap-2">
                  {isCorrect ? <CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />}
                  <div className="flex-1 text-sm md:text-base font-medium leading-relaxed">
                    <span className="font-semibold text-primary">Q{qi + 1}.</span>{" "}
                    <QuestionContent>{q.question}</QuestionContent>
                  </div>
                </div>
                <div className="space-y-1.5 pl-6">
                  {q.options.map((opt, oi) => {
                    let cls = "text-xs md:text-sm py-1.5 px-2.5 rounded-lg ";
                    if (oi === q.correct) cls += "bg-success/10 text-success font-medium";
                    else if (oi === userAnswer) cls += "bg-destructive/10 text-destructive line-through";
                    else cls += "text-muted-foreground";
                    return <div key={oi} className={cls}>{String.fromCharCode(65 + oi)}. {opt}</div>;
                  })}
                  {timedOut && <div className="text-xs text-destructive font-medium">⏰ Not answered</div>}
                </div>
                {q.explanation && (
                  <div className="ml-6 mt-2 p-2.5 bg-accent/10 rounded-lg border border-accent/20">
                    <div className="flex items-start gap-1.5">
                      <Info className="h-3.5 w-3.5 text-accent flex-shrink-0 mt-0.5" />
                      <div className="text-xs md:text-sm text-accent-foreground leading-relaxed">
                        <QuestionContent>{q.explanation}</QuestionContent>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        <Button onClick={onComplete} className="w-full h-11 md:h-12 gradient-primary text-sm md:text-base">
          Done Reviewing ✅
        </Button>
      </div>
    );
  }

  // Results
  if (showResult) {
    const analysis = getAnalysis();
    return (
      <div className="max-w-md mx-auto p-2 space-y-4">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className="border-0 shadow-2xl ring-4 ring-primary/20">
            <CardContent className="p-5 md:p-8 text-center">
              <div className="text-4xl md:text-5xl mb-2">📝</div>
              <h2 className="text-xl md:text-2xl font-display font-black mb-1">Test Complete!</h2>
              <p className="text-4xl md:text-5xl font-display font-black gradient-text mb-1">{analysis.scorePercent}%</p>
              <p className="text-sm text-muted-foreground">{analysis.correct}/{questions.length} correct</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-0 shadow-lg">
            <CardContent className="p-4 space-y-3">
              <h3 className="text-sm md:text-base font-display font-bold flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" /> Performance Analysis
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: `${analysis.learningScore}%`, label: "Learning Score" },
                  { value: `${analysis.accuracy}%`, label: "Accuracy" },
                  { value: `${analysis.confidence}%`, label: "Confidence" },
                  { value: analysis.speedRating, label: "Speed" },
                  { value: `${Math.round(analysis.avgTime)}s`, label: "Avg per Q" },
                  { value: formatTime(analysis.totalTimeTaken), label: "Total Time" },
                ].map((s) => (
                  <div key={s.label} className="bg-muted/50 rounded-lg p-2.5 text-center">
                    <p className="text-lg md:text-xl font-display font-black text-primary">{s.value}</p>
                    <p className="text-[10px] md:text-xs text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-2 mt-2">
                <h4 className="text-xs md:text-sm font-bold flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-primary" /> Topic-wise Score
                </h4>
                {Object.entries(analysis.topicStats).map(([topic, stats]) => (
                  <div key={topic} className="flex items-center justify-between bg-muted/30 rounded-lg p-2">
                    <span className="text-xs md:text-sm truncate flex-1 mr-2">{topic}</span>
                    <span className={`text-xs font-bold ${stats.correct / stats.total >= 0.5 ? "text-success" : "text-destructive"}`}>
                      {stats.correct}/{stats.total}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="space-y-2">
          <Button onClick={() => setShowReview(true)} variant="outline" className="w-full h-10 md:h-11 text-sm md:text-base gap-2">
            <Info className="h-4 w-4" /> View Answers & Explanations
          </Button>
          <Button onClick={onComplete} className="w-full h-10 md:h-11 text-sm md:text-base gradient-primary">
            Done →
          </Button>
        </div>
      </div>
    );
  }

  // Question screen with navigation
  const q = questions[currentQ];
  const totalPercent = (totalTime / TOTAL_TIME) * 100;
  const isCriticalTime = totalTime <= 120;
  const answeredCount = answers.filter((a) => a !== null).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 md:mb-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-xs md:text-sm">
          <ArrowLeft className="h-4 w-4 mr-1" /> Exit
        </Button>
        <div className="flex items-center gap-2 md:gap-3">
          <div className={`flex items-center gap-1 text-xs md:text-sm font-mono font-bold px-2 py-1 rounded-lg ${isCriticalTime ? "text-destructive bg-destructive/10 animate-pulse" : "text-muted-foreground bg-muted/50"}`}>
            <Clock className="h-3.5 w-3.5" />
            {formatTime(totalTime)}
          </div>
          <span className="text-xs md:text-sm font-bold bg-primary/10 text-primary px-2 py-1 rounded-lg">
            {currentQ + 1}/{questions.length}
          </span>
        </div>
      </div>

      {/* Progress */}
      <Progress value={((currentQ + 1) / questions.length) * 100} className="mb-2 h-1.5" />

      {/* Per-question time */}
      <div className="flex items-center justify-center gap-1.5 mb-2 text-xs text-muted-foreground">
        <Timer className="h-3 w-3" />
        <span className="font-mono font-medium">{formatTime(currentQuestionElapsed)}</span>
        <span>on this question</span>
      </div>

      {/* Question number palette - single scrollable line */}
      <div ref={paletteRef} className="mb-3 p-2 bg-muted/30 rounded-lg overflow-x-auto scrollbar-hide">
        <div className="flex gap-1.5 min-w-max">
          {questions.map((_, i) => (
            <button
              key={i}
              onClick={() => goToQuestion(i)}
              className={`w-7 h-7 flex-shrink-0 rounded-md text-[10px] font-bold transition-all ${
                i === currentQ
                  ? "bg-primary text-primary-foreground ring-2 ring-primary/50"
                  : answers[i] !== null
                  ? "bg-success/20 text-success"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={currentQ} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
          <Card className="border-0 shadow-lg mb-3">
            <CardHeader className="pb-2 md:pb-3">
              <CardTitle className="text-sm md:text-lg font-display leading-relaxed">
                <span className="font-bold text-primary">Q{currentQ + 1}.</span>
                <QuestionContent className="mt-1">{q.question}</QuestionContent>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 md:space-y-2.5">
              {q.options.map((opt, i) => {
                const isSelected = answers[currentQ] === i;
                const isNoneOption = i === 4;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelect(i)}
                    className={`w-full text-left p-2.5 md:p-3.5 rounded-xl transition-all border-2 ${
                      isSelected ? "border-primary bg-primary/10" : "border-border hover:border-primary cursor-pointer"
                    } ${isNoneOption ? "border-dashed" : ""}`}
                  >
                    <div className="flex items-start gap-2 md:gap-3">
                      <span className="flex-shrink-0 w-6 h-6 md:w-7 md:h-7 rounded-full bg-muted flex items-center justify-center text-[10px] md:text-xs font-bold">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className={`text-xs md:text-sm pt-0.5 leading-relaxed ${isNoneOption ? "italic" : ""}`}>{opt}</span>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Navigation buttons */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => goToQuestion(currentQ - 1)}
          disabled={currentQ === 0}
          className="flex-1 h-10 text-xs gap-1"
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>

        {currentQ < questions.length - 1 ? (
          <Button
            size="sm"
            onClick={() => goToQuestion(currentQ + 1)}
            className="flex-1 h-10 text-xs gap-1 gradient-primary"
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={() => setShowConfirmSubmit(true)}
            className="flex-1 h-10 text-xs gap-1 gradient-primary"
          >
            <Send className="h-4 w-4" /> Submit Test
          </Button>
        )}
      </div>

      {/* Submit anytime button */}
      {currentQ < questions.length - 1 && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowConfirmSubmit(true)}
          className="w-full mt-2 h-9 text-xs text-muted-foreground"
        >
          <Send className="h-3.5 w-3.5 mr-1" /> Submit Test Early
        </Button>
      )}

      {/* Confirm submit dialog */}
      <AnimatePresence>
        {showConfirmSubmit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => setShowConfirmSubmit(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-4"
            >
              <h3 className="text-base font-display font-bold text-center">Submit Test?</h3>
              <div className="text-center space-y-1">
                <p className="text-sm text-muted-foreground">
                  <span className="font-bold text-success">{answeredCount}</span> answered · <span className="font-bold text-destructive">{unansweredCount}</span> unanswered
                </p>
                <p className="text-xs text-muted-foreground">Time remaining: {formatTime(totalTime)}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 h-10" onClick={() => setShowConfirmSubmit(false)}>
                  Continue
                </Button>
                <Button className="flex-1 h-10 gradient-primary font-bold" onClick={handleSubmitTest}>
                  Submit
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MockTest;
