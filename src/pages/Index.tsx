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
    <div className="min-h-screen gradient-primary overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 py-12 md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
            className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-sm mb-6"
          >
            <GraduationCap className="w-14 h-14 text-primary-foreground" />
          </motion.div>

          <h1 className="text-5xl md:text-7xl font-display font-black text-primary-foreground mb-4">
            StudyPlanner+
          </h1>
          <p className="text-xl md:text-2xl text-primary-foreground/80 mb-8 max-w-xl mx-auto">
            Smart study plans for Indian competitive exams. Ace JEE, NEET, UPSC & more! 🚀
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-16">
            <Button
              onClick={() => navigate("/auth")}
              size="lg"
              className="bg-white text-primary hover:bg-white/90 text-lg px-8 h-14 font-display font-bold shadow-xl"
            >
              <Sparkles className="mr-2 h-5 w-5" /> Get Started Free
            </Button>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            {[
              { icon: Brain, title: "Smart Syllabus", desc: "Auto-loads full syllabus for your exam" },
              { icon: Target, title: "Daily Plans", desc: "Personalized day-by-day study schedule" },
              { icon: BookOpen, title: "Smart Quizzes", desc: "10 MCQs daily to test your knowledge" },
            ].map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.15 }}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 text-left"
              >
                <f.icon className="h-8 w-8 text-primary-foreground mb-3" />
                <h3 className="font-display font-bold text-primary-foreground text-lg">{f.title}</h3>
                <p className="text-primary-foreground/70 text-sm mt-1">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Index;
