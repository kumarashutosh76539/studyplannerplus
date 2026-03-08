import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { CalendarIcon, Clock, Loader2, BookOpen, Target, Languages, Home, LogOut, Heart } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

const EXAMS = [
  "JEE Main", "JEE Advanced", "NEET", "GATE",
  "UPSC CSE", "UPSC IES", "UPPSC PCS", "BPSC", "MPPSC", "RPSC RAS",
  "SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD Constable", "SSC CPO", "SSC Stenographer",
  "IBPS PO", "IBPS Clerk", "IBPS SO", "SBI PO", "SBI Clerk", "RBI Grade B", "LIC AAO", "NIACL AO",
  "RRB NTPC", "RRB Group D", "RRB ALP", "RRB JE",
  "UPTET", "CTET", "SUPER TET", "KVS PGT/TGT", "NVS PGT/TGT", "DSSSB TGT/PGT",
  "UP Police Constable (UPP)", "UP SI", "UP Lekhpal", "UP VDO", "UP RO/ARO", "UP Junior Assistant",
  "Bihar Police SI", "MP Police Constable", "Rajasthan Police Constable", "Delhi Police Constable",
  "NDA", "CDS", "AFCAT",
  "CAT", "CLAT", "MAT", "XAT",
  "UGC NET", "CSIR NET",
  "DRDO MTS", "FCI Manager", "EPFO Assistant", "ESIC UDC",
];

const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const ExamSetup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [examName, setExamName] = useState("");
  const [examDate, setExamDate] = useState<Date>();
  const [hoursPerDay, setHoursPerDay] = useState("4");
  const [daysPerWeek, setDaysPerWeek] = useState("6");
  const [medium, setMedium] = useState("english");
  const [restDays, setRestDays] = useState<string[]>(["Sunday"]);
  const [loading, setLoading] = useState(false);
  const [examCount, setExamCount] = useState(0);
  const [checkingLimit, setCheckingLimit] = useState(true);
  const [showFocusAdvice, setShowFocusAdvice] = useState(false);
  const [adviceConfirmed, setAdviceConfirmed] = useState(false);

  const daysRemaining = examDate ? differenceInDays(examDate, new Date()) : 0;
  const totalSteps = parseInt(daysPerWeek) < 7 ? 5 : 4;

  useEffect(() => { checkExamLimit(); }, [user]);

  // Sync rest days with daysPerWeek
  useEffect(() => {
    const studyDays = parseInt(daysPerWeek);
    const restCount = 7 - studyDays;
    if (restCount === 0) {
      setRestDays([]);
    } else if (restDays.length !== restCount) {
      // Default rest days
      const defaults = ["Sunday", "Saturday", "Friday", "Thursday", "Wednesday", "Tuesday", "Monday"];
      setRestDays(defaults.slice(0, restCount));
    }
  }, [daysPerWeek]);

  const checkExamLimit = async () => {
    if (!user) return;
    const { count } = await supabase
      .from("exams").select("*", { count: "exact", head: true }).eq("user_id", user.id);
    setExamCount(count || 0);
    setCheckingLimit(false);
  };

  const toggleRestDay = (day: string) => {
    const restCount = 7 - parseInt(daysPerWeek);
    setRestDays((prev) => {
      if (prev.includes(day)) {
        return prev.filter((d) => d !== day);
      }
      if (prev.length >= restCount) {
        return [...prev.slice(1), day];
      }
      return [...prev, day];
    });
  };

  const handleCreate = async () => {
    if (!user || !examDate) return;
    if (examCount >= 3) {
      toast({ title: "Limit Reached ⚠️", description: "Max 3 exams allowed.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data: exam, error } = await supabase.from("exams").insert({
        user_id: user.id,
        exam_name: examName,
        exam_date: format(examDate, "yyyy-MM-dd"),
        hours_per_day: parseInt(hoursPerDay),
        days_per_week: parseInt(daysPerWeek),
        medium,
        status: "generating",
      }).select().single();

      if (error) throw error;

      toast({ title: "Generating syllabus... 🧠", description: "AI is loading the syllabus for " + examName });

      const syllabusRes = await supabase.functions.invoke("generate-syllabus", {
        body: { examName, examId: exam.id, medium },
      });
      if (syllabusRes.error) throw new Error("Failed to generate syllabus");

      toast({ title: "Creating study plan... 📅", description: "Building your daily schedule" });

      const planRes = await supabase.functions.invoke("generate-study-plan", {
        body: {
          examId: exam.id, examName,
          examDate: format(examDate, "yyyy-MM-dd"),
          hoursPerDay: parseInt(hoursPerDay),
          daysPerWeek: parseInt(daysPerWeek),
          medium,
          restDays: parseInt(daysPerWeek) < 7 ? restDays : [],
        },
      });
      if (planRes.error) throw new Error("Failed to generate study plan");

      toast({ title: "All set! 🎉", description: "Your study plan is ready!" });
      navigate("/dashboard");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (checkingLimit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (examCount >= 3) {
    return (
      <div className="min-h-screen bg-background p-4 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <div className="text-4xl mb-3">📚</div>
            <h2 className="text-xl font-display font-black mb-2">Exam Limit Reached</h2>
            <p className="text-sm text-muted-foreground mb-4">
              You're already preparing for 3 exams. Remove one to add a new one.
            </p>
            <Button onClick={() => navigate("/dashboard")} className="gradient-primary h-11 w-full">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (examCount > 0 && !adviceConfirmed) {
    return (
      <div className="min-h-screen bg-background p-4 flex items-center justify-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Card className="max-w-md w-full border-0 shadow-lg">
            <CardContent className="p-8 text-center space-y-5">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              >
                <Heart className="h-14 w-14 text-destructive mx-auto" fill="hsl(var(--destructive))" />
              </motion.div>

              <div>
                <h2 className="text-xl font-display font-black text-foreground mb-2">
                  A Gentle Reminder 💛
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  You already have <span className="font-bold text-foreground">{examCount} exam{examCount > 1 ? "s" : ""}</span> in your plan.
                  Remember — <span className="font-semibold text-primary">one goal, fully focused, is easier to achieve</span> than
                  juggling many at once.
                </p>
              </div>

              <div className="bg-muted/50 rounded-xl p-4">
                <p className="text-xs text-muted-foreground italic leading-relaxed">
                  "The man who chases two rabbits catches neither."
                  <br />
                  <span className="text-[10px] not-italic">— Stay focused, stay winning 🏆</span>
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <Button
                  onClick={() => navigate("/dashboard")}
                  className="gradient-primary h-12 w-full font-bold"
                >
                  🎯 Stay Focused on Current Exam
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setAdviceConfirmed(true)}
                  className="h-11 w-full text-muted-foreground hover:text-foreground"
                >
                  I still want to add a new exam
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const handleNext = () => {
    if (step === 4 && parseInt(daysPerWeek) < 7) {
      setStep(5); // go to rest day selection
    } else if (step === 4) {
      handleCreate();
    } else if (step === 5) {
      handleCreate();
    } else {
      setStep(step + 1);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-lg mx-auto pt-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-xl font-display font-extrabold tracking-tight text-foreground">Set Up Your Exam</h1>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground">
                <Home className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={async () => { await supabase.auth.signOut(); navigate("/auth"); }} className="text-muted-foreground hover:text-destructive">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-5 tracking-wide">Personalized study plan · {examCount}/3 exams</p>

          {/* Progress */}
          <div className="flex gap-1.5 mb-6">
            {Array.from({ length: totalSteps }).map((_, s) => (
              <div key={s} className={cn("h-1.5 flex-1 rounded-full transition-all", s < step ? "gradient-primary" : "bg-muted")} />
            ))}
          </div>

          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="h-5 w-5 text-primary" /> Choose Your Exam
                  </CardTitle>
                  <CardDescription className="text-xs">Select the exam you're preparing for</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Select value={examName} onValueChange={setExamName}>
                    <SelectTrigger className="h-11 text-sm">
                      <SelectValue placeholder="Select an exam..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {EXAMS.map((exam) => (
                        <SelectItem key={exam} value={exam}>{exam}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={() => setStep(2)} disabled={!examName} className="w-full h-11 gradient-primary">
                    Next →
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Languages className="h-5 w-5 text-secondary" /> Select Medium
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: "english", label: "English", emoji: "🇬🇧" },
                      { value: "hindi", label: "हिंदी", emoji: "🇮🇳" },
                    ].map((lang) => (
                      <button
                        key={lang.value}
                        onClick={() => setMedium(lang.value)}
                        className={cn(
                          "p-3 rounded-xl border-2 text-center transition-all",
                          medium === lang.value
                            ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        <span className="text-2xl block mb-1">{lang.emoji}</span>
                        <span className="font-display font-bold text-sm">{lang.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1 h-11">← Back</Button>
                    <Button onClick={() => setStep(3)} className="flex-1 h-11 gradient-primary">Next →</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarIcon className="h-5 w-5 text-secondary" /> Exam Date / Expected Exam Date
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full h-11 justify-start text-left text-sm", !examDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {examDate ? format(examDate, "PPP") : "Pick your exam / expected exam date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single" selected={examDate} onSelect={setExamDate}
                        disabled={(date) => date < new Date()} initialFocus className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                  {examDate && daysRemaining > 0 && (
                    <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="p-3 rounded-xl gradient-cool text-primary-foreground text-center">
                      <p className="text-3xl font-display font-black">{daysRemaining}</p>
                      <p className="text-xs opacity-90">days remaining</p>
                    </motion.div>
                  )}
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(2)} className="flex-1 h-11">← Back</Button>
                    <Button onClick={() => setStep(4)} disabled={!examDate || daysRemaining <= 0} className="flex-1 h-11 gradient-primary">Next →</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Clock className="h-5 w-5 text-accent" /> Your Availability
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-xs font-medium mb-1.5 block">Hours per day</label>
                    <Select value={hoursPerDay} onValueChange={setHoursPerDay}>
                      <SelectTrigger className="h-11 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5,6,7,8,10,12].map((h) => (
                          <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1.5 block">Days per week</label>
                    <Select value={daysPerWeek} onValueChange={setDaysPerWeek}>
                      <SelectTrigger className="h-11 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[3,4,5,6,7].map((d) => (
                          <SelectItem key={d} value={String(d)}>{d} days</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="p-3 rounded-xl bg-muted text-center">
                    <p className="text-xs text-muted-foreground">Total study time</p>
                    <p className="text-xl font-display font-bold text-foreground">
                      {Math.round(daysRemaining * (parseInt(daysPerWeek) / 7) * parseInt(hoursPerDay))} hours
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(3)} className="flex-1 h-11">← Back</Button>
                    <Button onClick={handleNext} disabled={loading} className="flex-1 h-11 gradient-primary">
                      {parseInt(daysPerWeek) < 7 ? "Next →" : (
                        loading ? <><Loader2 className="animate-spin mr-1 h-4 w-4" /> Generating...</> : <><BookOpen className="mr-1 h-4 w-4" /> Generate Plan 🚀</>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    🛋️ Choose Your Rest Days
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Select {7 - parseInt(daysPerWeek)} day{7 - parseInt(daysPerWeek) > 1 ? "s" : ""} to rest each week
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_DAYS.map((day) => {
                      const isSelected = restDays.includes(day);
                      return (
                        <button
                          key={day}
                          onClick={() => toggleRestDay(day)}
                          className={cn(
                            "flex items-center gap-2 p-3 rounded-xl border-2 text-left text-sm transition-all",
                            isSelected
                              ? "border-accent bg-accent/10 font-bold"
                              : "border-border hover:border-accent/50"
                          )}
                        >
                          <Checkbox checked={isSelected} className="pointer-events-none" />
                          {day}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center">
                    {restDays.length}/{7 - parseInt(daysPerWeek)} rest days selected
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(4)} className="flex-1 h-11">← Back</Button>
                    <Button
                      onClick={handleCreate}
                      disabled={loading || restDays.length !== (7 - parseInt(daysPerWeek))}
                      className="flex-1 h-11 gradient-primary"
                    >
                      {loading ? <><Loader2 className="animate-spin mr-1 h-4 w-4" /> Generating...</> : <><BookOpen className="mr-1 h-4 w-4" /> Generate Plan 🚀</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ExamSetup;
