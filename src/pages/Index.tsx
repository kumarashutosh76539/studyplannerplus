import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import BrandLogo from "@/components/BrandLogo";
import {
  GraduationCap, BookOpen, Brain, Target, CheckCircle2, 
  BarChart3, Users, TrendingUp, Clock, Zap, Star,
  ArrowRight, ChevronRight, Play, Shield, Award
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
    navigate("/auth");
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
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
                onClick={() => navigate("/auth")}
                className="text-sm font-semibold"
              >
                {t("Sign In", "साइन इन")}
              </Button>
              <Button 
                onClick={handleGetStarted}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 h-10"
              >
                {t("Get Started Free", "फ्री में शुरू करें")}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-16 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: Copy */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm font-semibold mb-6">
                <Award className="h-4 w-4" />
                <span>{t("Trusted by 50,000+ Students", "50,000+ छात्रों द्वारा भरोसेमंद")}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
                {t("Your Personal", "आपका अपना")}{" "}
                <span className="text-blue-600">
                  {t("Study Coach", "स्टडी कोच")}
                </span>
                <br />
                {t("for Exam Success", "परीक्षा की सफलता के लिए")}
              </h1>

              <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 max-w-xl mx-auto lg:mx-0">
                {t(
                  "Get AI-powered personalized study plans, daily practice quizzes, full-length mock tests, and instant doubt solving for JEE, NEET, UPSC, and 15+ competitive exams.",
                  "JEE, NEET, UPSC और 15+ प्रतियोगी परीक्षाओं के लिए AI-पावर्ड व्यक्तिगत स्टडी प्लान, डेली क्विज़, मॉक टेस्ट और तुरंत डाउट सॉल्विंग पाएं।"
                )}
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-8">
                <Button 
                  onClick={handleGetStarted}
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base h-14 px-8 shadow-lg shadow-blue-600/30"
                >
                  <GraduationCap className="h-5 w-5 mr-2" />
                  {t("Start Learning Free", "फ्री में सीखना शुरू करें")}
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
                <Button 
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    const element = document.getElementById('how-it-works');
                    element?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="font-semibold text-base h-14 px-8 border-2"
                >
                  <Play className="h-5 w-5 mr-2" />
                  {t("See How It Works", "कैसे काम करता है देखें")}
                </Button>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>{t("100% Free Forever", "हमेशा के लिए 100% फ्री")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>{t("No Credit Card", "कोई क्रेडिट कार्ड नहीं")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>{t("Works Offline", "ऑफलाइन काम करे")}</span>
                </div>
              </div>
            </div>

            {/* Right: Stats Card */}
            <div className="relative">
              <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 border border-gray-200 dark:border-gray-800">
                <div className="grid grid-cols-2 gap-6">
                  {[
                    { icon: Users, value: "50,000+", label: t("Active Students", "सक्रिय छात्र") },
                    { icon: BookOpen, value: "5,000+", label: t("Study Topics", "स्टडी टॉपिक") },
                    { icon: Target, value: "98%", label: t("Success Rate", "सफलता दर") },
                    { icon: BarChart3, value: "15+", label: t("Exams Covered", "परीक्षाएं कवर") }
                  ].map((stat, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="text-center p-4 rounded-xl bg-gradient-to-br from-blue-50 to-transparent dark:from-blue-900/20 dark:to-transparent"
                    >
                      <stat.icon className="h-8 w-8 mx-auto mb-3 text-blue-600" />
                      <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                        {stat.value}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {stat.label}
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Featured Exams */}
                <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-800">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    {t("Popular Exams:", "लोकप्रिय परीक्षाएं:")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {["JEE Main", "NEET UG", "UPSC CSE", "SSC CGL", "GATE", "CAT"].map((exam) => (
                      <span key={exam} className="px-3 py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-medium">
                        {exam}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {t("How StudyPlanner+ Works", "StudyPlanner+ कैसे काम करता है")}
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              {t(
                "Four simple steps to transform your exam preparation",
                "परीक्षा की तैयारी को बदलने के लिए चार सरल कदम"
              )}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                step: "01",
                icon: GraduationCap,
                title: t("Choose Your Exam", "अपनी परीक्षा चुनें"),
                desc: t("Select from JEE, NEET, UPSC, SSC, and 15+ more competitive exams", "JEE, NEET, UPSC, SSC और 15+ और प्रतियोगी परीक्षाओं में से चुनें")
              },
              {
                step: "02",
                icon: Brain,
                title: t("Get Smart Study Plan", "स्मार्ट स्टडी प्लान पाएं"),
                desc: t("AI creates a personalized day-by-day schedule based on your exam date", "AI आपकी परीक्षा की तारीख के आधार पर व्यक्तिगत दिन-प्रतिदिन शेड्यूल बनाता है")
              },
              {
                step: "03",
                icon: Target,
                title: t("Study Daily & Track", "रोज़ाना पढ़ें और ट्रैक करें"),
                desc: t("Get study material, take daily quizzes, and mark your progress", "स्टडी मैटेरियल पाएं, डेली क्विज़ दें और अपनी प्रगति चिह्नित करें")
              },
              {
                step: "04",
                icon: Award,
                title: t("Ace Your Exam", "परीक्षा में सफल हों"),
                desc: t("Practice with mock tests, track weak areas, and boost your confidence", "मॉक टेस्ट से अभ्यास करें, कमजोर क्षेत्रों को ट्रैक करें और अपना आत्मविश्वास बढ़ाएं")
              }
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative"
              >
                <div className="absolute -top-4 -left-4 w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-lg shadow-lg">
                  {step.step}
                </div>
                <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-6 h-full border border-gray-200 dark:border-gray-800">
                  <step.icon className="h-10 w-10 text-blue-600 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                    {step.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {t("Everything You Need to Succeed", "सफलता के लिए आपको जो कुछ भी चाहिए")}
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              {t(
                "Powerful features designed to help you achieve your exam goals",
                "आपके परीक्षा लक्ष्यों को प्राप्त करने में मदद करने के लिए डिज़ाइन की गई शक्तिशाली सुविधाएँ"
              )}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Brain,
                title: t("AI-Powered Study Plans", "AI-पावर्ड स्टडी प्लान"),
                desc: t("Personalized schedules that adapt to your pace and learning style", "व्यक्तिगत शेड्यूल जो आपकी गति और सीखने की शैली के अनुकूल हों")
              },
              {
                icon: BookOpen,
                title: t("Rich Study Material", "समृद्ध स्टडी मैटेरियल"),
                desc: t("Comprehensive notes with diagrams, tables, and formulas for every topic", "हर विषय के लिए आरेख, तालिका और सूत्रों के साथ व्यापक नोट्स")
              },
              {
                icon: Zap,
                title: t("Daily Smart Quizzes", "दैनिक स्मार्ट क्विज़"),
                desc: t("Topic-wise MCQs to test your understanding and retention daily", "विषय-वार MCQ जो रोजाना आपकी समझ और याद रखने का परीक्षण करते हैं")
              },
              {
                icon: Target,
                title: t("Full Mock Tests", "पूर्ण मॉक टेस्ट"),
                desc: t("Exam-like tests with detailed analytics to track your performance", "विस्तृत विश्लेषण के साथ परीक्षा जैसे टेस्ट")
              },
              {
                icon: BarChart3,
                title: t("Progress Analytics", "प्रगति विश्लेषण"),
                desc: t("Track study streaks, weak topics, and performance trends visually", "अध्ययन स्ट्रीक, कमजोर विषयों और प्रदर्शन रुझानों को दृश्य रूप से ट्रैक करें")
              },
              {
                icon: Clock,
                title: t("24/7 Doubt Solving", "24/7 डाउट सॉल्विंग"),
                desc: t("Get instant answers to any doubt, any time, day or night", "किसी भी संदेह का तत्काल उत्तर पाएं, दिन या रात किसी भी समय")
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-800 hover:shadow-xl transition-shadow"
              >
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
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
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {t("Students Are Already Succeeding", "छात्र पहले से ही सफल हो रहे हैं")}
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              {t(
                "Join thousands of students who improved their exam scores",
                "हजारों छात्रों में शामिल हों जिन्होंने अपने परीक्षा स्कोर में सुधार किया"
              )}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: "Priya Sharma",
                exam: "NEET UG 2024",
                score: "AIR 450",
                text: t(
                  "StudyPlanner+ helped me organize my entire NEET preparation. The daily quizzes and mock tests were game changers!",
                  "StudyPlanner+ ने मेरी पूरी NEET तैयारी को व्यवस्थित करने में मदद की। दैनिक क्विज़ और मॉक टेस्ट गेम चेंजर थे!"
                ),
                rating: 5
              },
              {
                name: "Rahul Kumar",
                exam: "JEE Main 2024",
                score: "99.2 Percentile",
                text: t(
                  "The AI study plan saved me so much time. I knew exactly what to study every day without confusion.",
                  "AI स्टडी प्लान ने मेरा बहुत समय बचाया। मुझे पता था कि बिना किसी भ्रम के हर दिन क्या अध्ययन करना है।"
                ),
                rating: 5
              },
              {
                name: "Anjali Verma",
                exam: "SSC CGL 2024",
                score: "Selected",
                text: t(
                  "Perfect for working professionals like me. The flexible schedule and progress tracking kept me motivated!",
                  "मेरे जैसे काम करने वाले पेशेवरों के लिए एकदम सही। लचीला शेड्यूल और प्रगति ट्रैकिंग ने मुझे प्रेरित रखा!"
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
                className="bg-gradient-to-br from-blue-50 to-white dark:from-gray-900 dark:to-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-4 leading-relaxed text-sm italic">
                  "{testimonial.text}"
                </p>
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="font-bold text-gray-900 dark:text-white">
                    {testimonial.name}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {testimonial.exam}
                  </div>
                  <div className="text-sm font-semibold text-blue-600 mt-1">
                    {testimonial.score}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-5xl font-bold mb-6">
            {t("Ready to Ace Your Exam?", "अपनी परीक्षा में सफल होने के लिए तैयार हैं?")}
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            {t(
              "Join 50,000+ students who are already preparing smarter with StudyPlanner+",
              "50,000+ छात्रों में शामिल हों जो पहले से ही StudyPlanner+ के साथ स्मार्ट तरीके से तैयारी कर रहे हैं"
            )}
          </p>
          <Button 
            onClick={handleGetStarted}
            size="lg"
            className="bg-white text-blue-600 hover:bg-gray-100 font-bold text-lg h-16 px-10 shadow-2xl"
          >
            <GraduationCap className="h-6 w-6 mr-2" />
            {t("Start Your Free Trial Now", "अभी अपना फ्री ट्रायल शुरू करें")}
            <ArrowRight className="h-6 w-6 ml-2" />
          </Button>
          <p className="mt-6 text-sm text-blue-100">
            {t("No credit card required • Start in 30 seconds", "कोई क्रेडिट कार्ड की आवश्यकता नहीं • 30 सेकंड में शुरू करें")}
          </p>

          <div className="mt-12 pt-12 border-t border-blue-500/30">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {[
                { icon: Shield, text: t("100% Secure", "100% सुरक्षित") },
                { icon: CheckCircle2, text: t("No Hidden Fees", "कोई छिपी हुई फीस नहीं") },
                { icon: Users, text: t("50K+ Students", "50K+ छात्र") },
                { icon: TrendingUp, text: t("98% Success Rate", "98% सफलता दर") }
              ].map((item, i) => (
                <div key={i} className="flex flex-col items-center">
                  <item.icon className="h-8 w-8 mb-2 text-blue-200" />
                  <span className="text-sm font-semibold">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <BrandLogo size={32} />
              <p className="mt-4 text-sm">
                {t(
                  "Smart study planning for competitive exam success",
                  "प्रतियोगी परीक्षा की सफलता के लिए स्मार्ट स्टडी प्लानिंग"
                )}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">{t("Popular Exams", "लोकप्रिय परीक्षाएं")}</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">JEE Main & Advanced</a></li>
                <li><a href="#" className="hover:text-white transition-colors">NEET UG</a></li>
                <li><a href="#" className="hover:text-white transition-colors">UPSC CSE</a></li>
                <li><a href="#" className="hover:text-white transition-colors">SSC CGL</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">{t("Resources", "संसाधन")}</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#how-it-works" className="hover:text-white transition-colors">{t("How It Works", "कैसे काम करता है")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("Study Tips", "स्टडी टिप्स")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("Success Stories", "सफलता की कहानियां")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("FAQ", "FAQ")}</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">{t("Company", "कंपनी")}</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">{t("About Us", "हमारे बारे में")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("Contact", "संपर्क करें")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("Privacy Policy", "गोपनीयता नीति")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("Terms of Service", "सेवा की शर्तें")}</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-800 text-center text-sm">
            <p>&copy; 2024 StudyPlanner+. {t("All rights reserved.", "सभी अधिकार सुरक्षित।")}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
