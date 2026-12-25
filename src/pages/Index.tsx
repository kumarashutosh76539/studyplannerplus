import { Suspense, useEffect, useState, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { motion, useInView } from "framer-motion";
import EduMotifs from "@/components/landing/EduMotifs";
import AuroraBackgroundLayer from "@/components/landing/AuroraBackground";
import Hero3D from "@/components/landing/Hero3D";
import BrandLogo, { LogoMark } from "@/components/BrandLogo";
import HeroShowcase from "@/components/landing/HeroShowcase";
import ExamMarquee from "@/components/landing/ExamMarquee";
import CountUp from "@/components/landing/CountUp";
import {
  GraduationCap, BookOpen, Brain, Target, Sparkles, Download,
  CheckCircle2, Clock, BarChart3, Zap, BookMarked, MessageCircle,
  Trophy, CalendarDays, ArrowRight, Star, Shield, Smartphone,
  ChevronDown, Users, TrendingUp, Lightbulb, FileText, Timer,
  HelpCircle, Languages, UserPlus, ListChecks, Rocket, PlayCircle, Landmark, BriefcaseBusiness
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  isIndependenceWindow,
  TricolorStrip,
  AshokaChakra,
  IndependenceHeroDecor,
  IndependenceBanner,
} from "@/components/landing/IndependenceTheme";
import Seo from "@/components/Seo";
import { useLanguage } from "@/contexts/LanguageContext";
import libraryImg from "@/assets/library.jpg";
import studentsImg from "@/assets/students.jpg";
import booksImg from "@/assets/books.jpg";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }
  })
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } }
};

const SectionHeading = ({ badge, title, subtitle }: { badge: string; title: string; subtitle: string }) => (
  <div className="text-center mb-10 md:mb-14">
    <motion.span
      variants={fadeUp}
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-3"
    >
      <Sparkles className="w-3 h-3" /> {badge}
    </motion.span>
    <motion.h2 variants={fadeUp} className="text-2xl md:text-4xl font-display font-black text-foreground mb-3 leading-tight">
      {title}
    </motion.h2>
    <motion.p variants={fadeUp} className="text-muted-foreground text-sm md:text-base max-w-lg mx-auto leading-relaxed">
      {subtitle}
    </motion.p>
  </div>
);

const AnimatedSection = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.section
      ref={ref}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={stagger}
      className={className}
    >
      {children}
    </motion.section>
  );
};

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const lang: "en" | "hi" = language === "hindi" ? "hi" : "en";
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const toggleLang = () => {
    setLanguage(language === "english" ? "hindi" : "english");
  };

  // Festive Independence Day skin — auto-enables 14–16 Aug (IST) only
  const festive = isIndependenceWindow();



  useEffect(() => {
    // Capture referral code from URL (?ref=xxx) on landing
    import("@/lib/referral").then(m => m.captureReferralFromUrl());
  }, []);

  useEffect(() => {
    if (!loading && user) navigate("/dashboard");
  }, [user, loading]);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as any).standalone === true;
    setIsStandalone(standalone);
    if (standalone) return;
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const examGroups: { title: string; hiTitle: string; desc: string; hiDesc: string; icon: LucideIcon; exams: string[] }[] = [
    { title: "Engineering & Science", hiTitle: "इंजीनियरिंग और साइंस", desc: "Build concepts, solve faster", hiDesc: "कॉन्सेप्ट बनाएँ, तेज़ हल करें", icon: Brain, exams: ["JEE Main", "JEE Advanced", "BITSAT", "GATE", "VITEEE", "MHT-CET", "KCET", "COMEDK"] },
    { title: "Medical", hiTitle: "मेडिकल", desc: "Revise deeply, test daily", hiDesc: "गहराई से रिवाइज़ करें, रोज़ टेस्ट दें", icon: BookOpen, exams: ["NEET UG", "NEET PG", "AIIMS", "JIPMER", "INI CET", "ICAR AIEEA"] },
    { title: "Civil Services", hiTitle: "सिविल सर्विस", desc: "Make a plan for the vast syllabus", hiDesc: "बड़े सिलेबस के लिए प्लान बनाएँ", icon: Landmark, exams: ["UPSC CSE", "UPSC CAPF", "UPPSC", "BPSC", "MPPSC", "RAS (RPSC)", "TNPSC", "KPSC"] },
    { title: "SSC & Government", hiTitle: "SSC और सरकारी नौकरी", desc: "Keep every section on track", hiDesc: "हर सेक्शन को ट्रैक पर रखें", icon: BriefcaseBusiness, exams: ["SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD", "SSC JE", "UPSSSC PET", "Lekhpal", "VDO"] },
    { title: "Banking & Railways", hiTitle: "बैंकिंग और रेलवे", desc: "Practice with accuracy and speed", hiDesc: "सटीकता और गति से अभ्यास करें", icon: BarChart3, exams: ["IBPS PO", "IBPS Clerk", "SBI PO", "RBI Grade B", "RRB NTPC", "RRB Group D", "RRB JE", "RRB ALP"] },
    { title: "Teaching & Defence", hiTitle: "टीचिंग और डिफेंस", desc: "Prepare consistently with confidence", hiDesc: "आत्मविश्वास से लगातार तैयारी करें", icon: GraduationCap, exams: ["CTET", "UP Super TET", "REET", "KVS", "UGC NET", "NDA", "CDS", "AFCAT"] },
  ];
  const exams = examGroups.flatMap((group) => group.exams);

  const features = [
    { icon: Brain, title: "Smart Syllabus Builder", desc: "Auto-generates your complete exam syllabus with subject-wise breakdown, automatically", color: "text-primary" },
    { icon: CalendarDays, title: "Smart Study Plans", desc: "Day-by-day personalized schedule that adapts to your pace, availability & exam date", color: "text-secondary" },
    { icon: Target, title: "Daily Task Tracking", desc: "Track topics daily — mark done, skip, or redo. Never lose progress again", color: "text-primary" },
    { icon: BookOpen, title: "Smart Study Material", desc: "Generate rich study notes with tables, formulas & diagrams for any topic instantly", color: "text-secondary" },
    { icon: Zap, title: "Daily Smart Quizzes", desc: "10 MCQs generated daily on your scheduled topics to test retention", color: "text-primary" },
    { icon: FileText, title: "Full Mock Tests", desc: "Timed mock tests with question palette, per-question timer & detailed analytics", color: "text-secondary" },
    { icon: BookMarked, title: "Flashcards", desc: "Auto-generated flashcards for quick revision — flip, learn, repeat", color: "text-primary" },
    { icon: MessageCircle, title: "Instant Doubt Solver", desc: "Ask any doubt and get instant, detailed explanations in seconds", color: "text-secondary" },
    { icon: BarChart3, title: "Performance Stats", desc: "Weekly heatmaps, quiz scores, study streaks & weak topic analysis", color: "text-primary" },
    { icon: Timer, title: "Study Timer", desc: "Built-in Pomodoro timer to track focused study sessions", color: "text-secondary" },
    { icon: BookMarked, title: "Bookmark & Save", desc: "Save topics, study materials & plans for quick access anytime", color: "text-primary" },
    { icon: Lightbulb, title: "Daily Motivation", desc: "Fresh motivational quotes every day to keep you inspired", color: "text-secondary" },
  ];

  const howItWorks = [
    { step: "01", title: "Choose Your Exam", desc: "Select from 15+ competitive exams. Add language preferences, paper type & optional subjects.", icon: GraduationCap },
    { step: "02", title: "Smart Syllabus Ready", desc: "The app builds a complete syllabus with all subjects, units & topics tailored to your exam.", icon: Brain },
    { step: "03", title: "Get Your Study Plan", desc: "A day-by-day schedule is created based on your exam date, hours available & days per week.", icon: CalendarDays },
    { step: "04", title: "Study & Track Daily", desc: "Each day shows your topics. Generate study material, take quizzes, and mark progress.", icon: Target },
    { step: "05", title: "Ace Your Exam", desc: "With consistent tracking, mock tests & instant doubt support — you're fully prepared on exam day.", icon: Trophy },
  ];


  const testimonials = [
    { name: "Priya S.", exam: "NEET UG", text: "StudyPlanner+ organized my entire NEET syllabus. The daily tasks and quizzes kept me on track!", rating: 5 },
    { name: "Rahul K.", exam: "JEE Main", text: "The study material is incredibly detailed. Tables, formulas, everything I need in one place.", rating: 5 },
    { name: "Anita M.", exam: "UPSC CSE", text: "Managing the vast UPSC syllabus was impossible until I found this app. Total game-changer.", rating: 5 },
  ];

  const faqs = [
    { q: "Is StudyPlanner+ really free?", a: "Yes! All core features including smart study plans, quizzes, mock tests, and doubt solving are completely free to use." },
    { q: "How does the smart study plan work?", a: "When you add an exam, the app generates a complete syllabus and creates a day-by-day study schedule based on your exam date, available hours, and study days per week." },
    { q: "Which exams are supported?", a: "We support 15+ Indian competitive exams including JEE, NEET, UPSC, SSC CGL, CTET, UGC NET, GATE, CAT, CLAT, NDA, Bank PO, RRB NTPC, and more." },
    { q: "Can I use it on my phone?", a: "Absolutely! StudyPlanner+ is a Progressive Web App (PWA). Install it on your phone for an app-like experience with offline support." },
    { q: "How are daily quizzes generated?", a: "Each day, a 10-question quiz is auto-generated based on your scheduled topics. You need to score 60%+ to mark a topic as complete." },
    { q: "What happens if I fail a quiz?", a: "No worries! The topic is marked for re-study and you can retry after 1 hour. Use the study material to revise before retrying." },
    { q: "Can I prepare for multiple exams?", a: "Yes! You can add multiple exams and each gets its own syllabus, study plan, and progress tracking independently." },
    { q: "Is my data secure?", a: "Yes, your data is securely stored and only accessible to you. We use industry-standard encryption and security practices." },
  ];

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  return (
    <div className="landing-type min-h-[100dvh] bg-background">
      <Seo title={"StudyPlanner+ | Study Smarter. Go Exam-Ready."} description={"Turn exam goals into daily wins with smart study plans, quizzes and mock tests for JEE, NEET, UPSC & more. English or Hindi. Start your free 5-day trial."} path={"/"} />
      {/* Header */}
      <div className="sticky top-0 z-50">
        <header className="flex items-center justify-between px-4 md:px-8 py-3 bg-card/75 backdrop-blur-2xl border-b border-border/50">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={34} animated />
            {festive && <AshokaChakra className="h-4 w-4 ml-1 animate-[spin_12s_linear_infinite] hidden sm:block" />}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLang}
              className="h-9 px-3 text-xs font-bold rounded-xl gap-1.5"
              aria-label="Change language"
            >
              <Languages className="h-3.5 w-3.5" />
              {lang === "en" ? "हिं" : "EN"}
            </Button>
            {deferredPrompt && !isStandalone && (
              <Button variant="outline" size="sm" onClick={handleInstall} className="h-9 px-3 text-xs font-bold rounded-xl gap-1.5 hidden sm:inline-flex">
                <Download className="h-3.5 w-3.5 stroke-[2.5]" /> {t("Install App", "ऐप इंस्टॉल करें")}
              </Button>
            )}
            <Button onClick={() => navigate("/auth")} size="sm" className="h-9 px-4 text-sm font-bold rounded-xl">
              {t("Sign In", "साइन इन")}
            </Button>
          </div>
        </header>
        {festive && <TricolorStrip />}
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <AuroraBackgroundLayer />
        <div className={`absolute inset-0 pointer-events-none mix-blend-screen dark:mix-blend-normal ${festive ? "opacity-25" : "opacity-40"}`}>
          <Suspense fallback={null}>
            <Hero3D />
          </Suspense>
        </div>
        {/* light beams */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute -top-20 left-[12%] h-[420px] w-[120px] rotate-12 bg-gradient-to-b from-primary/25 to-transparent blur-3xl animate-beam" />
          <div className="absolute -top-24 right-[18%] h-[460px] w-[140px] -rotate-12 bg-gradient-to-b from-accent/20 to-transparent blur-3xl animate-beam" style={{ animationDelay: "1.8s" }} />
        </div>
        {festive && <IndependenceHeroDecor />}
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/5 to-background/85 pointer-events-none" />

        <div className="relative w-full max-w-6xl mx-auto px-4 pt-10 pb-12 md:pt-16 md:pb-20">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-8 items-center">
            {/* Copy */}
            <motion.div initial="hidden" animate="visible" variants={stagger} className="text-center lg:text-left">
              {festive && (
                <motion.div variants={fadeUp} custom={0} className="mb-4 flex justify-center lg:justify-start">
                  <IndependenceBanner lang={lang} />
                </motion.div>
              )}

              <motion.div variants={fadeUp} custom={0}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-indigo-500/10 backdrop-blur-sm border border-purple-500/30 text-purple-700 dark:text-purple-300 text-xs md:text-sm font-bold mb-5 shadow-lg shadow-purple-500/10"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-purple-500 opacity-70 animate-ping" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-purple-500" />
                </span>
                {t("India's Smartest Exam Prep Platform", "भारत का सबसे स्मार्ट एग्ज़ाम प्रेप प्लेटफ़ॉर्म")}
              </motion.div>

              <motion.h1 variants={fadeUp} custom={1}
                className="text-[2.1rem] sm:text-5xl lg:text-[3.6rem] font-display font-black text-foreground mb-4 leading-[1.06] tracking-tight"
              >
                {festive ? (
                  <>
                    {t("Freedom to", "आज़ादी")}{" "}
                    <span
                      className="bg-clip-text text-transparent bg-[length:200%_auto] animate-shimmer"
                      style={{
                        backgroundImage:
                          "linear-gradient(90deg, hsl(var(--saffron)), hsl(var(--foreground)), hsl(var(--india-green)), hsl(var(--saffron)))",
                      }}
                    >
                      {t("Learn Your Way", "अपने तरीके से पढ़ने की")}
                    </span>
                  </>
                ) : (
                  <>
                    {t("Your Personal", "आपका अपना")}{" "}
                    <span className="relative inline-block">
                      <span
                        className="bg-clip-text text-transparent bg-[length:200%_auto] animate-shimmer"
                        style={{ backgroundImage: "linear-gradient(90deg, hsl(262 83% 58%), hsl(328 86% 58%), hsl(198 93% 60%), hsl(262 83% 58%))" }}
                      >
                        {t("Smart Coach", "स्मार्ट कोच")}
                      </span>
                      <motion.span
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ delay: 0.8, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute -bottom-1 left-0 h-[6px] w-full origin-left rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-cyan-500 opacity-80"
                      />
                    </span>
                    <br className="hidden sm:block" />
                    {" "}{t("for Every Indian Exam", "हर भारतीय परीक्षा के लिए")}
                  </>
                )}
              </motion.h1>

              <motion.p variants={fadeUp} custom={2}
                className="text-[15px] md:text-lg text-muted-foreground mb-7 max-w-xl mx-auto lg:mx-0 leading-relaxed"
              >
                {t(
                  "Day-wise smart study plans, daily quizzes, real mock tests and 24/7 doubt solving — built for JEE, NEET, UPSC, SSC and 80+ competitive exams.",
                  "दिन-वार स्मार्ट स्टडी प्लान, डेली क्विज़, असली जैसे मॉक टेस्ट और 24/7 डाउट सॉल्विंग — JEE, NEET, UPSC, SSC और 80+ परीक्षाओं के लिए।"
                )}{" "}
                <strong className="text-foreground">{t("Start free.", "फ्री शुरू करें।")}</strong>
              </motion.p>

              <motion.div variants={fadeUp} custom={3} className="flex flex-col sm:flex-row items-center lg:justify-start justify-center gap-3 mb-6">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }} className="w-full sm:w-auto">
                  <Button onClick={() => navigate("/auth")} size="lg"
                    className="w-full sm:w-auto h-14 px-8 text-base font-display font-bold rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 hover:from-purple-700 hover:via-pink-700 hover:to-indigo-700 shadow-2xl shadow-purple-500/40 gap-2 relative overflow-hidden group transition-all duration-300"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                    <Sparkles className="h-5 w-5" /> {t("Get Started Free", "फ्री में शुरू करें")} <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }} className="w-full sm:w-auto">
                  <Button variant="outline" size="lg"
                    onClick={() => deferredPrompt && !isStandalone ? handleInstall() : navigate("/how-to-use")}
                    className="w-full sm:w-auto h-14 px-7 text-base font-bold rounded-2xl gap-2 backdrop-blur-xl bg-white/80 dark:bg-gray-900/80 border-2 border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950 hover:border-purple-300 dark:hover:border-purple-700 transition-all duration-300"
                  >
                    {deferredPrompt && !isStandalone
                      ? <><Download className="h-5 w-5 stroke-[2.5]" /> {t("Install App", "ऐप इंस्टॉल करें")}</>
                      : <><PlayCircle className="h-5 w-5" /> {t("See How It Works", "देखें कैसे काम करता है")}</>}
                  </Button>
                </motion.div>
              </motion.div>

              {/* Trust bar */}
              <motion.div variants={fadeUp} custom={4} className="flex flex-wrap items-center lg:justify-start justify-center gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><Shield className="h-3.5 w-3.5 text-success" /> {t("No credit card", "कोई कार्ड नहीं")}</span>
                <span className="inline-flex items-center gap-1.5"><Smartphone className="h-3.5 w-3.5 text-primary" /> {t("Works on any device", "हर डिवाइस पर चले")}</span>
                <span className="inline-flex items-center gap-1.5"><Languages className="h-3.5 w-3.5 text-secondary" /> {t("English & हिंदी", "अंग्रेज़ी और हिंदी")}</span>
              </motion.div>
            </motion.div>

            {/* 3D-style product showcase */}
            <HeroShowcase lang={lang} />
          </div>

          {/* Exam ribbon */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-10 md:mt-14 space-y-2.5">
            <p className="text-center text-[10px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground">
              {t("Trusted for 80+ exams", "80+ परीक्षाओं के लिए भरोसेमंद")}
            </p>
            <ExamMarquee items={exams.slice(0, 24)} />
            <ExamMarquee items={exams.slice(24)} reverse />
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}
            className="mt-8 flex justify-center"
          >
            <motion.div animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
              <ChevronDown className="h-5 w-5 text-muted-foreground/50" />
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* How This App Works — Student-friendly Explainer (Bilingual) */}
      <AnimatedSection className="py-12 md:py-20 max-w-5xl mx-auto px-4">
        <div className="text-center mb-10 md:mb-14">
          <motion.span variants={fadeUp} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-bold mb-3">
            <PlayCircle className="w-3 h-3" /> {t("How It Works", "यह ऐप कैसे काम करता है")}
          </motion.span>
          <motion.h2 variants={fadeUp} className="text-2xl md:text-4xl font-display font-black text-foreground mb-3 leading-tight">
            {t("Your Smart Study Buddy in 4 Easy Steps", "4 आसान स्टेप्स में आपका स्मार्ट स्टडी पार्टनर")}
          </motion.h2>
          <motion.p variants={fadeUp} className="text-muted-foreground text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            {t(
              "No coaching needed. Sign up, pick your exam, and get a complete study plan built just for you.",
              "किसी कोचिंग की ज़रूरत नहीं। साइन अप करें, अपनी परीक्षा चुनें और अपनी पूरी स्टडी प्लान तुरंत पाएँ।"
            )}
          </motion.p>
        </div>

        <motion.div variants={stagger} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {[
            {
              icon: UserPlus,
              en: { title: "1. Sign Up Free", desc: "Create your free account in 30 seconds with email or phone." },
              hi: { title: "1. फ्री साइन अप", desc: "ईमेल या फ़ोन से 30 सेकंड में फ्री अकाउंट बनाएँ।" },
            },
            {
              icon: GraduationCap,
              en: { title: "2. Pick Your Exam", desc: "Choose from JEE, NEET, UPSC, SSC and 15+ more — set exam date & study hours." },
              hi: { title: "2. अपनी परीक्षा चुनें", desc: "JEE, NEET, UPSC, SSC और 15+ परीक्षाओं में से चुनें — डेट और घंटे सेट करें।" },
            },
            {
              icon: Brain,
              en: { title: "3. Get Your Plan", desc: "The app builds a complete syllabus and a day-wise schedule made just for you." },
              hi: { title: "3. स्मार्ट प्लान पाएँ", desc: "ऐप आपके लिए पूरा सिलेबस और रोज़ाना का स्टडी शेड्यूल बनाता है।" },
            },
            {
              icon: Rocket,
              en: { title: "4. Study & Win", desc: "Read notes, give daily quizzes & mock tests, track streaks — crack the exam." },
              hi: { title: "4. पढ़ें और जीतें", desc: "नोट्स पढ़ें, डेली क्विज़ और मॉक टेस्ट दें, स्ट्रीक बनाएँ — परीक्षा क्रैक करें।" },
            },
          ].map((s, i) => {
            const c = lang === "hi" ? s.hi : s.en;
            return (
              <motion.div key={i} variants={fadeUp} custom={i}
                className="relative bg-card rounded-2xl p-5 border border-border/50 shadow-sm hover:shadow-lg hover:border-primary/30 transition-all"
              >
                <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full gradient-primary flex items-center justify-center shadow-md">
                  <span className="text-xs font-black text-primary-foreground">{i + 1}</span>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                  <s.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-display font-bold text-foreground text-base mb-1.5">{c.title}</h3>
                <p className="text-muted-foreground text-xs md:text-sm leading-relaxed">{c.desc}</p>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Benefits strip */}
        <motion.div variants={fadeUp} className="mt-10 bg-gradient-to-br from-primary/5 via-card to-secondary/5 rounded-2xl p-5 md:p-8 border border-border/50">
          <h3 className="font-display font-bold text-foreground text-lg md:text-xl mb-4 text-center">
            {t("Why students love StudyPlanner+", "स्टूडेंट्स को StudyPlanner+ क्यों पसंद है")}
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { en: "Saves 4+ hours daily — no more planning, just studying", hi: "रोज़ 4+ घंटे बचाएँ — प्लानिंग की चिंता छोड़ें, बस पढ़ें" },
              { en: "Personalized for your exam, your pace, your timing", hi: "आपकी परीक्षा, आपकी रफ़्तार और टाइमिंग के हिसाब से" },
              { en: "Daily quizzes lock the topic — you remember more", hi: "डेली क्विज़ टॉपिक पक्का करते हैं — ज़्यादा याद रहता है" },
              { en: "Mock tests just like the real exam — practice fearlessly", hi: "असली परीक्षा जैसे मॉक टेस्ट — डरकर नहीं, आत्मविश्वास से तैयारी" },
              { en: "Instant doubt solver 24/7 — no question goes unanswered", hi: "24/7 इंस्टेंट डाउट सॉल्वर — हर सवाल का जवाब मिलेगा" },
              { en: "Works on any phone, even offline as a free app", hi: "किसी भी फ़ोन पर चले — ऑफ़लाइन भी, फ्री ऐप की तरह" },
            ].map((b, i) => (
              <div key={i} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-foreground/90 leading-relaxed">{lang === "hi" ? b.hi : b.en}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Button onClick={() => navigate("/auth")} size="lg" className="h-12 px-8 text-base font-display font-bold rounded-xl shadow-lg gap-2">
              <Sparkles className="h-5 w-5" /> {t("Try It Free Now", "अभी फ्री में आज़माएँ")} <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="text-[11px] text-muted-foreground mt-2">
              {t("5-day free trial · No credit card", "5 दिन का फ्री ट्रायल · कोई कार्ड नहीं चाहिए")}
            </p>
          </div>
        </motion.div>
      </AnimatedSection>

      {/* Stats Bar */}
      <AnimatedSection className="py-9 md:py-12 border-y border-border/50 bg-card/60 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{
          backgroundImage: "radial-gradient(hsl(var(--primary)) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }} />
        <div className="relative max-w-4xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-6">
          {[
            { icon: GraduationCap, to: 80, suffix: "+", label: t("Exams Supported", "समर्थित परीक्षाएँ") },
            { icon: Brain, to: 100, suffix: "%", label: t("Smart Study Plans", "स्मार्ट स्टडी प्लान") },
            { icon: FileText, to: 5000, suffix: "+", label: t("Topics Covered", "कवर किए टॉपिक") },
            { icon: MessageCircle, to: 24, suffix: "/7", label: t("Doubt Solver", "डाउट सॉल्वर") },
          ].map((s, i) => (
            <motion.div key={s.label} variants={fadeUp} custom={i}
              className="text-center rounded-2xl border border-border/50 bg-background/50 py-4 px-2 hover:border-primary/30 transition-colors"
            >
              <s.icon className="h-5 w-5 mx-auto mb-2 text-primary" />
              <div className="text-2xl md:text-3xl font-display font-black gradient-text">
                <CountUp to={s.to} suffix={s.suffix} />
              </div>
              <div className="text-[11px] md:text-sm text-muted-foreground font-semibold mt-1">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </AnimatedSection>

      {/* Study Life Gallery */}
      <AnimatedSection className="py-12 md:py-20 max-w-6xl mx-auto px-4">
        <SectionHeading
          badge={t("Made for Real Students", "असली स्टूडेंट्स के लिए")}
          title={t("A Library in Your Pocket", "आपकी जेब में पूरी लाइब्रेरी")}
          subtitle={t(
            "Structured notes, disciplined routines and a focused study environment — wherever you sit down to prepare.",
            "व्यवस्थित नोट्स, अनुशासित रूटीन और पढ़ाई का फोकस्ड माहौल — जहाँ भी आप तैयारी करें।"
          )}
        />
        <motion.div variants={stagger} className="grid md:grid-cols-3 gap-4 md:gap-5">
          {[
            { img: libraryImg, en: { t: "Library-grade structure", d: "Every subject, unit and topic organised like a well-kept library shelf." }, hi: { t: "लाइब्रेरी जैसी व्यवस्था", d: "हर विषय, यूनिट और टॉपिक लाइब्रेरी की शेल्फ़ जैसा व्यवस्थित।" } },
            { img: studentsImg, en: { t: "Built for aspirants", d: "Made for Indian competitive exam students preparing at home or in a group." }, hi: { t: "एस्पिरेंट्स के लिए", d: "घर पर या ग्रुप में तैयारी करने वाले भारतीय स्टूडेंट्स के लिए।" } },
            { img: booksImg, en: { t: "Notes that stay with you", d: "Save topics and notes for offline revision — books without the weight." }, hi: { t: "नोट्स हमेशा साथ", d: "टॉपिक और नोट्स ऑफ़लाइन रिवीज़न के लिए सेव करें — किताबों का बोझ नहीं।" } },
          ].map((c, i) => {
            const copy = lang === "hi" ? c.hi : c.en;
            return (
              <motion.figure key={i} variants={fadeUp} custom={i}
                className="group relative overflow-hidden rounded-3xl border border-border/50 shadow-sm hover:shadow-xl transition-all"
              >
                <img
                  src={c.img}
                  alt={copy.t}
                  loading="lazy"
                  width={1280}
                  height={860}
                  className="h-56 md:h-72 w-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/85 to-transparent p-4 pt-10">
                  <h3 className="font-display font-bold text-foreground text-sm md:text-base">{copy.t}</h3>
                  <p className="text-muted-foreground text-xs mt-1 leading-relaxed">{copy.d}</p>
                </figcaption>
              </motion.figure>
            );
          })}
        </motion.div>
      </AnimatedSection>

      {/* Supported Exams */}
      <AnimatedSection className="py-12 md:py-20 max-w-5xl mx-auto px-4">
        <SectionHeading
          badge={t("Exams We Support", "समर्थित परीक्षाएँ")}
          title={t("Prepare for 80+ Competitive Exams", "80+ प्रतियोगी परीक्षाओं की तैयारी")}
          subtitle={t(
            "Engineering, medical, civil services, banking, teaching, defence, law, MBA and more — all covered.",
            "इंजीनियरिंग, मेडिकल, सिविल सर्विस, बैंकिंग, टीचिंग, डिफेंस, लॉ, MBA और भी बहुत कुछ।"
          )}
        />
        <motion.div variants={stagger} className="flex flex-wrap justify-center gap-2 md:gap-2.5">
          {exams.map((exam, i) => {
            const tints = [
              "bg-primary/10 text-primary border-primary/20 hover:bg-primary/15",
              "bg-secondary/10 text-secondary border-secondary/20 hover:bg-secondary/15",
              "bg-accent/10 text-accent border-accent/20 hover:bg-accent/15",
            ];
            const tint = tints[i % tints.length];
            return (
              <motion.span key={exam} variants={fadeUp} custom={Math.min(i, 8)}
                className={`px-3 py-1.5 rounded-full border text-[11px] md:text-xs font-semibold shadow-sm transition-all cursor-default ${tint}`}
              >
                {exam}
              </motion.span>
            );
          })}
        </motion.div>
      </AnimatedSection>

      {/* How It Works */}
      <AnimatedSection className="py-12 md:py-20 bg-card/30">
        <div className="max-w-4xl mx-auto px-4">
          <SectionHeading
            badge="How It Works"
            title="From Zero to Exam-Ready in 5 Steps"
            subtitle="The app handles the planning so you can focus entirely on learning"
          />
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-6 md:left-1/2 top-0 bottom-0 w-px bg-border/60 hidden md:block" />
            <div className="space-y-6 md:space-y-0">
              {howItWorks.map((item, i) => (
                <motion.div key={item.step} variants={fadeUp} custom={i}
                  className={`flex items-start gap-4 md:gap-8 relative ${i % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'} md:items-center md:py-8`}
                >
                  <div className={`flex-1 ${i % 2 === 0 ? 'md:text-right' : 'md:text-left'} hidden md:block`}>
                    <h3 className="font-display font-bold text-foreground text-lg">{item.title}</h3>
                    <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="relative z-10 flex-shrink-0">
                    <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center shadow-lg">
                      <item.icon className="w-5 h-5 text-primary-foreground" />
                    </div>
                  </div>
                  <div className="flex-1 md:hidden">
                    <div className="text-[10px] font-bold text-primary mb-0.5">STEP {item.step}</div>
                    <h3 className="font-display font-bold text-foreground text-sm">{item.title}</h3>
                    <p className="text-muted-foreground text-xs mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className={`flex-1 hidden md:block ${i % 2 === 0 ? '' : 'text-right'}`}>
                    <span className="text-[10px] font-bold text-primary">STEP {item.step}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Visual Step-by-Step Guide (Bilingual, with screenshots) */}
      <AnimatedSection className="py-12 md:py-20 max-w-6xl mx-auto px-4">
        <SectionHeading
          badge={t("Visual Guide", "विज़ुअल गाइड")}
          title={t("See How the App Works — Step by Step", "देखें ऐप कैसे काम करता है — स्टेप बाय स्टेप")}
          subtitle={t(
            "Real app screenshots to help you install, set up, and start preparing in minutes.",
            "असली ऐप स्क्रीनशॉट्स — इंस्टॉल, सेटअप और तैयारी शुरू करने में मिनटों की मदद।"
          )}
        />
        <motion.div variants={stagger} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {[
            {
              img: "/howto/signup.png",
              en: { title: "1. Install & Sign Up", desc: "Install the PWA from your browser and create a free account with email or phone." },
              hi: { title: "1. इंस्टॉल और साइन अप", desc: "ब्राउज़र से PWA इंस्टॉल करें और ईमेल या फ़ोन से फ्री अकाउंट बनाएँ।" },
            },
            {
              img: "/howto/setup.png",
              en: { title: "2. Add Your Exam", desc: "Pick your exam, exam date, daily study hours, and language — that's all we need." },
              hi: { title: "2. अपनी परीक्षा जोड़ें", desc: "परीक्षा, तारीख, रोज़ के घंटे और भाषा चुनें — बस इतना ही चाहिए।" },
            },
            {
              img: "/howto/dashboard.png",
              en: { title: "3. Get Your Dashboard", desc: "See your exam countdown, progress, streaks and today's plan in one clean view." },
              hi: { title: "3. डैशबोर्ड पाएँ", desc: "एक ही जगह पर परीक्षा काउंटडाउन, प्रगति, स्ट्रीक और आज का प्लान देखें।" },
            },
            {
              img: "/howto/today.png",
              en: { title: "4. Study Today's Topics", desc: "Open each topic, read ready-made notes, and mark done, retry or reschedule." },
              hi: { title: "4. आज के टॉपिक पढ़ें", desc: "हर टॉपिक खोलें, स्मार्ट नोट्स पढ़ें और डन, रीट्राय या रीशेड्यूल करें।" },
            },
            {
              img: "/howto/mock-test.png",
              en: { title: "5. Take Mock Tests", desc: "Real exam-style timed tests with question palette and per-question timer." },
              hi: { title: "5. मॉक टेस्ट दें", desc: "असली परीक्षा जैसा टाइम्ड टेस्ट — क्वेश्चन पैलेट और टाइमर के साथ।" },
            },
            {
              img: "/howto/stats.png",
              en: { title: "6. Track Your Growth", desc: "Weekly heatmap, accuracy, streaks, and weak-topic insights to keep improving." },
              hi: { title: "6. अपनी प्रगति देखें", desc: "साप्ताहिक हीटमैप, सटीकता, स्ट्रीक और कमज़ोर टॉपिक की जानकारी।" },
            },
          ].map((s, i) => {
            const c = lang === "hi" ? s.hi : s.en;
            return (
              <motion.div key={i} variants={fadeUp} custom={Math.min(i, 5)}
                className="group bg-card rounded-3xl border border-border/50 overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/30 transition-all"
              >
                <div className="relative bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 p-4 md:p-5">
                  <div className="absolute top-3 left-3 w-7 h-7 rounded-full gradient-primary flex items-center justify-center shadow-md z-10">
                    <span className="text-[11px] font-black text-primary-foreground">{i + 1}</span>
                  </div>
                  <div className="mx-auto max-w-[240px] rounded-2xl overflow-hidden border border-border/60 shadow-lg bg-background">
                    <img
                      src={s.img}
                      alt={c.title}
                      loading="lazy"
                      className="w-full h-auto block group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  </div>
                </div>
                <div className="p-4 md:p-5">
                  <h3 className="font-display font-bold text-foreground text-base mb-1.5">{c.title}</h3>
                  <p className="text-muted-foreground text-xs md:text-sm leading-relaxed">{c.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div variants={fadeUp} className="mt-8 text-center">
          <Button onClick={() => navigate("/how-to-use")} variant="outline" size="lg" className="h-12 px-6 rounded-xl font-bold gap-2">
            <PlayCircle className="h-5 w-5" /> {t("Read Full Guide", "पूरी गाइड पढ़ें")} <ArrowRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </AnimatedSection>


      {/* All Features */}
      <AnimatedSection className="py-12 md:py-20 max-w-5xl mx-auto px-4">
        <SectionHeading
          badge="Powerful Features"
          title="Everything You Need to Succeed"
          subtitle="Built specifically for Indian competitive exam aspirants with smart planning at its core"
        />
        <motion.div variants={stagger} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {features.map((f, i) => (
            <motion.div key={f.title} variants={fadeUp} custom={i}
              className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm hover:shadow-lg hover:border-primary/20 transition-all group"
            >
              <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <f.icon className={`h-5 w-5 ${f.color}`} />
              </div>
              <h3 className="font-display font-bold text-foreground text-sm mb-1">{f.title}</h3>
              <p className="text-muted-foreground text-xs leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </AnimatedSection>

      {/* Mock Test Highlight */}
      <AnimatedSection className="py-12 md:py-20 bg-card/30">
        <div className="max-w-4xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <motion.div variants={fadeUp}>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/10 text-secondary text-xs font-bold mb-3">
                <Trophy className="w-3 h-3" /> Mock Tests
              </span>
              <h2 className="text-2xl md:text-3xl font-display font-black text-foreground mb-4 leading-tight">
                Real Exam Experience at Home
              </h2>
              <ul className="space-y-3">
                {[
                  "Timed tests with per-question countdown",
                  "Interactive question palette with auto-scroll",
                  "Detailed score analysis & topic-wise breakdown",
                  "Speed rating, confidence score & accuracy metrics",
                  "Covers your weak topics automatically",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
            <motion.div variants={fadeUp} custom={2}
              className="bg-card rounded-2xl border border-border/50 p-6 shadow-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="font-display font-bold text-foreground text-sm">Sample Score Report</span>
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">JEE Main</span>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                {[
                  { label: "Score", value: "156/300", color: "text-primary" },
                  { label: "Accuracy", value: "78%", color: "text-secondary" },
                  { label: "Avg Time", value: "1.2 min", color: "text-primary" },
                  { label: "Confidence", value: "85%", color: "text-secondary" },
                ].map(m => (
                  <div key={m.label} className="bg-muted/50 rounded-xl p-3 text-center">
                    <div className={`text-lg font-display font-black ${m.color}`}>{m.value}</div>
                    <div className="text-[10px] text-muted-foreground font-medium">{m.label}</div>
                  </div>
                ))}
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full gradient-primary rounded-full" style={{ width: '78%' }} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-2 text-center">Your performance across 50 questions</p>
            </motion.div>
          </div>
        </div>
      </AnimatedSection>

      {/* Smart Study Material Highlight */}
      <AnimatedSection className="py-12 md:py-20 max-w-4xl mx-auto px-4">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <motion.div variants={fadeUp} custom={1} className="order-2 md:order-1">
            <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-lg">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-xs font-bold text-foreground">Smart Study Material</span>
              </div>
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="bg-primary/5 rounded-lg p-3">
                  <span className="font-bold text-foreground text-sm block mb-1">Newton's Laws of Motion</span>
                  <p className="leading-relaxed">A body continues in its state of rest or uniform motion unless acted upon by an external force...</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2">
                  <table className="w-full text-[10px]">
                    <thead><tr className="border-b border-border">
                      <th className="text-left py-1 font-bold text-foreground">Law</th>
                      <th className="text-left py-1 font-bold text-foreground">Formula</th>
                    </tr></thead>
                    <tbody>
                      <tr className="border-b border-border/50"><td className="py-1">1st Law</td><td>F = 0 → v = const</td></tr>
                      <tr><td className="py-1">2nd Law</td><td>F = ma</td></tr>
                    </tbody>
                  </table>
                </div>
                <div className="flex gap-1.5">
                  <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-[10px] font-bold">📖 Save</span>
                  <span className="px-2 py-0.5 bg-secondary/10 text-secondary rounded-full text-[10px] font-bold">🧠 Quiz</span>
                </div>
              </div>
            </div>
          </motion.div>
          <motion.div variants={fadeUp} className="order-1 md:order-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-3">
              <BookOpen className="w-3 h-3" /> Study Material
            </span>
            <h2 className="text-2xl md:text-3xl font-display font-black text-foreground mb-4 leading-tight">
              Smart Study Notes Like Never Before
            </h2>
            <ul className="space-y-3">
              {[
                "Rich formatted notes with headings & subheadings",
                "Auto-generated tables for quick comparison",
                "Key formulas highlighted for easy revision",
                "Save materials for offline reading anytime",
                "Generate topic-specific deep-dive plans",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </AnimatedSection>

      {/* Testimonials */}
      <AnimatedSection className="py-12 md:py-20 bg-card/30">
        <div className="max-w-5xl mx-auto px-4">
          <SectionHeading
            badge="Student Stories"
            title="Loved by Aspirants Across India"
            subtitle="See how StudyPlanner+ is transforming exam preparation"
          />
          <motion.div variants={stagger} className="grid sm:grid-cols-3 gap-4 md:gap-5">
            {testimonials.map((t, i) => (
              <motion.div key={t.name} variants={fadeUp} custom={i}
                className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm"
              >
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="h-3.5 w-3.5 fill-accent text-accent" />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">"{t.text}"</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center">
                    <span className="text-xs font-bold text-primary-foreground">{t.name[0]}</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-foreground">{t.name}</div>
                    <div className="text-[10px] text-muted-foreground">{t.exam} Aspirant</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </AnimatedSection>

      {/* Install PWA Section */}
      {!isStandalone && (
        <AnimatedSection className="py-12 md:py-20 max-w-4xl mx-auto px-4">
          <motion.div variants={fadeUp}
            className="gradient-primary rounded-3xl p-6 md:p-10 text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1),transparent)] pointer-events-none" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-4">
                <Download className="h-7 w-7 text-primary-foreground stroke-[2.5]" />
              </div>
              <h2 className="text-xl md:text-3xl font-display font-black text-primary-foreground mb-2">
                Install StudyPlanner+ App
              </h2>
              <p className="text-sm md:text-base text-primary-foreground/80 mb-6 max-w-md mx-auto">
                Get instant access from your home screen. Works offline, loads fast & feels like a native app.
              </p>
              {deferredPrompt ? (
                <Button size="lg" onClick={handleInstall}
                  className="bg-white text-primary hover:bg-white/90 font-display font-bold rounded-xl shadow-lg gap-2 h-12 px-8"
                >
                  <Download className="h-5 w-5 stroke-[2.5]" /> Install Now — It's Free
                </Button>
              ) : (
                <p className="text-xs text-primary-foreground/60">
                  Open this page in Chrome or Edge to install the app
                </p>
              )}
            </div>
          </motion.div>
        </AnimatedSection>
      )}

      {/* FAQ Section */}
      <AnimatedSection className="py-12 md:py-20 bg-card/30">
        <div className="max-w-3xl mx-auto px-4">
          <SectionHeading
            badge="FAQ"
            title="Frequently Asked Questions"
            subtitle="Got questions? We've got answers"
          />
          <motion.div variants={stagger} className="space-y-2">
            {faqs.map((faq, i) => (
              <motion.div key={i} variants={fadeUp} custom={i}>
                <button
                  onClick={() => setOpenFaqIndex(openFaqIndex === i ? null : i)}
                  className="w-full text-left bg-card rounded-xl border border-border/50 p-4 flex items-start gap-3 hover:shadow-md transition-all"
                >
                  <span className="flex-shrink-0 mt-0.5">
                    {openFaqIndex === i ? (
                      <ChevronDown className="h-4 w-4 text-primary" />
                    ) : (
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className={`text-sm font-semibold leading-snug ${openFaqIndex === i ? "text-primary" : "text-foreground"}`}>
                      {faq.q}
                    </span>
                    <AnimatePresence>
                      {openFaqIndex === i && (
                        <motion.p
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="text-xs text-muted-foreground leading-relaxed mt-2 overflow-hidden"
                        >
                          {faq.a}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </button>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </AnimatedSection>

      {/* Final CTA */}
      <AnimatedSection className="py-16 md:py-24 text-center max-w-3xl mx-auto px-4">
        <motion.div variants={fadeUp}>
          <h2 className="text-2xl md:text-4xl font-display font-black text-foreground mb-4 leading-tight">
            Ready to Start Your <span className="gradient-text">Exam Journey?</span>
          </h2>
          <p className="text-sm md:text-base text-muted-foreground mb-8 max-w-lg mx-auto">
            Join thousands of aspirants already using StudyPlanner+ to prepare smarter. It takes less than 2 minutes to set up.
          </p>
          <Button onClick={() => navigate("/auth")} size="lg"
            className="h-13 px-10 text-base font-display font-bold rounded-xl shadow-lg gap-2"
          >
            <GraduationCap className="h-5 w-5" /> Start Preparing Now <ArrowRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </AnimatedSection>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-card/50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <BrandLogo size={28} tagline />
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
              <button onClick={() => navigate("/privacy-policy")} className="hover:text-foreground transition-colors">{t("Privacy Policy", "गोपनीयता नीति")}</button>
              <button onClick={() => navigate("/terms")} className="hover:text-foreground transition-colors">{t("Terms", "नियम")}</button>
              <button onClick={() => navigate("/refund-policy")} className="hover:text-foreground transition-colors">{t("Refund Policy", "रिफ़ंड नीति")}</button>
              <button onClick={() => navigate("/copyright")} className="hover:text-foreground transition-colors">{t("Copyright & Legal", "कॉपीराइट और कानूनी")}</button>
              <button onClick={() => navigate("/how-to-use")} className="hover:text-foreground transition-colors">{t("How to Use", "कैसे उपयोग करें")}</button>
              <button onClick={() => navigate("/faq")} className="hover:text-foreground transition-colors">{t("FAQ", "सामान्य प्रश्न")}</button>
              <button onClick={() => navigate("/contact")} className="hover:text-foreground transition-colors">{t("Contact", "संपर्क")}</button>
            </div>
            <button onClick={() => navigate("/copyright")} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
              © {new Date().getFullYear()} StudyPlanner+. {t("All rights reserved. Concept, design & workflow protected.", "सर्वाधिकार सुरक्षित। संकल्पना, डिज़ाइन और कार्यप्रवाह संरक्षित हैं।")}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
