import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, XCircle, Info, Clock, Brain, TrendingUp, Timer, FileText } from "lucide-react";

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
  const [questions, setQuestions] = useState<MockMCQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const [totalTime, setTotalTime] = useState(TOTAL_TIME);
  const [questionTime, setQuestionTime] = useState(QUESTION_TIME);
  const [questionTimeTaken, setQuestionTimeTaken] = useState<number[]>([]);
  const questionStartRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    generateMockTest();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    if (questions.length > 0 && !showResult) {
      setTotalTime(TOTAL_TIME);
      setQuestionTime(QUESTION_TIME);
      questionStartRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setTotalTime((prev) => {
          if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
          return prev - 1;
        });
        setQuestionTime((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [questions.length, showResult]);

  useEffect(() => {
    if (questionTime === 0 && questions.length > 0 && !showResult) {
      handleAutoTimeout();
    }
  }, [questionTime]);

  useEffect(() => {
    if (totalTime === 0 && questions.length > 0 && !showResult && !loading) {
      autoSubmitRemaining();
    }
  }, [totalTime]);

  const handleAutoTimeout = () => {
    const timeTaken = QUESTION_TIME;
    setQuestionTimeTaken((prev) => [...prev, timeTaken]);
    const newAnswers = [...answers, -1];
    setAnswers(newAnswers);
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
      setSelectedAnswer(null);
      setQuestionTime(QUESTION_TIME);
      questionStartRef.current = Date.now();
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      finishTest(newAnswers, [...questionTimeTaken, timeTaken]);
    }
  };

  const autoSubmitRemaining = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const filledAnswers = [...answers];
    const filledTimes = [...questionTimeTaken];
    const remaining = questions.length - filledAnswers.length;
    for (let i = 0; i < remaining; i++) {
      filledAnswers.push(-1);
      filledTimes.push(QUESTION_TIME);
    }
    finishTest(filledAnswers, filledTimes);
  };

  const generateMockTest = async () => {
    try {
      const res = await supabase.functions.invoke("generate-mock-test", {
        body: { topics, subjects, examName },
      });
      if (res.error) throw res.error;
      setQuestions(res.data.questions || []);
    } catch (e) {
      console.error("Mock test generation failed:", e);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (optionIndex: number) => {
    if (selectedAnswer !== null) return;
    const timeTaken = Math.round((Date.now() - questionStartRef.current) / 1000);
    setQuestionTimeTaken((prev) => [...prev, Math.min(timeTaken, QUESTION_TIME)]);
    setSelectedAnswer(optionIndex);
    // Auto advance after brief delay
    const newAnswers = [...answers, optionIndex];
    setAnswers(newAnswers);
    setTimeout(() => {
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1);
        setSelectedAnswer(null);
        setQuestionTime(QUESTION_TIME);
        questionStartRef.current = Date.now();
      } else {
        if (timerRef.current) clearInterval(timerRef.current);
        finishTest(newAnswers, [...questionTimeTaken, Math.min(timeTaken, QUESTION_TIME)]);
      }
    }, 400);
  };

  const finishTest = async (finalAnswers: number[], finalTimes: number[]) => {
    setAnswers(finalAnswers);
    setQuestionTimeTaken(finalTimes);
    setShowResult(true);
    localStorage.setItem("mock_test_date", new Date().toISOString().split("T")[0]);

    // Save to database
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

    // Learning score
    const fastCorrect = ans.filter((a, i) => a === questions[i].correct && times[i] < 30).length;
    const moderateCorrect = ans.filter((a, i) => a === questions[i].correct && times[i] >= 30 && times[i] < 60).length;
    const slowCorrect = ans.filter((a, i) => a === questions[i].correct && times[i] >= 60).length;
    const learningScore = Math.min(100, Math.round((fastCorrect * 10 + moderateCorrect * 6 + slowCorrect * 3) / questions.length * 100 / 10));

    // Confidence
    const fastAnswers = ans.filter((_, i) => times[i] < 20).length;
    const confidence = Math.round((fastAnswers / questions.length) * 100);

    // Speed rating
    let speedRating = "Average";
    if (avgTime < 25) speedRating = "Lightning Fast";
    else if (avgTime < 45) speedRating = "Fast";
    else if (avgTime > 70) speedRating = "Needs Improvement";

    // Topic-wise
    const topicStats: Record<string, { correct: number; total: number }> = {};
    questions.forEach((q, i) => {
      const t = q.topic || "General";
      if (!topicStats[t]) topicStats[t] = { correct: 0, total: 0 };
      topicStats[t].total++;
      if (ans[i] === q.correct) topicStats[t].correct++;
    });

    return { correct, avgTime, totalTimeTaken, timedOut, attempted, accuracy, scorePercent, learningScore, confidence, speedRating, topicStats };
  };

  const getAnalysis = () => computeAnalysis(answers, questionTimeTaken);

  // Loading animation - no mention of SSC/Railway/AI
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          className="text-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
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
            <p className="text-base md:text-lg mb-4">Could not generate test. Please try again tomorrow.</p>
            <Button onClick={onBack}>Go Back</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Review - show correct answers and explanations after full submission
  if (showReview) {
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
          const userAnswer = answers[qi];
          const isCorrect = userAnswer === q.correct;
          const timedOut = userAnswer === -1;
          return (
            <Card key={qi} className={`border-0 shadow-md ${isCorrect ? "ring-1 ring-success/30" : "ring-1 ring-destructive/30"}`}>
              <CardContent className="p-3 md:p-4 space-y-2">
                <div className="flex items-start gap-2">
                  {isCorrect ? <CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />}
                  <p className="text-sm md:text-base font-medium leading-relaxed flex-1">Q{qi + 1}. {q.question}</p>
                </div>
                <div className="space-y-1.5 pl-6">
                  {q.options.map((opt, oi) => {
                    let cls = "text-xs md:text-sm py-1.5 px-2.5 rounded-lg ";
                    if (oi === q.correct) cls += "bg-success/10 text-success font-medium";
                    else if (oi === userAnswer) cls += "bg-destructive/10 text-destructive line-through";
                    else cls += "text-muted-foreground";
                    return <div key={oi} className={cls}>{String.fromCharCode(65 + oi)}. {opt}</div>;
                  })}
                  {timedOut && <div className="text-xs text-destructive font-medium">⏰ Not answered (timed out)</div>}
                </div>
                {q.explanation && (
                  <div className="ml-6 mt-2 p-2.5 bg-accent/10 rounded-lg border border-accent/20">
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

        <Button onClick={onComplete} className="w-full h-11 md:h-12 gradient-primary text-sm md:text-base">
          Done Reviewing ✅
        </Button>
      </div>
    );
  }

  // Results - no mention of SSC/Railway/AI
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
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{analysis.learningScore}%</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Learning Score</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{analysis.accuracy}%</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Accuracy</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{analysis.confidence}%</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Confidence</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{analysis.speedRating}</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Speed</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{Math.round(analysis.avgTime)}s</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Avg per Q</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{formatTime(analysis.totalTimeTaken)}</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Total Time</p>
                </div>
              </div>

              {/* Topic-wise breakdown */}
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

  // Question screen - no reveal during test, just select and move on
  const q = questions[currentQ];
  const totalPercent = (totalTime / TOTAL_TIME) * 100;
  const qPercent = (questionTime / QUESTION_TIME) * 100;
  const isLowTime = questionTime <= 15;
  const isCriticalTime = totalTime <= 120;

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

      {/* Question timer */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] md:text-xs text-muted-foreground flex items-center gap-1">
            <Timer className="h-3 w-3" /> Question Time
          </span>
          <span className={`text-xs md:text-sm font-mono font-bold ${isLowTime ? "text-destructive animate-pulse" : "text-foreground"}`}>
            {questionTime}s
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <motion.div
            className={`h-full rounded-full transition-colors ${isLowTime ? "bg-destructive" : qPercent > 50 ? "bg-primary" : "bg-yellow-500"}`}
            style={{ width: `${qPercent}%` }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={currentQ} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
          <Card className="border-0 shadow-lg mb-3">
            <CardHeader className="pb-2 md:pb-3">
              <CardTitle className="text-sm md:text-lg font-display leading-relaxed">
                Q{currentQ + 1}. {q.question}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 md:space-y-2.5">
              {q.options.map((opt, i) => {
                const isSelected = selectedAnswer === i;
                const isNoneOption = i === 4;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelect(i)}
                    disabled={selectedAnswer !== null}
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
    </div>
  );
};

export default MockTest;
