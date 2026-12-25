import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import BrandLogo from "@/components/BrandLogo";
import {
  GraduationCap, BookOpen, Brain, Target, CheckCircle2, 
  BarChart3, Users, TrendingUp, Clock, Zap, Star,
  ArrowRight, ChevronRight, Play, Shield, Award,
  Calendar, FileText, MessageCircle, Timer, Lightbulb,
  TrendingDown, AlertCircle, Sparkles, Download,
  CheckCircle, XCircle, LayoutDashboard, ClipboardList,
  BookMarked, Trophy
} from "lucide-react";
import Seo from "@/components/Seo";
import { useLanguage } from "@/contexts/LanguageContext";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    import("@/lib/referral").then(m => m.captureReferralFromUrl());
  }, []);

  useEffect(() => {
    if (!loading && user) navigate("/dashboard");
  }, [user, loading]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleGetStarted = () => {
    navigate("/auth?mode=register");
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950" style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}>
      <Seo 
        title="StudyPlanner+ | Smart Study Plans for Competitive Exams" 
        description="AI-powered study planner for JEE, NEET, UPSC & 15+ competitive exams. Get personalized study plans, daily quizzes, mock tests & instant doubt solving." 
        path="/" 
      />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <BrandLogo size={32} animated />
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                onClick={() => navigate("/auth?mode=login")}
                className="text-sm font-semibold"
              >
                {t("Sign In", "साइन इन")}
              </Button>
              <Button 
                onClick={handleGetStarted}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-6 h-10 rounded-full shadow-lg shadow-blue-600/30"
              >
                {t("Get Started Free", "फ्री में शुरू करें")}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-20 pb-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-blue-950 dark:to-gray-950 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 right-10 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-10 w-96 h-96 bg-purple-400/20 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-pink-600/10 backdrop-blur-sm border border-blue-600/20 text-blue-700 dark:text-blue-300 text-sm font-bold mb-8 shadow-lg"
            >
              <Sparkles className="h-4 w-4" />
              <span>{t("Trusted by 50,000+ Students across India", "भारत भर में 50,000+ छात्रों द्वारा भरोसेमंद")}</span>
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-black text-gray-900 dark:text-white mb-6 leading-[1.1]"
              style={{ fontFamily: "'Space Grotesk', 'Outfit', sans-serif" }}
            >
              {t("Stop Guessing.", "अनुमान लगाना बंद करें।")}{" "}
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                {t("Start Winning.", "जीतना शुरू करें।")}
              </span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl text-gray-600 dark:text-gray-300 mb-10 max-w-3xl mx-auto leading-relaxed"
            >
              {t(
                "AI-powered study planner that tells you exactly what to study, when to study, and how to ace JEE, NEET, UPSC & 15+ competitive exams.",
                "AI-संचालित स्टडी प्लानर जो आपको बताता है कि क्या पढ़ना है, कब पढ़ना है, और JEE, NEET, UPSC और 15+ प्रतियोगी परीक्षाओं में कैसे सफल होना है।"
              )}
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4 justify-center mb-12"
            >
              <Button 
                onClick={handleGetStarted}
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-lg h-16 px-10 rounded-full shadow-2xl shadow-blue-600/40 transition-all hover:scale-105"
              >
                <Sparkles className="h-5 w-5 mr-2" />
                {t("Create My Free Study Plan", "मेरा फ्री स्टडी प्लान बनाएं")}
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
              <Button 
                variant="outline"
                size="lg"
                onClick={() => {
                  const element = document.getElementById('how-it-works');
                  element?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="font-bold text-lg h-16 px-10 rounded-full border-2 border-gray-300 dark:border-gray-700 hover:border-blue-600 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
              >
                <Play className="h-5 w-5 mr-2" />
                {t("Watch How It Works", "कैसे काम करता है देखें")}
              </Button>
            </motion.div>

            {/* Trust Badges */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-600 dark:text-gray-400 font-semibold"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span>{t("100% Free Forever", "हमेशा के लिए 100% फ्री")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                <span>{t("No Credit Card Required", "कोई क्रेडिट कार्ड की जरूरत नहीं")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5 text-purple-600" />
                <span>{t("Works Offline as PWA", "PWA के रूप में ऑफलाइन काम करे")}</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-950">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-black text-gray-900 dark:text-white mb-6" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {t("Sound Familiar?", "परिचित लगता है?")}
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              {t(
                "Every student faces these problems. StudyPlanner+ solves them all.",
                "हर छात्र इन समस्याओं का सामना करता है। StudyPlanner+ इन सभी को हल करता है।"
              )}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Problems */}
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-red-600 dark:text-red-400 mb-6 flex items-center gap-3">
                <XCircle className="h-7 w-7" />
                {t("Without StudyPlanner+", "StudyPlanner+ के बिना")}
              </h3>
              {[
                {
                  icon: AlertCircle,
                  title: t("Confused about what to study", "क्या पढ़ना है इसमें भ्रम"),
                  desc: t("Waste hours planning instead of studying", "पढ़ने की जगह प्लानिंग में घंटे बर्बाद")
                },
                {
                  icon: TrendingDown,
                  title: t("Can't cover full syllabus", "पूरा सिलेबस कवर नहीं कर पाते"),
                  desc: t("Topics left untouched before exam", "परीक्षा से पहले टॉपिक छूट जाते हैं")
                },
                {
                  icon: Clock,
                  title: t("No daily practice routine", "दैनिक अभ्यास की कोई दिनचर्या नहीं"),
                  desc: t("Read once, forget by exam day", "एक बार पढ़ा, परीक्षा के दिन भूल गए")
                },
                {
                  icon: Brain,
                  title: t("Doubts pile up unsolved", "संदेह अनसुलझे रह जाते हैं"),
                  desc: t("Wait for tutor, lose momentum", "ट्यूटर का इंतजार, गति खो देते हैं")
                }
              ].map((problem, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-4 p-5 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50"
                >
                  <problem.icon className="h-6 w-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">{problem.title}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{problem.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Solutions */}
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-green-600 dark:text-green-400 mb-6 flex items-center gap-3">
                <CheckCircle className="h-7 w-7" />
                {t("With StudyPlanner+", "StudyPlanner+ के साथ")}
              </h3>
              {[
                {
                  icon: Brain,
                  title: t("AI creates your daily schedule", "AI आपका दैनिक शेड्यूल बनाता है"),
                  desc: t("Know exactly what to study each day", "हर दिन बिल्कुल सही पता कि क्या पढ़ना है")
                },
                {
                  icon: Target,
                  title: t("100% syllabus coverage guaranteed", "100% सिलेबस कवरेज की गारंटी"),
                  desc: t("Every topic tracked and completed", "हर विषय ट्रैक और पूरा किया गया")
                },
                {
                  icon: Zap,
                  title: t("Daily quizzes lock learning", "दैनिक क्विज़ सीखना लॉक करती हैं"),
                  desc: t("Test retention, remember more", "याद रखने का परीक्षण, अधिक याद रखें")
                },
                {
                  icon: MessageCircle,
                  title: t("24/7 instant doubt solver", "24/7 तुरंत संदेह समाधानकर्ता"),
                  desc: t("Get answers in seconds, keep moving", "सेकंडों में उत्तर पाएं, आगे बढ़ते रहें")
                }
              ].map((solution, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-4 p-5 rounded-xl bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/50"
                >
                  <solution.icon className="h-6 w-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">{solution.title}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{solution.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-16 text-center"
          >
            <Button 
              onClick={handleGetStarted}
              size="lg"
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold text-lg h-14 px-10 rounded-full shadow-xl"
            >
              <Sparkles className="h-5 w-5 mr-2" />
              {t("Start Solving Problems Free", "समस्याओं को हल करना शुरू करें फ्री में")}
            </Button>
          </motion.div>
        </div>
      </section>

      {/* How It Works - Detailed */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl font-black text-gray-900 dark:text-white mb-6" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {t("How StudyPlanner+ Works", "StudyPlanner+ कैसे काम करता है")}
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              {t(
                "From signup to exam success in 4 simple steps",
                "साइनअप से लेकर परीक्षा की सफलता तक 4 सरल चरणों में"
              )}
            </p>
          </div>

          <div className="space-y-24">
            {/* Step 1 */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="grid lg:grid-cols-2 gap-12 items-center"
            >
              <div className="order-2 lg:order-1">
                <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold mb-6">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm">1</span>
                  {t("STEP ONE", "पहला कदम")}
                </div>
                <h3 className="text-3xl font-black text-gray-900 dark:text-white mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {t("Choose Your Target Exam", "अपनी लक्षित परीक्षा चुनें")}
                </h3>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                  {t(
                    "Select from 15+ competitive exams including JEE Main, NEET UG, UPSC CSE, SSC CGL, CAT, GATE, NDA, Bank PO, and more. Set your exam date and available study hours.",
                    "JEE Main, NEET UG, UPSC CSE, SSC CGL, CAT, GATE, NDA, Bank PO और अधिक सहित 15+ प्रतियोगी परीक्षाओं में से चुनें। अपनी परीक्षा की तारीख और उपलब्ध अध्ययन घंटे सेट करें।"
                  )}
                </p>
                <ul className="space-y-3">
                  {[
                    t("15+ competitive exams supported", "15+ प्रतियोगी परीक्षाएं समर्थित"),
                    t("Optional subjects & paper types", "वैकल्पिक विषय और पेपर प्रकार"),
                    t("Language preference (English/Hindi)", "भाषा वरीयता (अंग्रेजी/हिंदी)")
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-blue-600 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="order-1 lg:order-2">
                <div className="bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 rounded-2xl p-8 border-2 border-blue-200 dark:border-blue-800 shadow-2xl">
                  <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-lg">
                    <GraduationCap className="h-16 w-16 text-blue-600 mb-4" />
                    <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t("Exam Selection", "परीक्षा चयन")}</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                      {t("Pick your exam and we'll handle the rest", "अपनी परीक्षा चुनें और हम बाकी संभाल लेंगे")}
                    </p>
                    <div className="space-y-2">
                      {["JEE Main", "NEET UG", "UPSC CSE", "SSC CGL", "GATE"].map((exam, i) => (
                        <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                          <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{exam}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Step 2 */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="grid lg:grid-cols-2 gap-12 items-center"
            >
              <div>
                <div className="bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-950 dark:to-pink-950 rounded-2xl p-8 border-2 border-purple-200 dark:border-purple-800 shadow-2xl">
                  <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-lg">
                    <Brain className="h-16 w-16 text-purple-600 mb-4" />
                    <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t("AI Study Plan", "AI स्टडी प्लान")}</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                      {t("Personalized schedule generated instantly", "व्यक्तिगत शेड्यूल तुरंत उत्पन्न")}
                    </p>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border border-purple-200 dark:border-purple-800">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">Day 1</span>
                        <span className="text-xs text-purple-600 dark:text-purple-400">Physics: Mechanics</span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border border-purple-200 dark:border-purple-800">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">Day 2</span>
                        <span className="text-xs text-purple-600 dark:text-purple-400">Chemistry: Organic</span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border border-purple-200 dark:border-purple-800">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">Day 3</span>
                        <span className="text-xs text-purple-600 dark:text-purple-400">Maths: Algebra</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 font-bold mb-6">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-600 text-white text-sm">2</span>
                  {t("STEP TWO", "दूसरा कदम")}
                </div>
                <h3 className="text-3xl font-black text-gray-900 dark:text-white mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {t("AI Generates Your Study Plan", "AI आपकी स्टडी प्लान बनाता है")}
                </h3>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                  {t(
                    "Our AI analyzes your exam date, available hours, and syllabus to create a perfect day-by-day schedule. Every topic is covered, with built-in revision days and mock tests.",
                    "हमारा AI आपकी परीक्षा की तारीख, उपलब्ध घंटे और पाठ्यक्रम का विश्लेषण करके एक परिपूर्ण दिन-प्रतिदिन शेड्यूल बनाता है। हर विषय कवर किया जाता है, अंतर्निहित संशोधन दिनों और मॉक परीक्षणों के साथ।"
                  )}
                </p>
                <ul className="space-y-3">
                  {[
                    t("Complete syllabus auto-generated", "पूर्ण पाठ्यक्रम स्वचालित रूप से उत्पन्न"),
                    t("Day-wise topic breakdown", "दिन-वार विषय विभाजन"),
                    t("Revision & mock test days included", "संशोधन और मॉक परीक्षण दिन शामिल")
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-purple-600 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>

            {/* Step 3 */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="grid lg:grid-cols-2 gap-12 items-center"
            >
              <div className="order-2 lg:order-1">
                <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-bold mb-6">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white text-sm">3</span>
                  {t("STEP THREE", "तीसरा कदम")}
                </div>
                <h3 className="text-3xl font-black text-gray-900 dark:text-white mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {t("Study Daily & Track Progress", "रोज़ाना पढ़ें और प्रगति ट्रैक करें")}
                </h3>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                  {t(
                    "Each day shows your topics. Generate rich study notes with diagrams & formulas. Take 10-question daily quiz to test retention. Mark topics done, skip, or redo. Track your study streak!",
                    "हर दिन आपके विषय दिखाता है। आरेख और सूत्रों के साथ समृद्ध अध्ययन नोट्स उत्पन्न करें। याद रखने का परीक्षण करने के लिए 10-प्रश्न दैनिक क्विज़ लें। विषयों को पूर्ण, छोड़ें या फिर से करें चिह्नित करें। अपनी अध्ययन स्ट्रीक ट्रैक करें!"
                  )}
                </p>
                <ul className="space-y-3">
                  {[
                    t("Rich study notes with tables & formulas", "तालिकाओं और सूत्रों के साथ समृद्ध अध्ययन नोट्स"),
                    t("Daily 10-MCQ quiz per topic", "प्रति विषय दैनिक 10-MCQ क्विज़"),
                    t("Study timer & streak tracking", "अध्ययन टाइमर और स्ट्रीक ट्रैकिंग"),
                    t("Instant doubt solver 24/7", "24/7 तुरंत संदेह समाधानकर्ता")
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="order-1 lg:order-2">
                <div className="bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-950 dark:to-emerald-950 rounded-2xl p-8 border-2 border-green-200 dark:border-green-800 shadow-2xl">
                  <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-lg">
                    <Target className="h-16 w-16 text-green-600 mb-4" />
                    <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t("Daily Dashboard", "दैनिक डैशबोर्ड")}</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                      {t("Your study command center", "आपका अध्ययन कमांड सेंटर")}
                    </p>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                        <BookOpen className="h-5 w-5 text-green-600" />
                        <div className="flex-1">
                          <div className="text-sm font-bold text-gray-900 dark:text-white">{t("Study Material", "स्टडी मैटेरियल")}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">{t("Generate notes instantly", "तुरंत नोट्स बनाएं")}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                        <Zap className="h-5 w-5 text-green-600" />
                        <div className="flex-1">
                          <div className="text-sm font-bold text-gray-900 dark:text-white">{t("Take Quiz", "क्विज़ दें")}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">{t("Test your knowledge", "अपने ज्ञान का परीक्षण करें")}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                        <MessageCircle className="h-5 w-5 text-green-600" />
                        <div className="flex-1">
                          <div className="text-sm font-bold text-gray-900 dark:text-white">{t("Ask Doubt", "संदेह पूछें")}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">{t("Get instant answers", "तुरंत उत्तर पाएं")}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Step 4 */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="grid lg:grid-cols-2 gap-12 items-center"
            >
              <div>
                <div className="bg-gradient-to-br from-yellow-100 to-orange-100 dark:from-yellow-950 dark:to-orange-950 rounded-2xl p-8 border-2 border-yellow-200 dark:border-yellow-800 shadow-2xl">
                  <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-lg">
                    <Trophy className="h-16 w-16 text-yellow-600 mb-4" />
                    <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t("Exam Ready!", "परीक्षा के लिए तैयार!")}</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                      {t("Confidence through preparation", "तैयारी के माध्यम से आत्मविश्वास")}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="text-center p-4 rounded-lg bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/30 dark:to-orange-950/30">
                        <div className="text-2xl font-black text-yellow-600">100%</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">{t("Syllabus Done", "सिलेबस पूरा")}</div>
                      </div>
                      <div className="text-center p-4 rounded-lg bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/30 dark:to-orange-950/30">
                        <div className="text-2xl font-black text-yellow-600">95%</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">{t("Mock Score", "मॉक स्कोर")}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 font-bold mb-6">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-yellow-600 text-white text-sm">4</span>
                  {t("STEP FOUR", "चौथा कदम")}
                </div>
                <h3 className="text-3xl font-black text-gray-900 dark:text-white mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {t("Ace Your Exam with Confidence", "आत्मविश्वास के साथ परीक्षा में सफल हों")}
                </h3>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                  {t(
                    "Take full-length mock tests with real exam interface. Get detailed analytics showing weak topics. Track your progress with performance trends. Walk into exam hall fully prepared!",
                    "वास्तविक परीक्षा इंटरफ़ेस के साथ पूर्ण-लंबाई मॉक परीक्षण लें। कमजोर विषयों को दिखाने वाले विस्तृत विश्लेषण प्राप्त करें। प्रदर्शन रुझानों के साथ अपनी प्रगति ट्रैक करें। पूरी तरह से तैयार होकर परीक्षा हॉल में चलें!"
                  )}
                </p>
                <ul className="space-y-3">
                  {[
                    t("Full-length mock tests", "पूर्ण-लंबाई मॉक परीक्षण"),
                    t("Detailed performance analytics", "विस्तृत प्रदर्शन विश्लेषण"),
                    t("Weak topic identification", "कमजोर विषय पहचान"),
                    t("Score tracking & improvement tips", "स्कोर ट्रैकिंग और सुधार युक्तियाँ")
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-20 text-center"
          >
            <Button 
              onClick={handleGetStarted}
              size="lg"
              className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 text-white font-bold text-xl h-16 px-12 rounded-full shadow-2xl"
            >
              <Sparkles className="h-6 w-6 mr-2" />
              {t("Start My Study Journey Free", "मेरी स्टडी यात्रा फ्री में शुरू करें")}
              <ArrowRight className="h-6 w-6 ml-2" />
            </Button>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              {t("No credit card • Setup takes 60 seconds", "कोई क्रेडिट कार्ड नहीं • सेटअप में 60 सेकंड लगते हैं")}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-black text-gray-900 dark:text-white mb-6" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {t("Why Students Choose StudyPlanner+", "छात्र StudyPlanner+ क्यों चुनते हैं")}
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              {t(
                "Everything you need to succeed in one powerful platform",
                "एक शक्तिशाली प्लेटफ़ॉर्म में सफल होने के लिए आपको जो कुछ भी चाहिए"
              )}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Brain,
                color: "blue",
                title: t("AI Study Plans", "AI स्टडी प्लान"),
                desc: t("Day-by-day personalized schedule based on your exam date, available hours, and learning pace", "आपकी परीक्षा की तारीख, उपलब्ध घंटे और सीखने की गति के आधार पर दिन-प्रतिदिन व्यक्तिगत शेड्यूल")
              },
              {
                icon: BookOpen,
                color: "purple",
                title: t("Rich Study Material", "समृद्ध स्टडी मैटेरियल"),
                desc: t("Auto-generated notes with diagrams, tables, formulas for every topic. Never search for study material again", "हर विषय के लिए आरेख, तालिका, सूत्रों के साथ स्वचालित रूप से उत्पन्न नोट्स। फिर कभी स्टडी मैटेरियल खोजने की जरूरत नहीं")
              },
              {
                icon: Zap,
                color: "green",
                title: t("Daily Smart Quizzes", "दैनिक स्मार्ट क्विज़"),
                desc: t("10 MCQs generated daily on your scheduled topics. Score 60%+ to mark topic complete. Locks learning permanently", "आपके शेड्यूल किए गए विषयों पर दैनिक रूप से 10 MCQs उत्पन्न। विषय पूर्ण चिह्नित करने के लिए 60%+ स्कोर करें। सीखने को स्थायी रूप से लॉक करता है")
              },
              {
                icon: FileText,
                color: "yellow",
                title: t("Full Mock Tests", "पूर्ण मॉक टेस्ट"),
                desc: t("Real exam-like interface with question palette, per-question timer, and detailed analytics to track weak areas", "प्रश्न पैलेट, प्रति-प्रश्न टाइमर और कमजोर क्षेत्रों को ट्रैक करने के लिए विस्तृत विश्लेषण के साथ वास्तविक परीक्षा जैसा इंटरफ़ेस")
              },
              {
                icon: MessageCircle,
                color: "pink",
                title: t("24/7 Doubt Solver", "24/7 संदेह समाधानकर्ता"),
                desc: t("Ask any doubt, get instant detailed explanation with examples. No waiting for tutor. Keep your momentum going", "कोई भी संदेह पूछें, उदाहरणों के साथ तुरंत विस्तृत स्पष्टीकरण प्राप्त करें। ट्यूटर के लिए कोई प्रतीक्षा नहीं। अपनी गति जारी रखें")
              },
              {
                icon: BarChart3,
                color: "indigo",
                title: t("Progress Analytics", "प्रगति विश्लेषण"),
                desc: t("Weekly heatmaps, study streaks, quiz performance, weak topics analysis. See exactly where you stand", "साप्ताहिक हीटमैप, अध्ययन स्ट्रीक, क्विज़ प्रदर्शन, कमजोर विषय विश्लेषण। देखें कि आप कहां खड़े हैं")
              },
              {
                icon: Timer,
                color: "red",
                title: t("Study Timer", "स्टडी टाइमर"),
                desc: t("Built-in Pomodoro timer to track focused study sessions. Build discipline and consistency day by day", "केंद्रित अध्ययन सत्रों को ट्रैक करने के लिए अंतर्निहित पोमोडोरो टाइमर। दिन-प्रतिदिन अनुशासन और स्थिरता बनाएं")
              },
              {
                icon: BookMarked,
                color: "teal",
                title: t("Smart Flashcards", "स्मार्ट फ्लैशकार्ड"),
                desc: t("Auto-generated flashcards for quick revision. Perfect for last-minute brushup before exam", "त्वरित संशोधन के लिए स्वचालित रूप से उत्पन्न फ्लैशकार्ड। परीक्षा से पहले अंतिम-मिनट ब्रशअप के लिए एकदम सही")
              },
              {
                icon: Lightbulb,
                color: "orange",
                title: t("Daily Motivation", "दैनिक प्रेरणा"),
                desc: t("Fresh motivational quotes every day. Stay inspired throughout your preparation journey", "हर दिन ताजा प्रेरणादायक उद्धरण। अपनी तैयारी की यात्रा के दौरान प्रेरित रहें")
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="group bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 rounded-2xl p-6 border-2 border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-2xl transition-all duration-300"
              >
                <div className={`w-14 h-14 bg-gradient-to-br from-${feature.color}-400 to-${feature.color}-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Success Stories */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-black text-gray-900 dark:text-white mb-6" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {t("Real Students. Real Results.", "वास्तविक छात्र। वास्तविक परिणाम।")}
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              {t(
                "Join 50,000+ students who achieved their dream results",
                "50,000+ छात्रों में शामिल हों जिन्होंने अपने सपने के परिणाम हासिल किए"
              )}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: "Priya Sharma",
                exam: "NEET UG 2024",
                score: "AIR 450",
                image: "👩‍🎓",
                text: t(
                  "StudyPlanner+ organized my entire NEET syllabus. The daily quizzes helped me remember everything. The mock tests felt exactly like the real exam. Got AIR 450!",
                  "StudyPlanner+ ने मेरे पूरे NEET पाठ्यक्रम को व्यवस्थित किया। दैनिक क्विज़ ने मुझे सब कुछ याद रखने में मदद की। मॉक परीक्षण बिल्कुल वास्तविक परीक्षा की तरह महसूस हुए। AIR 450 मिला!"
                ),
                rating: 5
              },
              {
                name: "Rahul Kumar",
                exam: "JEE Main 2024",
                score: "99.2 Percentile",
                image: "👨‍🎓",
                text: t(
                  "The AI study plan saved me so much time. I knew exactly what to study every day. The doubt solver is a game-changer - instant answers kept me moving forward!",
                  "AI स्टडी प्लान ने मेरा बहुत समय बचाया। मुझे पता था कि हर दिन क्या अध्ययन करना है। संदेह समाधानकर्ता गेम-चेंजर है - तुरंत उत्तर मुझे आगे बढ़ते रहने में मदद करते हैं!"
                ),
                rating: 5
              },
              {
                name: "Anjali Verma",
                exam: "SSC CGL 2024",
                score: "Selected",
                image: "👩‍💼",
                text: t(
                  "Perfect for working professionals like me. I could study 2 hours daily and the app adjusted my plan. The progress tracking kept me motivated. Finally cleared SSC CGL!",
                  "मेरे जैसे काम करने वाले पेशेवरों के लिए एकदम सही। मैं दैनिक 2 घंटे अध्ययन कर सकती थी और ऐप ने मेरी योजना को समायोजित किया। प्रगति ट्रैकिंग ने मुझे प्रेरित रखा। आखिरकार SSC CGL क्लियर किया!"
                ),
                rating: 5
              }
            ].map((testimonial, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-gray-900 rounded-2xl p-6 border-2 border-gray-200 dark:border-gray-800 shadow-xl hover:shadow-2xl transition-shadow"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-6 leading-relaxed italic">
                  "{testimonial.text}"
                </p>
                <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="text-4xl">{testimonial.image}</div>
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white text-lg">
                      {testimonial.name}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {testimonial.exam}
                    </div>
                    <div className="text-sm font-bold text-green-600 mt-1 flex items-center gap-1">
                      <Trophy className="h-4 w-4" />
                      {testimonial.score}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-12 text-center"
          >
            <Button 
              onClick={handleGetStarted}
              size="lg"
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold text-lg h-14 px-10 rounded-full shadow-xl"
            >
              <Award className="h-5 w-5 mr-2" />
              {t("Join 50,000+ Successful Students", "50,000+ सफल छात्रों में शामिल हों")}
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItaDJ2LTJoLTJ6bTAgNHYyaDJ2LTJoLTJ6bS0yIDJ2Mmgydi0yaC0yem0wLTR2Mmgydi0yaC0yem0yLTJ2LTJoLTJ2Mmgyem0tNC00aDJ2LTJoLTJ2MnoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-30"></div>
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl sm:text-6xl font-black mb-6" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              {t("Ready to Transform Your Exam Prep?", "अपनी परीक्षा की तैयारी को बदलने के लिए तैयार हैं?")}
            </h2>
            <p className="text-xl mb-10 text-blue-100 max-w-2xl mx-auto">
              {t(
                "Join 50,000+ students who stopped guessing and started winning with StudyPlanner+",
                "50,000+ छात्रों में शामिल हों जिन्होंने अनुमान लगाना बंद कर दिया और StudyPlanner+ के साथ जीतना शुरू किया"
              )}
            </p>
            <Button 
              onClick={handleGetStarted}
              size="lg"
              className="bg-white text-blue-600 hover:bg-gray-100 font-black text-2xl h-20 px-12 rounded-full shadow-2xl hover:scale-105 transition-transform"
            >
              <Sparkles className="h-7 w-7 mr-3" />
              {t("Start Free Now", "अभी फ्री शुरू करें")}
              <ArrowRight className="h-7 w-7 ml-3" />
            </Button>
            <p className="mt-6 text-sm text-blue-100 font-semibold">
              ✓ {t("No credit card", "कोई क्रेडिट कार्ड नहीं")} &nbsp;•&nbsp; ✓ {t("Setup in 60 seconds", "60 सेकंड में सेटअप")} &nbsp;•&nbsp; ✓ {t("Free forever", "हमेशा के लिए फ्री")}
            </p>
          </motion.div>

          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { icon: Shield, text: t("100% Secure", "100% सुरक्षित") },
              { icon: Users, text: t("50K+ Students", "50K+ छात्र") },
              { icon: TrendingUp, text: t("98% Success", "98% सफलता") },
              { icon: Award, text: t("15+ Exams", "15+ परीक्षाएं") }
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex flex-col items-center"
              >
                <item.icon className="h-10 w-10 mb-3 text-blue-100" />
                <span className="text-sm font-bold">{item.text}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <BrandLogo size={32} />
              <p className="mt-4 text-sm leading-relaxed">
                {t(
                  "AI-powered study planning for competitive exam success",
                  "प्रतियोगी परीक्षा की सफलता के लिए AI-संचालित स्टडी प्लानिंग"
                )}
              </p>
            </div>
            <div>
              <h3 className="font-bold text-white mb-4">{t("Popular Exams", "लोकप्रिय परीक्षाएं")}</h3>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => navigate("/exam-setup")} className="hover:text-white transition-colors text-left">JEE Main & Advanced</button></li>
                <li><button onClick={() => navigate("/exam-setup")} className="hover:text-white transition-colors text-left">NEET UG</button></li>
                <li><button onClick={() => navigate("/exam-setup")} className="hover:text-white transition-colors text-left">UPSC CSE</button></li>
                <li><button onClick={() => navigate("/exam-setup")} className="hover:text-white transition-colors text-left">SSC CGL</button></li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-white mb-4">{t("Resources", "संसाधन")}</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <button 
                    onClick={() => {
                      const element = document.getElementById('how-it-works');
                      element?.scrollIntoView({ behavior: 'smooth' });
                    }} 
                    className="hover:text-white transition-colors text-left"
                  >
                    {t("How It Works", "कैसे काम करता है")}
                  </button>
                </li>
                <li><button onClick={() => navigate("/how-to-use")} className="hover:text-white transition-colors text-left">{t("User Guide", "उपयोगकर्ता गाइड")}</button></li>
                <li><button onClick={() => navigate("/faq")} className="hover:text-white transition-colors text-left">{t("FAQ", "सामान्य प्रश्न")}</button></li>
                <li><button onClick={() => navigate("/contact-us")} className="hover:text-white transition-colors text-left">{t("Contact Us", "संपर्क करें")}</button></li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-white mb-4">{t("Legal", "कानूनी")}</h3>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => navigate("/privacy-policy")} className="hover:text-white transition-colors text-left">{t("Privacy Policy", "गोपनीयता नीति")}</button></li>
                <li><button onClick={() => navigate("/terms")} className="hover:text-white transition-colors text-left">{t("Terms of Service", "सेवा की शर्तें")}</button></li>
                <li><button onClick={() => navigate("/refund-policy")} className="hover:text-white transition-colors text-left">{t("Refund Policy", "धनवापसी नीति")}</button></li>
                <li><button onClick={() => navigate("/copyright")} className="hover:text-white transition-colors text-left">{t("Copyright", "कॉपीराइट")}</button></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-gray-800 text-center text-sm">
            <p>&copy; 2024 StudyPlanner+. {t("All rights reserved.", "सभी अधिकार सुरक्षित।")}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
