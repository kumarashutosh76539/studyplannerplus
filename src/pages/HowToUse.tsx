import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Languages, UserPlus, BookOpen, CalendarCheck, BarChart3,
  ClipboardList, Sparkles, Bookmark, MessageCircle, Crown, Share2,
  Bell, CheckCircle2, ChevronRight,
} from "lucide-react";

type Lang = "en" | "hi";

interface Step {
  num: number;
  icon: any;
  title: { en: string; hi: string };
  body: { en: string; hi: string };
  image?: string;
  tips?: { en: string[]; hi: string[] };
}

const STEPS: Step[] = [
  {
    num: 1,
    icon: UserPlus,
    image: "/howto/signup.png",
    title: {
      en: "Create your free account",
      hi: "अपना मुफ्त अकाउंट बनाएँ",
    },
    body: {
      en: "Sign up with your email, full name, date of birth and a 10-digit phone number. You'll start with a 3-day free trial — no credit card needed.",
      hi: "अपना ईमेल, पूरा नाम, जन्म तिथि और 10 अंकों का फोन नंबर डालकर साइन-अप करें। आपको 3 दिन का मुफ्त ट्रायल मिलेगा — कोई कार्ड की ज़रूरत नहीं।",
    },
    tips: {
      en: [
        "Use a real email — we send important updates there.",
        "Tap the eye icon to show or hide your password.",
      ],
      hi: [
        "असली ईमेल का इस्तेमाल करें — हम वहीं ज़रूरी अपडेट भेजते हैं।",
        "पासवर्ड दिखाने/छिपाने के लिए आँख वाले आइकन पर टैप करें।",
      ],
    },
  },
  {
    num: 2,
    icon: BookOpen,
    image: "/howto/setup.png",
    title: {
      en: "Set up your exam",
      hi: "अपनी परीक्षा सेट करें",
    },
    body: {
      en: "Pick from popular Indian exams like UPSC, SSC, JEE, NEET, CTET, UPTET and more. Choose your medium (English or Hindi), exam date, daily study hours and weekly rest days. You can add up to 3 exams.",
      hi: "UPSC, SSC, JEE, NEET, CTET, UPTET जैसी लोकप्रिय भारतीय परीक्षाओं में से चुनें। माध्यम (अंग्रेज़ी या हिन्दी), परीक्षा तिथि, रोज़ाना अध्ययन के घंटे और साप्ताहिक विश्राम दिन तय करें। आप अधिकतम 3 परीक्षाएँ जोड़ सकते हैं।",
    },
    tips: {
      en: [
        "Be honest about your daily hours — the plan adapts to you.",
        "Rest days are protected; no study tasks are scheduled on them.",
      ],
      hi: [
        "अपने रोज़ के घंटे सही दर्ज करें — योजना उसी हिसाब से बनेगी।",
        "विश्राम दिनों पर कोई अध्ययन कार्य नहीं रखा जाएगा।",
      ],
    },
  },
  {
    num: 3,
    icon: CalendarCheck,
    image: "/howto/today.png",
    title: {
      en: "Study your daily plan",
      hi: "रोज़ाना अपनी योजना पढ़ें",
    },
    body: {
      en: "Open the Today screen to see your topics for the day. Tap 'Study Plan' for an AI-generated topic breakdown, 'Material' for full notes, and 'Mark Done' once you finish each topic.",
      hi: "आज के विषय देखने के लिए Today स्क्रीन खोलें। AI द्वारा बना टॉपिक ब्रेकडाउन देखने के लिए 'Study Plan', पूरी नोट्स के लिए 'Material' और टॉपिक पूरा होने पर 'Mark Done' पर टैप करें।",
    },
    tips: {
      en: [
        "Missed a day? It's automatically rescheduled — don't worry.",
        "Bookmark tough topics to revisit them anytime.",
      ],
      hi: [
        "कोई दिन छूट गया? वह अपने आप दोबारा शेड्यूल हो जाएगा।",
        "कठिन टॉपिक्स को बुकमार्क करें ताकि बाद में देख सकें।",
      ],
    },
  },
  {
    num: 4,
    icon: Sparkles,
    title: {
      en: "Pass the topic quiz",
      hi: "टॉपिक क्विज़ पास करें",
    },
    body: {
      en: "After studying a topic, take its short quiz. Pass to lock it in as complete. If you fail, the same topic comes back 3 hours later so the concept actually sticks.",
      hi: "टॉपिक पढ़ने के बाद उसका छोटा क्विज़ दें। पास होने पर टॉपिक पूरा माना जाएगा। फेल होने पर वही टॉपिक 3 घंटे बाद दोबारा आएगा ताकि कॉन्सेप्ट अच्छे से याद रहे।",
    },
  },
  {
    num: 5,
    icon: ClipboardList,
    image: "/howto/mock-test.png",
    title: {
      en: "Take auto mock tests",
      hi: "ऑटो मॉक टेस्ट दें",
    },
    body: {
      en: "Every time you finish ~10% of the syllabus, a mock test unlocks automatically and stays available for 7 days. Mocks check speed, accuracy and confidence across mixed topics.",
      hi: "जब आप लगभग 10% सिलेबस पूरा करते हैं, एक मॉक टेस्ट अपने आप अनलॉक होता है और 7 दिनों तक उपलब्ध रहता है। मॉक मिश्रित टॉपिक्स पर गति, सटीकता और आत्मविश्वास जाँचता है।",
    },
  },
  {
    num: 6,
    icon: BarChart3,
    image: "/howto/stats.png",
    title: {
      en: "Track your progress",
      hi: "अपनी प्रगति ट्रैक करें",
    },
    body: {
      en: "Open Stats to see your weekly / monthly completion chart, overall efficiency, weak and strong topics, and mock test trends. Use insights to focus on what needs work.",
      hi: "साप्ताहिक/मासिक पूर्णता चार्ट, समग्र दक्षता, कमज़ोर और मजबूत टॉपिक्स तथा मॉक टेस्ट ट्रेंड देखने के लिए Stats खोलें। इन जानकारियों से तय करें कि कहाँ ज़्यादा मेहनत चाहिए।",
    },
  },
  {
    num: 7,
    icon: Bookmark,
    title: {
      en: "Use extra tools",
      hi: "अतिरिक्त टूल्स का उपयोग करें",
    },
    body: {
      en: "Flashcards for quick revision, Doubt Solver to ask any question in plain language, and Bookmarks to save important topics. Everything is generated in your chosen medium — English or Hindi.",
      hi: "त्वरित रिवीजन के लिए Flashcards, सामान्य भाषा में सवाल पूछने के लिए Doubt Solver और महत्वपूर्ण टॉपिक्स सहेजने के लिए Bookmarks। सबकुछ आपके चुने माध्यम — अंग्रेज़ी या हिन्दी — में बनेगा।",
    },
  },
  {
    num: 8,
    icon: Share2,
    title: {
      en: "Invite friends, earn bonus days",
      hi: "दोस्तों को बुलाएँ, बोनस दिन कमाएँ",
    },
    body: {
      en: "Share your referral link from the Referrals screen. Every time a friend signs up using your link, you earn +3 bonus days on your plan — works for both trial and premium.",
      hi: "Referrals स्क्रीन से अपना रेफ़रल लिंक शेयर करें। जब भी आपका कोई दोस्त आपके लिंक से साइन-अप करता है, आपको अपनी प्लान पर +3 बोनस दिन मिलते हैं — ट्रायल और प्रीमियम दोनों पर।",
    },
  },
  {
    num: 9,
    icon: Crown,
    title: {
      en: "Upgrade to Premium (optional)",
      hi: "Premium में अपग्रेड (वैकल्पिक)",
    },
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

  useEffect(() => {
    try { localStorage.setItem("sp_howto_lang", lang); } catch {}
    document.title = lang === "en"
      ? "How to use StudyPlanner+ — Step-by-step guide"
      : "StudyPlanner+ कैसे इस्तेमाल करें — चरण-दर-चरण गाइड";
  }, [lang]);

  const t = (en: string, hi: string) => (lang === "en" ? en : hi);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/80 border-b border-border/50">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t("Back", "वापस")}</span>
          </button>
          <div className="flex items-center gap-2">
            <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-7 w-7 rounded-lg" />
            <span className="font-display font-bold text-sm">StudyPlanner+</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="h-9 px-3 text-xs font-bold rounded-xl gap-1.5"
            aria-label="Change language"
          >
            <Languages className="h-3.5 w-3.5" />
            {lang === "en" ? "हिं" : "EN"}
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="px-4 pt-10 pb-8 max-w-3xl mx-auto text-center">
        <Badge className="mb-3 bg-primary/10 text-primary border-primary/20 font-bold">
          {t("Step-by-Step Guide", "चरण-दर-चरण गाइड")}
        </Badge>
        <h1 className="text-3xl md:text-4xl font-display font-black tracking-tight">
          {t("How to use StudyPlanner+", "StudyPlanner+ कैसे इस्तेमाल करें")}
        </h1>
        <p className="mt-3 text-sm md:text-base text-muted-foreground max-w-xl mx-auto">
          {t(
            "From sign-up to your first mock test — a quick visual walkthrough of every feature in the app.",
            "साइन-अप से आपके पहले मॉक टेस्ट तक — ऐप के हर फीचर का त्वरित विज़ुअल गाइड।",
          )}
        </p>
      </section>

      {/* Steps */}
      <section className="px-4 pb-10 max-w-3xl mx-auto space-y-4">
        {STEPS.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.num} className="border-0 shadow-md overflow-hidden">
              <CardContent className="p-4 md:p-6">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex-shrink-0 h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-display font-black">
                    {s.num}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-primary mb-1">
                      <Icon className="h-4 w-4" />
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        {t("Step", "चरण")} {s.num}
                      </span>
                    </div>
                    <h2 className="text-lg md:text-xl font-display font-black leading-tight">
                      {s.title[lang]}
                    </h2>
                  </div>
                </div>

                <p className="text-sm md:text-[15px] text-muted-foreground leading-relaxed">
                  {s.body[lang]}
                </p>

                {s.image && (
                  <div className="mt-4 rounded-2xl overflow-hidden border border-border/50 bg-muted/30 flex items-center justify-center p-3 md:p-4">
                    <img
                      src={s.image}
                      alt={s.title[lang]}
                      loading="lazy"
                      className="max-h-[420px] w-auto rounded-xl shadow-lg"
                    />
                  </div>
                )}

                {s.tips && (
                  <div className="mt-4 rounded-xl bg-primary/5 border border-primary/15 p-3 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      {t("Tips", "सुझाव")}
                    </p>
                    {s.tips[lang].map((tip, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs md:text-sm">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary flex-shrink-0 mt-0.5" />
                        <span className="text-foreground/90">{tip}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Notification permission note */}
      <section className="px-4 pb-10 max-w-3xl mx-auto">
        <Card className="border-0 shadow-sm bg-accent/5 border border-accent/20">
          <CardContent className="p-4 flex items-start gap-3">
            <Bell className="h-5 w-5 text-accent flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-display font-bold text-sm">
                {t("Allow notifications", "नोटिफिकेशन की अनुमति दें")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {t(
                  "We send daily reminders, mock test alerts and important updates. Enable notifications from your browser or device settings.",
                  "हम रोज़ाना रिमाइंडर, मॉक टेस्ट अलर्ट और ज़रूरी अपडेट भेजते हैं। ब्राउज़र या डिवाइस सेटिंग्स से नोटिफिकेशन ऑन करें।",
                )}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16 max-w-3xl mx-auto text-center">
        <h3 className="text-xl md:text-2xl font-display font-black mb-2">
          {t("Ready to start?", "शुरू करने के लिए तैयार?")}
        </h3>
        <p className="text-sm text-muted-foreground mb-5">
          {t(
            "Your 3-day free trial begins the moment you sign up.",
            "आपका 3 दिन का मुफ्त ट्रायल साइन-अप करते ही शुरू हो जाता है।",
          )}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            size="lg"
            onClick={() => navigate("/auth")}
            className="h-12 px-6 text-base font-display font-bold rounded-xl gap-2 w-full sm:w-auto"
          >
            {t("Get started — it's free", "शुरू करें — मुफ्त है")}
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate("/faq")}
            className="h-12 px-6 text-base font-display font-bold rounded-xl gap-2 w-full sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" />
            {t("Read FAQ", "FAQ पढ़ें")}
          </Button>
        </div>
      </section>

      <footer className="border-t border-border/50 py-6 text-center text-xs text-muted-foreground">
        © 2026 StudyPlanner+. {t("All rights reserved.", "सर्वाधिकार सुरक्षित।")}
      </footer>
    </div>
  );
};

export default HowToUse;
