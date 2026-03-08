import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { CalendarIcon, Clock, Loader2, BookOpen, Target, Languages } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

const EXAMS = [
  // Engineering & Medical
  "JEE Main", "JEE Advanced", "NEET", "GATE",
  // Civil Services & State PCS
  "UPSC CSE", "UPSC IES", "UPPSC PCS", "BPSC", "MPPSC", "RPSC RAS",
  // SSC Exams
  "SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD Constable", "SSC CPO", "SSC Stenographer",
  // Banking & Insurance
  "IBPS PO", "IBPS Clerk", "IBPS SO", "SBI PO", "SBI Clerk", "RBI Grade B", "LIC AAO", "NIACL AO",
  // Railway
  "RRB NTPC", "RRB Group D", "RRB ALP", "RRB JE",
  // Teaching
  "UPTET", "CTET", "SUPER TET", "KVS PGT/TGT", "NVS PGT/TGT", "DSSSB TGT/PGT",
  // UP State Exams
  "UP Police Constable (UPP)", "UP SI", "UP Lekhpal", "UP VDO", "UP RO/ARO", "UP Junior Assistant",
  // Other State Police
  "Bihar Police SI", "MP Police Constable", "Rajasthan Police Constable", "Delhi Police Constable",
  // Defence
  "NDA", "CDS", "AFCAT",
  // Law & Management
  "CAT", "CLAT", "MAT", "XAT",
  // Research & Academic
  "UGC NET", "CSIR NET",
  // Other Central Exams
  "DRDO MTS", "FCI Manager", "EPFO Assistant", "ESIC UDC",
];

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
  const [loading, setLoading] = useState(false);
  const [examCount, setExamCount] = useState(0);
  const [checkingLimit, setCheckingLimit] = useState(true);

  const daysRemaining = examDate ? differenceInDays(examDate, new Date()) : 0;

  useEffect(() => {
    checkExamLimit();
  }, [user]);

  const checkExamLimit = async () => {
    if (!user) return;
    const { count } = await supabase
      .from("exams")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);
    setExamCount(count || 0);
    setCheckingLimit(false);
  };

  const handleCreate = async () => {
    if (!user || !examDate) return;

    if (examCount >= 3) {
      toast({
        title: "Limit Reached ⚠️",
        description: "You can prepare for maximum 3 exams. Please complete or remove an existing exam first.",
        variant: "destructive",
      });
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

      toast({ title: "Creating study plan... 📅", description: "Building your personalized daily schedule" });

      const planRes = await supabase.functions.invoke("generate-study-plan", {
        body: {
          examId: exam.id,
          examName,
          examDate: format(examDate, "yyyy-MM-dd"),
          hoursPerDay: parseInt(hoursPerDay),
          daysPerWeek: parseInt(daysPerWeek),
          medium,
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
      <div className="min-h-screen bg-background p-4 md:p-8 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="text-5xl mb-4">📚</div>
            <h2 className="text-2xl font-display font-black mb-2">Exam Limit Reached</h2>
            <p className="text-muted-foreground mb-6">
              You're already preparing for 3 exams. Complete or remove one to add a new exam.
            </p>
            <Button onClick={() => navigate("/dashboard")} className="gradient-primary">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-display font-black gradient-text mb-2">Set Up Your Exam 🎯</h1>
          <p className="text-muted-foreground mb-8">Let's create your personalized study plan ({examCount}/3 exams)</p>

          {/* Progress steps */}
          <div className="flex gap-2 mb-8">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className={cn(
                "h-2 flex-1 rounded-full transition-all",
                s <= step ? "gradient-primary" : "bg-muted"
              )} />
            ))}
          </div>

          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-6 w-6 text-primary" />
                    Choose Your Exam
                  </CardTitle>
                  <CardDescription>Select the competitive exam you're preparing for</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select value={examName} onValueChange={setExamName}>
                    <SelectTrigger className="h-12 text-base">
                      <SelectValue placeholder="Select an exam..." />
                    </SelectTrigger>
                    <SelectContent>
                      {EXAMS.map((exam) => (
                        <SelectItem key={exam} value={exam}>{exam}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={() => setStep(2)}
                    disabled={!examName}
                    className="w-full h-12 gradient-primary text-lg"
                  >
                    Next →
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Languages className="h-6 w-6 text-secondary" />
                    Select Medium
                  </CardTitle>
                  <CardDescription>Choose the language for your syllabus and quizzes</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: "english", label: "English", emoji: "🇬🇧" },
                      { value: "hindi", label: "हिंदी (Hindi)", emoji: "🇮🇳" },
                    ].map((lang) => (
                      <button
                        key={lang.value}
                        onClick={() => setMedium(lang.value)}
                        className={cn(
                          "p-4 rounded-xl border-2 text-center transition-all",
                          medium === lang.value
                            ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        <span className="text-3xl block mb-2">{lang.emoji}</span>
                        <span className="font-display font-bold">{lang.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1 h-12">← Back</Button>
                    <Button onClick={() => setStep(3)} className="flex-1 h-12 gradient-primary text-lg">
                      Next →
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarIcon className="h-6 w-6 text-secondary" />
                    When is your exam?
                  </CardTitle>
                  <CardDescription>We'll plan your study schedule based on this date</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full h-12 justify-start text-left text-base", !examDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-5 w-5" />
                        {examDate ? format(examDate, "PPP") : "Pick your exam date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={examDate}
                        onSelect={setExamDate}
                        disabled={(date) => date < new Date()}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>

                  {examDate && daysRemaining > 0 && (
                    <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="p-4 rounded-xl gradient-cool text-primary-foreground text-center">
                      <p className="text-4xl font-display font-black">{daysRemaining}</p>
                      <p className="text-sm opacity-90">days remaining</p>
                    </motion.div>
                  )}

                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(2)} className="flex-1 h-12">← Back</Button>
                    <Button onClick={() => setStep(4)} disabled={!examDate || daysRemaining <= 0} className="flex-1 h-12 gradient-primary text-lg">
                      Next →
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-6 w-6 text-accent" />
                    Your Availability
                  </CardTitle>
                  <CardDescription>How much time can you dedicate to studying?</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Hours per day</label>
                    <Select value={hoursPerDay} onValueChange={setHoursPerDay}>
                      <SelectTrigger className="h-12 text-base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5,6,7,8,10,12].map((h) => (
                          <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Days per week</label>
                    <Select value={daysPerWeek} onValueChange={setDaysPerWeek}>
                      <SelectTrigger className="h-12 text-base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[3,4,5,6,7].map((d) => (
                          <SelectItem key={d} value={String(d)}>{d} days</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="p-4 rounded-xl bg-muted text-center">
                    <p className="text-sm text-muted-foreground">Total study time</p>
                    <p className="text-2xl font-display font-bold text-foreground">
                      {Math.round(daysRemaining * (parseInt(daysPerWeek) / 7) * parseInt(hoursPerDay))} hours
                    </p>
                    <p className="text-xs text-muted-foreground">across {daysRemaining} days</p>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(3)} className="flex-1 h-12">← Back</Button>
                    <Button onClick={handleCreate} disabled={loading} className="flex-1 h-12 gradient-primary text-lg">
                      {loading ? <Loader2 className="animate-spin mr-2" /> : <BookOpen className="mr-2" />}
                      {loading ? "Generating Plan..." : "Generate My Plan 🚀"}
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
