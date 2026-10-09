import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, XCircle, Loader2, Info, Clock, Zap, Brain, TrendingUp, Timer } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import { readQuestionResponse } from "@/lib/questionResponse";
import { useLanguage } from "@/contexts/LanguageContext";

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

const QUESTION_TIME = 60; // seconds per question
const TOTAL_TIME_PER_Q = 60; // total = questions.length * this

const formatTime = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

const getSpeedLabel = (timeTaken: number): { label: string; color: string } => {
  if (timeTaken <= 15) return { label: "⚡ Lightning", color: "text-yellow-500" };
  if (timeTaken <= 30) return { label: "🚀 Fast", color: "text-green-500" };
  if (timeTaken <= 45) return { label: "🏃 Moderate", color: "text-blue-500" };
  return { label: "🐢 Slow", color: "text-muted-foreground" };
};

const DailyQuiz = ({ task, onComplete, onBack }: DailyQuizProps) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<MCQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [revealed, setRevealed] = useState(false);

  // Timer state
  const [totalTime, setTotalTime] = useState(0);
  const [questionTime, setQuestionTime] = useState(QUESTION_TIME);
  const [questionTimeTaken, setQuestionTimeTaken] = useState<number[]>([]);
  const questionStartRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    generateQuiz();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // Start timers when questions load
  useEffect(() => {
    if (questions.length > 0 && !showResult) {
      setTotalTime(questions.length * TOTAL_TIME_PER_Q);
      setQuestionTime(QUESTION_TIME);
      questionStartRef.current = Date.now();

      timerRef.current = setInterval(() => {
        setTotalTime((prev) => {
          if (prev <= 1) {
            // Time's up - auto-submit
            clearInterval(timerRef.current!);
            return 0;
          }
          return prev - 1;
        });
        setQuestionTime((prev) => {
          if (prev <= 1) return 0;
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [questions.length, showResult]);

  // Auto-skip on question timeout
  useEffect(() => {
    if (questionTime === 0 && !revealed && questions.length > 0 && !showResult) {
      handleSelect(-1); // -1 = timed out, wrong answer
    }
  }, [questionTime]);

  // Auto-submit when total time runs out
  useEffect(() => {
    if (totalTime === 0 && questions.length > 0 && !showResult && !loading) {
      autoSubmitRemaining();
    }
  }, [totalTime]);

  const autoSubmitRemaining = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const remaining = questions.length - answers.length;
    const filledAnswers = [...answers];
    const filledTimes = [...questionTimeTaken];
    for (let i = 0; i < remaining; i++) {
      filledAnswers.push(-1); // unanswered
      filledTimes.push(QUESTION_TIME); // max time
    }
    // Include current question if not answered
    if (selectedAnswer === null && !revealed) {
      // current question unanswered - already handled by remaining count
    }
    finishQuiz(filledAnswers, filledTimes);
  };

  const generateQuiz = async () => {
    setLoading(true);
    setGenerationError(null);
    try {
      const { data: exam } = await supabase.from("exams").select("exam_name, syllabus").eq("id", task.exam_id).single();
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
        body: { topic: task.topic, subject: task.subject, examName: exam?.exam_name || "", subtopics },
      });
      if (res.error) throw res.error;
      setQuestions(readQuestionResponse<MCQ>(res.data, t("Could not prepare verified quiz questions. Please try again.", "सत्यापित प्रश्न तैयार नहीं हो सके। कृपया फिर से प्रयास करें।")));
    } catch (e) {
      console.error("Quiz generation failed:", e);
      setGenerationError(e instanceof Error ? e.message : t("Could not prepare the quiz. Please try again.", "प्रश्नोत्तरी तैयार नहीं हो सकी। कृपया फिर से प्रयास करें।"));
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (optionIndex: number) => {
    if (revealed) return;
    const timeTaken = Math.round((Date.now() - questionStartRef.current) / 1000);
    setQuestionTimeTaken((prev) => [...prev, Math.min(timeTaken, QUESTION_TIME)]);
    setSelectedAnswer(optionIndex);
    setRevealed(true);
  };

  const handleNext = () => {
    if (selectedAnswer === null && !revealed) return;
    const answer = selectedAnswer ?? -1;
    const newAnswers = [...answers, answer];
    setAnswers(newAnswers);

    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
      setSelectedAnswer(null);
      setRevealed(false);
      setQuestionTime(QUESTION_TIME);
      questionStartRef.current = Date.now();
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      finishQuiz(newAnswers, questionTimeTaken);
    }
  };

  const finishQuiz = (finalAnswers: number[], finalTimes: number[]) => {
    const correct = finalAnswers.filter((a, i) => a === questions[i].correct).length;
    const scorePercent = Math.round((correct / questions.length) * 100);
    const passed = correct >= 10;

    setAnswers(finalAnswers);
    setQuestionTimeTaken(finalTimes);

    if (user) {
      supabase.from("quiz_results").insert({
        task_id: task.id,
        user_id: user.id,
        questions: questions as any,
        answers: finalAnswers as any,
        score: scorePercent,
        total: questions.length,
        passed,
      });
    }
    setShowResult(true);
  };

  // Learning analysis
  const getAnalysis = () => {
    const correct = answers.filter((a, i) => a === questions[i].correct).length;
    const avgTime = questionTimeTaken.length > 0 ? questionTimeTaken.reduce((a, b) => a + b, 0) / questionTimeTaken.length : QUESTION_TIME;
    const totalTimeTaken = questionTimeTaken.reduce((a, b) => a + b, 0);

    // Fast + correct = high learning
    const correctWithSpeed = answers.map((a, i) => ({
      correct: a === questions[i].correct,
      time: questionTimeTaken[i] || QUESTION_TIME,
    }));

    const fastCorrect = correctWithSpeed.filter((q) => q.correct && q.time <= 20).length;
    const moderateCorrect = correctWithSpeed.filter((q) => q.correct && q.time > 20 && q.time <= 40).length;
    const slowCorrect = correctWithSpeed.filter((q) => q.correct && q.time > 40).length;
    const timedOut = answers.filter((a) => a === -1).length;

    // Learning percentage: weighted score
    const learningScore = Math.min(100, Math.round(
      (fastCorrect * 10 + moderateCorrect * 6 + slowCorrect * 3) / questions.length * 100 / 10
    ));

    // Confidence: fast answers (even wrong) show confidence
    const fastAnswers = questionTimeTaken.filter((t) => t <= 20).length;
    const confidence = Math.round((fastAnswers / questions.length) * 100);

    // Speed rating
    let speedRating: { label: string; emoji: string; color: string };
    if (avgTime <= 15) speedRating = { label: "Lightning Fast", emoji: "⚡", color: "text-yellow-500" };
    else if (avgTime <= 25) speedRating = { label: "Very Fast", emoji: "🚀", color: "text-green-500" };
    else if (avgTime <= 35) speedRating = { label: "Good Speed", emoji: "🏃", color: "text-blue-500" };
    else if (avgTime <= 50) speedRating = { label: "Moderate", emoji: "🚶", color: "text-muted-foreground" };
    else speedRating = { label: "Needs Improvement", emoji: "🐢", color: "text-destructive" };

    return {
      correct, avgTime, totalTimeTaken, learningScore, confidence,
      fastCorrect, moderateCorrect, slowCorrect, timedOut, speedRating,
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 md:h-10 md:w-10 animate-spin text-primary mx-auto mb-3" />
          <p className="text-base md:text-lg font-display font-bold">Loading quiz...</p>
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
            <p role="alert" className="text-base md:text-lg mb-4">{generationError || t("Could not prepare the quiz. Please try again.", "प्रश्नोत्तरी तैयार नहीं हो सकी। कृपया फिर से प्रयास करें।")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={onBack}>{t("Go Back", "वापस जाएँ")}</Button>
              <Button onClick={generateQuiz}>{t("Try Again", "फिर से प्रयास करें")}</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Review mode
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
          const timeTaken = questionTimeTaken[qi] || 0;
          const speed = getSpeedLabel(timeTaken);
          const timedOut = userAnswer === -1;

          return (
            <Card key={qi} className={`border-0 shadow-md ${isCorrect ? "ring-1 ring-success/30" : "ring-1 ring-destructive/30"}`}>
              <CardContent className="p-3 md:p-4 space-y-2">
                <div className="flex items-start gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-success flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 md:h-5 md:w-5 text-destructive flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 text-sm md:text-base font-medium leading-relaxed">
                    <span className="font-semibold text-primary">Q{qi + 1}.</span>{" "}
                    <QuestionContent>{q.question}</QuestionContent>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Timer className="h-3 w-3 text-muted-foreground" />
                    <span className={`text-[10px] md:text-xs font-medium ${speed.color}`}>
                      {timedOut ? "⏰ Timeout" : `${timeTaken}s`}
                    </span>
                  </div>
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
                  {timedOut && (
                    <div className="text-xs text-destructive font-medium">⏰ Not answered (timed out)</div>
                  )}
                </div>

                {q.explanation && (
                  <div className="ml-6 md:ml-7 mt-2 p-2.5 md:p-3 bg-accent/10 rounded-lg border border-accent/20">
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

  // Result screen with analysis
  if (showResult) {
    const analysis = getAnalysis();
    const scorePercent = Math.round((analysis.correct / questions.length) * 100);
    const passed = analysis.correct >= 10;

    return (
      <div className="max-w-md mx-auto p-2 space-y-4">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className={`border-0 shadow-2xl ${passed ? "ring-4 ring-success/30" : "ring-4 ring-destructive/30"}`}>
            <CardContent className="p-5 md:p-8 text-center">
              <div className="text-5xl md:text-6xl mb-3">{passed ? "🎉" : "📚"}</div>
              <h2 className="text-2xl md:text-3xl font-display font-black mb-2">
                {passed ? "Well Done!" : "Keep Going!"}
              </h2>
              <p className="text-4xl md:text-5xl font-display font-black gradient-text mb-1">{scorePercent}%</p>
              <p className="text-sm md:text-base text-muted-foreground">
                {analysis.correct}/{questions.length} correct
              </p>
              {!passed && (
                <p className="mt-2 text-xs md:text-sm text-destructive font-medium">
                  ⚠️ Need at least 10/15. Re-study and retry after 15 minutes.
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Speed & Learning Analysis */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-0 shadow-lg">
            <CardContent className="p-4 space-y-3">
              <h3 className="text-sm md:text-base font-display font-bold flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" /> Performance Analysis
              </h3>

              {/* Learning Score */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs md:text-sm">
                  <span className="flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-primary" /> Learning Score
                  </span>
                  <span className="font-bold text-primary">{analysis.learningScore}%</span>
                </div>
                <Progress value={analysis.learningScore} className="h-2" />
                <p className="text-[10px] md:text-xs text-muted-foreground">
                  Based on accuracy + speed combined
                </p>
              </div>

              {/* Confidence */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs md:text-sm">
                  <span className="flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-yellow-500" /> Confidence
                  </span>
                  <span className="font-bold">{analysis.confidence}%</span>
                </div>
                <Progress value={analysis.confidence} className="h-2" />
              </div>

              {/* Speed Rating */}
              <div className="flex items-center justify-between bg-muted/50 rounded-lg p-2.5 md:p-3">
                <span className="text-xs md:text-sm flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> Speed Rating
                </span>
                <span className={`text-xs md:text-sm font-bold ${analysis.speedRating.color}`}>
                  {analysis.speedRating.emoji} {analysis.speedRating.label}
                </span>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{Math.round(analysis.avgTime)}s</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Avg per question</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-primary">{formatTime(analysis.totalTimeTaken)}</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Total time</p>
                </div>
                <div className="bg-success/10 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-success">{analysis.fastCorrect}</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Fast & Correct</p>
                </div>
                <div className="bg-destructive/10 rounded-lg p-2.5 text-center">
                  <p className="text-lg md:text-xl font-display font-black text-destructive">{analysis.timedOut}</p>
                  <p className="text-[10px] md:text-xs text-muted-foreground">Timed Out</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Actions */}
        <div className="space-y-2">
          <Button onClick={() => setShowReview(true)} variant="outline" className="w-full h-10 md:h-11 text-sm md:text-base gap-2">
            <Info className="h-4 w-4" /> Review Answers & Explanations
          </Button>
          <Button onClick={() => onComplete(task.id, scorePercent, passed)} className="w-full h-10 md:h-11 text-sm md:text-base gradient-primary">
            Continue →
          </Button>
        </div>
      </div>
    );
  }

  // Quiz question screen
  const q = questions[currentQ];
  const totalPercent = (totalTime / (questions.length * TOTAL_TIME_PER_Q)) * 100;
  const qPercent = (questionTime / QUESTION_TIME) * 100;
  const isLowTime = questionTime <= 10;
  const isCriticalTime = totalTime <= 60;

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header with timers */}
      <div className="flex items-center justify-between mb-3 md:mb-4">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-xs md:text-sm">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div className="flex items-center gap-3">
          {/* Total timer */}
          <div className={`flex items-center gap-1 text-xs md:text-sm font-mono font-bold ${isCriticalTime ? "text-destructive animate-pulse" : "text-muted-foreground"}`}>
            <Clock className="h-3.5 w-3.5" />
            {formatTime(totalTime)}
          </div>
          <span className="text-xs md:text-sm font-bold text-muted-foreground">
            {currentQ + 1}/{questions.length}
          </span>
        </div>
      </div>

      {/* Overall progress */}
      <Progress value={((currentQ + 1) / questions.length) * 100} className="mb-2 h-1.5" />

      {/* Question timer bar */}
      <div className="mb-3 md:mb-4">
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
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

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
                <span className="font-bold text-primary">Q{currentQ + 1}.</span>
                <QuestionContent className="mt-1">{q.question}</QuestionContent>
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
                    disabled={revealed}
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

          {/* Timed out message */}
          {revealed && selectedAnswer === -1 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-0 shadow-md mb-3 md:mb-4 bg-destructive/5 border-l-4 border-l-destructive">
                <CardContent className="p-3 md:p-4">
                  <p className="text-xs md:text-sm font-medium text-destructive">⏰ Time's up! The correct answer was: {String.fromCharCode(65 + q.correct)}. {q.options[q.correct]}</p>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Explanation after answering */}
          {revealed && q.explanation && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-0 shadow-md mb-3 md:mb-4 bg-accent/5 border-l-4 border-l-accent">
                <CardContent className="p-3 md:p-4">
                  <div className="flex items-start gap-2">
                    <Info className="h-4 w-4 text-accent flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-accent mb-1">Explanation</p>
                      <div className="text-xs md:text-sm text-foreground/80 leading-relaxed">
                        <QuestionContent>{q.explanation}</QuestionContent>
                      </div>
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
