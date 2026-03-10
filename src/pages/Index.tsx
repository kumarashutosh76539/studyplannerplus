import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { GraduationCap, BookOpen, Brain, Target, Sparkles } from "lucide-react";

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate("/dashboard");
  }, [user, loading]);

  return (
    <div className="min-h-[100dvh] bg-background overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-card/80 backdrop-blur-lg border-b border-border/50 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-8 w-8 rounded-xl" />
          <span className="font-display font-extrabold text-[17px] gradient-text tracking-tight">StudyPlanner+</span>
        </div>
        <Button
          onClick={() => navigate("/auth")}
          size="sm"
          className="h-9 px-4 text-sm font-bold rounded-xl"
        >
          Sign In
        </Button>
      </header>

      <div className="max-w-lg mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, delay: 0.15 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-[1.25rem] gradient-primary mb-5"
          >
            <GraduationCap className="w-11 h-11 text-primary-foreground" />
          </motion.div>

          <h1 className="text-3xl md:text-4xl font-display font-black text-foreground mb-2">
            Study Smarter,<br />
            <span className="gradient-text">Score Higher</span>
          </h1>
          <p className="text-base text-muted-foreground mb-6 max-w-sm mx-auto leading-relaxed">
            Smart study plans for Indian competitive exams. Ace JEE, NEET, UPSC & more! 🚀
          </p>

          <Button
            onClick={() => navigate("/auth")}
            size="lg"
            className="w-full max-w-xs h-12 text-base font-display font-bold rounded-xl shadow-lg mb-8"
          >
            <Sparkles className="mr-2 h-5 w-5" /> Get Started Free
          </Button>

          {/* Feature cards */}
          <div className="space-y-3 mt-4">
            {[
              { icon: Brain, title: "Smart Syllabus", desc: "Auto-loads full syllabus for your exam", color: "text-primary" },
              { icon: Target, title: "Daily Plans", desc: "Personalized day-by-day study schedule", color: "text-secondary" },
              { icon: BookOpen, title: "Smart Quizzes", desc: "10 MCQs daily to test your knowledge", color: "text-accent" },
            ].map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="bg-card rounded-xl p-4 flex items-start gap-3 shadow-sm border border-border/50 text-left"
              >
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <f.icon className={`h-5 w-5 ${f.color}`} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-foreground text-sm">{f.title}</h3>
                  <p className="text-muted-foreground text-xs mt-0.5">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Index;
