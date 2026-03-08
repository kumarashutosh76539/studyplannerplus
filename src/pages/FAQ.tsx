import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronDown, ChevronRight, HelpCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const faqs = [
  {
    q: "How does StudyPlanner+ create my study plan?",
    a: "When you add an exam, we generate a personalized day-by-day study plan based on your exam date, available study hours, days per week, and the complete syllabus. Each day is assigned specific topics so you cover everything before the exam."
  },
  {
    q: "How do I mark a topic as completed?",
    a: "Go to 'Today's Progress' and click 'Mark Done' on your scheduled topic. You'll need to pass a short quiz to confirm your understanding. If you score 60% or above, the topic is marked complete."
  },
  {
    q: "What happens if I fail the quiz?",
    a: "Don't worry! If you score below 60%, the topic is marked for re-study. You can retry the quiz after 2 hours. Use this time to review the topic using the AI Study Plan feature."
  },
  {
    q: "What is the Daily Test?",
    a: "After completing a topic quiz, a 30-question test is automatically generated based on your day's topics. It includes a timer, and your performance (learning score, speed, confidence) is tracked over time in the Stats page."
  },
  {
    q: "Can I study topics from future dates?",
    a: "The app focuses on today's scheduled topics to keep you on track. However, you can view your complete study plan in 'My Exams' to see upcoming topics."
  },
  {
    q: "How does the AI Study Plan work?",
    a: "Click on any topic or the 'AI Study Plan' button to get a detailed, structured study guide generated specifically for that topic. You can save these plans for later reference."
  },
  {
    q: "Can I add multiple exams?",
    a: "Yes! You can prepare for multiple exams simultaneously. Each exam gets its own syllabus, study plan, and progress tracking."
  },
  {
    q: "What is the Bookmark feature?",
    a: "You can bookmark important topics for quick access later. All bookmarked topics are available in the 'Bookmarks' section with optional notes."
  },
  {
    q: "How is my learning score calculated?",
    a: "Your learning score considers both accuracy and speed. Fast correct answers score higher than slow ones. This helps measure how well you've truly learned the material."
  },
  {
    q: "Is my data safe?",
    a: "Yes, your data is securely stored and only accessible to you. We use industry-standard security practices. Read our Privacy Policy for more details."
  },
  {
    q: "Can I change my exam date after setup?",
    a: "Currently, you would need to set up the exam again with the new date. We recommend planning carefully when setting your exam date."
  },
  {
    q: "The app is not loading properly. What should I do?",
    a: "Try refreshing the page or clearing your browser cache. If the issue persists, try logging out and logging back in. Contact us if the problem continues."
  },
];

const FAQ = () => {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <HelpCircle className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-display font-black gradient-text">FAQ</h1>
      </div>
      <p className="text-sm text-muted-foreground">Frequently asked questions about StudyPlanner+</p>

      <div className="space-y-2">
        {faqs.map((faq, i) => (
          <Card key={i} className="border-0 shadow-sm overflow-hidden">
            <button
              onClick={() => setOpenIndex(openIndex === i ? null : i)}
              className="w-full text-left p-3 md:p-4 flex items-start gap-2"
            >
              <span className="flex-shrink-0 mt-0.5">
                {openIndex === i ? (
                  <ChevronDown className="h-4 w-4 text-primary" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
              </span>
              <span className={`text-sm font-medium leading-snug ${openIndex === i ? "text-primary" : "text-foreground"}`}>
                {faq.q}
              </span>
            </button>
            <AnimatePresence>
              {openIndex === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pl-9">
                    <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default FAQ;
