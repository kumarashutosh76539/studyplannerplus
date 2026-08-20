import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Languages, UserPlus, BookOpen, CalendarCheck, BarChart3,
  ClipboardList, Sparkles, Bookmark, MessageCircle, Crown, Share2,
  Bell, CheckCircle2, ChevronRight, Rocket, PlayCircle,
} from "lucide-react";
import Seo from "@/components/Seo";

type Lang = "en" | "hi";

interface Step {
  num: number;
  icon: any;
  accent: string; // tailwind gradient utility
  title: { en: string; hi: string };
  body: { en: string; hi: string };
  image?: string;
  tips?: { en: string[]; hi: string[] };
}

const STEPS: Step[] = [
  {
    num: 1,
    icon: UserPlus,
    accent: "from-indigo-500 to-violet-500",
    image: "/howto/signup.png",
    title: { en: "Create your free account", hi: "अपना मुफ्त अकाउंट बनाएँ" },
    body: {
      en: "Sign up with your email, full name, date of birth and a 10-digit phone number. You'll start with a 3-day free trial — no credit card needed.",
      hi: "अपना ईमेल, पूरा नाम, जन्म तिथि और 10 अंकों का फोन नंबर डालकर साइन-अप करें। आपको 3 दिन का मुफ्त ट्रायल मिलेगा — कोई कार्ड की ज़रूरत नहीं।",
    },
    tips: {
      en: ["Use a real email — we send important updates there.", "Tap the eye icon to show or hide your password."],
      hi: ["असली ईमेल का इस्तेमाल करें — हम वहीं ज़रूरी अपडेट भेजते हैं।", "पासवर्ड दिखाने/छिपाने के लिए आँख वाले आइकन पर टैप करें।"],
    },
  },
  {
    num: 2,
    icon: BookOpen,
    accent: "from-blue-500 to-cyan-500",
    image: "/howto/setup.png",
    title: { en: "Set up your exam", hi: "अपनी परीक्षा सेट करें" },
    body: {
      en: "Pick from popular Indian exams like UPSC, SSC, JEE, NEET, CTET, UPTET and more. Choose your medium (English or Hindi), exam date, daily study hours and weekly rest days. You can add up to 3 exams.",
      hi: "UPSC, SSC, JEE, NEET, CTET, UPTET जैसी लोकप्रिय भारतीय परीक्षाओं में से चुनें। माध्यम (अंग्रेज़ी या हिन्दी), परीक्षा तिथि, रोज़ाना अध्ययन के घंटे और साप्ताहिक विश्राम दिन तय करें। आप अधिकतम 3 परीक्षाएँ जोड़ सकते हैं।",
    },
    tips: {
      en: ["Be honest about your daily hours — the plan adapts to you.", "Rest days are protected; no study tasks are scheduled on them."],
      hi: ["अपने रोज़ के घंटे सही दर्ज करें — योजना उसी हिसाब से बनेगी।", "विश्राम दिनों पर कोई अध्ययन कार्य नहीं रखा जाएगा।"],
    },
  },
  {
    num: 3,
    icon: CalendarCheck,
    accent: "from-emerald-500 to-teal-500",
    image: "/howto/today.png",
    title: { en: "Study your daily plan", hi: "रोज़ाना अपनी योजना पढ़ें" },
    body: {
      en: "Open the Today screen to see your topics for the day. Tap 'Study Plan' for an AI-generated topic breakdown, 'Material' for full notes, and 'Mark Done' once you finish each topic.",
      hi: "आज के विषय देखने के लिए Today स्क्रीन खोलें। AI द्वारा बना टॉपिक ब्रेकडाउन देखने के लिए 'Study Plan', पूरी नोट्स के लिए 'Material' और टॉपिक पूरा होने पर 'Mark Done' पर टैप करें।",
    },
    tips: {
      en: ["Missed a day? It's automatically rescheduled — don't worry.", "Bookmark tough topics to revisit them anytime."],
      hi: ["कोई दिन छूट गया? वह अपने आप दोबारा शेड्यूल हो जाएगा।", "कठिन टॉपिक्स को बुकमार्क करें ताकि बाद में देख सकें।"],
    },
  },
  {
    num: 4,
    icon: Sparkles,
    accent: "from-amber-500 to-orange-500",
    title: { en: "Pass the topic quiz", hi: "टॉपिक क्विज़ पास करें" },
    body: {
      en: "After studying a topic, take its short quiz. Pass to lock it in as complete. If you fail, the same topic comes back 3 hours later so the concept actually sticks.",
      hi: "टॉपिक पढ़ने के बाद उसका छोटा क्विज़ दें। पास होने पर टॉपिक पूरा माना जाएगा। फेल होने पर वही टॉपिक 3 घंटे बाद दोबारा आएगा ताकि कॉन्सेप्ट अच्छे से याद रहे।",
    },
  },
  {
    num: 5,
    icon: ClipboardList,
    accent: "from-rose-500 to-pink-500",
    image: "/howto/mock-test.png",
    title: { en: "Take auto mock tests", hi: "ऑटो मॉक टेस्ट दें" },
    body: {
      en: "Every time you finish ~10% of the syllabus, a mock test unlocks automatically and stays available for 7 days. Mocks check speed, accuracy and confidence across mixed topics.",
      hi: "जब आप लगभग 10% सिलेबस पूरा करते हैं, एक मॉक टेस्ट अपने आप अनलॉक होता है और 7 दिनों तक उपलब्ध रहता है। मॉक मिश्रित टॉपिक्स पर गति, सटीकता और आत्मविश्वास जाँचता है।",
    },
  },
  {
    num: 6,
    icon: BarChart3,
    accent: "from-fuchsia-500 to-purple-500",
    image: "/howto/stats.png",
    title: { en: "Track your progress", hi: "अपनी प्रगति ट्रैक करें" },
    body: {
      en: "Open Stats to see your weekly / monthly completion chart, overall efficiency, weak and strong topics, and mock test trends. Use insights to focus on what needs work.",
      hi: "साप्ताहिक/मासिक पूर्णता चार्ट, समग्र दक्षता, कमज़ोर और मजबूत टॉपिक्स तथा मॉक टेस्ट ट्रेंड देखने के लिए Stats खोलें। इन जानकारियों से तय करें कि कहाँ ज़्यादा मेहनत चाहिए।",
    },
  },
  {
    num: 7,
    icon: Bookmark,
    accent: "from-sky-500 to-blue-500",
    title: { en: "Use extra tools", hi: "अतिरिक्त टूल्स का उपयोग करें" },
    body: {
      en: "Flashcards for quick revision, Doubt Solver to ask any question in plain language, and Bookmarks to save important topics. Everything is generated in your chosen medium — English or Hindi.",
      hi: "त्वरित रिवीजन के लिए Flashcards, सामान्य भाषा में सवाल पूछने के लिए Doubt Solver और महत्वपूर्ण टॉपिक्स सहेजने के लिए Bookmarks। सबकुछ आपके चुने माध्यम — अंग्रेज़ी या हिन्दी — में बनेगा।",
    },
  },
  {
    num: 8,
    icon: Share2,
    accent: "from-green-500 to-emerald-500",
    title: { en: "Invite friends, earn bonus days", hi: "दोस्तों को बुलाएँ, बोनस दिन कमाएँ" },
    body: {
      en: "Share your referral link from the Referrals screen. Every time a friend signs up using your link, you earn +3 bonus days on your plan — works for both trial and premium.",
      hi: "Referrals स्क्रीन से अपना रेफ़रल लिंक शेयर करें। जब भी आपका कोई दोस्त आपके लिंक से साइन-अप करता है, आपको अपनी प्लान पर +3 बोनस दिन मिलते हैं — ट्रायल और प्रीमियम दोनों पर।",
    },
  },
  {
    num: 9,
    icon: Crown,
    accent: "from-yellow-500 to-amber-500",
    title: { en: "Upgrade to Premium (optional)", hi: "Premium में अपग्रेड (वैकल्पिक)" },
    body: {
      en: "When your trial ends, unlock unlimited access from ₹49 / 30 days. Choose 30, 90 or 365-day plans, pay securely with Razorpay (UPI / cards), and your account activates instantly.",
      hi: "ट्रायल खत्म होने पर ₹49 / 30 दिन से असीमित एक्सेस पाएँ। 30, 90 या 365 दिन की प्लान चुनें, Razorpay (UPI/कार्ड) से सुरक्षित भुगतान करें और आपका अकाउंट तुरन्त सक्रिय हो जाएगा।",
    },
  },
];

const HowToUse = () => {
  const navigate = useNavigate();
  const [lang, setLang] = useState<Lang>(() => {
    if (typeof window === "undefined") return "en";
    return (localStorage.getItem("sp_howto_lang") as Lang) || "en";
  });
  const [activeStep, setActiveStep] = useState(1);

  useEffect(() => {
    try { localStorage.setItem("sp_howto_lang", lang); } catch {}
    document.title = lang === "en"
      ? "How to use StudyPlanner+ — Step-by-step guide"
      : "StudyPlanner+ कैसे इस्तेमाल करें — चरण-दर-चरण गाइड";
  }, [lang]);

  // Track active step from scroll
  useEffect(() => {
    const handleScroll = () => {
      const steps = document.querySelectorAll("[data-step]");
      let current = 1;
      steps.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.4) {
          current = Number((el as HTMLElement).dataset.step || 1);
        }
      });
      setActiveStep(current);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const t = (en: string, hi: string) => (lang === "en" ? en : hi);

  const jumpTo = (n: number) => {
    const el = document.querySelector(`[data-step="${n}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const progress = useMemo(() => (activeStep / STEPS.length) * 100, [activeStep]);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Seo title={"How to Use StudyPlanner+ | Step-by-Step Guide (English & Hindi)"} description={"Learn how to install StudyPlanner+, create an account, set your exam, follow the daily study plan, take quizzes and mock tests — explained step by step in English and Hindi."} path={"/how-to-use"} />
      {/* Background ornaments */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute top-40 -left-24 h-72 w-72 rounded-full bg-secondary/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-2xl bg-background/70 border-b border-border/50">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm font-bold text-foreground hover:text-primary transition-colors h-10 -ml-2 px-2 rounded-xl active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="hidden sm:inline">{t("Back", "वापस")}</span>
          </button>
          <div className="flex items-center gap-2">
            <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-7 w-7 rounded-lg shadow-sm" />
            <span className="font-display font-extrabold text-sm tracking-tight">StudyPlanner+</span>
          </div>
          {/* Segmented language pill */}
          <div className="relative inline-flex bg-muted rounded-full p-0.5 h-9 text-[11px] font-bold">
            <span
              className="absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-full bg-card shadow-sm transition-transform duration-300 ease-out"
              style={{ transform: lang === "en" ? "translateX(0%)" : "translateX(100%)" }}
            />
            <button
              onClick={() => setLang("en")}
              className={`relative z-10 px-3 rounded-full transition-colors ${lang === "en" ? "text-primary" : "text-muted-foreground"}`}
            >EN</button>
            <button
              onClick={() => setLang("hi")}
              className={`relative z-10 px-3 rounded-full transition-colors ${lang === "hi" ? "text-primary" : "text-muted-foreground"}`}
            >हिं</button>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-[3px] bg-muted/60">
          <div
            className="h-full bg-gradient-to-r from-primary via-secondary to-accent transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {/* Hero */}
      <section className="px-4 pt-10 pb-6 max-w-3xl mx-auto text-center animate-fade-in">
        <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 font-bold rounded-full px-3 py-1 gap-1.5 hover:bg-primary/15">
          <Sparkles className="h-3 w-3" />
          {t("Step-by-Step Guide", "चरण-दर-चरण गाइड")}
        </Badge>
        <h1 className="text-[28px] sm:text-4xl md:text-5xl font-display font-black tracking-tight leading-[1.1]">
          {t("How to use", "कैसे इस्तेमाल करें")}{" "}
          <span className="gradient-text">StudyPlanner+</span>
        </h1>
        <p className="mt-4 text-[14px] sm:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
          {t(
            "From sign-up to your first mock test — a quick visual walkthrough of every feature in the app.",
            "साइन-अप से आपके पहले मॉक टेस्ट तक — ऐप के हर फीचर का त्वरित विज़ुअल गाइड।",
          )}
        </p>

        {/* Quick stats */}
        <div className="mt-6 grid grid-cols-3 gap-2 max-w-md mx-auto">
          {[
            { v: "9", l: t("Steps", "चरण") },
            { v: "2", l: t("Languages", "भाषाएँ") },
            { v: "5 min", l: t("To read", "पढ़ने में") },
          ].map((s, i) => (
            <div key={i} className="rounded-2xl bg-card/60 backdrop-blur border border-border/50 p-3 shadow-sm">
              <div className="text-lg font-display font-black gradient-text leading-none">{s.v}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick jump chips */}
      <div className="sticky top-[57px] z-30 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-3xl mx-auto px-4 py-2.5">
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide -mx-1 px-1">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const active = activeStep === s.num;
              return (
                <button
                  key={s.num}
                  onClick={() => jumpTo(s.num)}
                  className={`flex-shrink-0 flex items-center gap-1.5 h-8 px-3 rounded-full text-[11px] font-bold transition-all ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30 scale-105"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{s.num}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Steps timeline */}
      <section className="px-4 pt-6 pb-10 max-w-3xl mx-auto">
        <div className="relative">
          {/* Vertical timeline line */}
          <div className="absolute left-[19px] top-2 bottom-2 w-[2px] bg-gradient-to-b from-primary/30 via-border to-transparent rounded-full" />

          <div className="space-y-5">
            {STEPS.map((s, idx) => {
              const Icon = s.icon;
              return (
                <article
                  key={s.num}
                  data-step={s.num}
                  className="relative pl-12 scroll-mt-32 animate-fade-in"
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  {/* Numbered timeline node */}
                  <div className={`absolute left-0 top-0 h-10 w-10 rounded-2xl bg-gradient-to-br ${s.accent} text-white font-display font-black flex items-center justify-center shadow-lg shadow-primary/20 ring-4 ring-background`}>
                    {s.num}
                  </div>

                  <div className="rounded-3xl bg-card/80 backdrop-blur border border-border/60 shadow-sm hover:shadow-md transition-all overflow-hidden">
                    <div className="p-4 sm:p-5">
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`h-7 w-7 rounded-lg bg-gradient-to-br ${s.accent} bg-opacity-10 flex items-center justify-center`}>
                          <Icon className="h-4 w-4 text-white" />
                        </div>
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                          {t("Step", "चरण")} {s.num} / {STEPS.length}
                        </span>
                      </div>

                      <h2 className="text-[17px] sm:text-xl font-display font-black leading-tight tracking-tight">
                        {s.title[lang]}
                      </h2>

                      <p className="mt-2 text-[13.5px] sm:text-[15px] text-muted-foreground leading-relaxed">
                        {s.body[lang]}
                      </p>

                      {s.image && (
                        <div className="mt-4 relative">
                          {/* Phone mockup frame */}
                          <div className="mx-auto max-w-[240px] sm:max-w-[260px] relative">
                            <div className={`absolute -inset-3 bg-gradient-to-br ${s.accent} opacity-20 blur-2xl rounded-[2.5rem]`} />
                            <div className="relative rounded-[2rem] border-[6px] border-foreground/90 bg-foreground/90 shadow-2xl overflow-hidden">
                              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-4 bg-foreground/90 rounded-b-xl z-10" />
                              <img
                                src={s.image}
                                alt={s.title[lang]}
                                loading="lazy"
                                className="w-full h-auto block bg-background"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {s.tips && (
                        <div className="mt-4 rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 border border-primary/15 p-3.5 space-y-2">
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-primary flex items-center gap-1.5">
                            <Sparkles className="h-3 w-3" />
                            {t("Pro Tips", "प्रो टिप्स")}
                          </p>
                          {s.tips[lang].map((tip, i) => (
                            <div key={i} className="flex items-start gap-2 text-[13px]">
                              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                              <span className="text-foreground/90 leading-snug">{tip}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Notification permission note */}
      <section className="px-4 pb-8 max-w-3xl mx-auto">
        <div className="rounded-3xl bg-gradient-to-br from-accent/10 via-accent/5 to-transparent border border-accent/25 p-4 sm:p-5 flex items-start gap-3">
          <div className="h-10 w-10 rounded-2xl bg-accent/15 flex items-center justify-center flex-shrink-0">
            <Bell className="h-5 w-5 text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display font-extrabold text-[15px]">
              {t("Allow notifications", "नोटिफिकेशन की अनुमति दें")}
            </p>
            <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">
              {t(
                "We send daily reminders, mock test alerts and important updates. Enable notifications from your browser or device settings.",
                "हम रोज़ाना रिमाइंडर, मॉक टेस्ट अलर्ट और ज़रूरी अपडेट भेजते हैं। ब्राउज़र या डिवाइस सेटिंग्स से नोटिफिकेशन ऑन करें।",
              )}
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 max-w-3xl mx-auto">
        <div className="relative rounded-3xl overflow-hidden p-6 sm:p-10 text-center bg-gradient-to-br from-primary via-primary to-secondary text-primary-foreground shadow-xl shadow-primary/25">
          <div aria-hidden className="absolute inset-0 opacity-20">
            <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/30 blur-2xl" />
            <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
          </div>
          <div className="relative">
            <div className="inline-flex h-12 w-12 rounded-2xl bg-white/15 backdrop-blur items-center justify-center mb-4">
              <Rocket className="h-6 w-6" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-display font-black mb-2 tracking-tight">
              {t("Ready to start?", "शुरू करने के लिए तैयार?")}
            </h3>
            <p className="text-[13.5px] sm:text-base opacity-90 mb-6 max-w-md mx-auto">
              {t(
                "Your 3-day free trial begins the moment you sign up. No card. No commitment.",
                "आपका 3 दिन का मुफ्त ट्रायल साइन-अप करते ही शुरू हो जाता है। कोई कार्ड नहीं, कोई बंधन नहीं।",
              )}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                size="lg"
                onClick={() => navigate("/auth")}
                className="h-12 px-6 text-[15px] font-display font-extrabold rounded-2xl gap-2 w-full sm:w-auto bg-white text-primary hover:bg-white/95 hover:scale-[1.02] transition-transform shadow-lg"
              >
                <PlayCircle className="h-5 w-5" />
                {t("Get started — it's free", "शुरू करें — मुफ्त है")}
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate("/faq")}
                className="h-12 px-6 text-[15px] font-display font-extrabold rounded-2xl gap-2 w-full sm:w-auto bg-transparent border-white/40 text-white hover:bg-white/10 hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
                {t("Read FAQ", "FAQ पढ़ें")}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-6 text-center text-xs text-muted-foreground">
        © 2026 StudyPlanner+. {t("All rights reserved.", "सर्वाधिकार सुरक्षित।")}
      </footer>
    </div>
  );
};

export default HowToUse;
