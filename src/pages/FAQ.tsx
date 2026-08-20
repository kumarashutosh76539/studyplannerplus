import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronDown, ChevronRight, HelpCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import Seo from "@/components/Seo";

const faqsBilingual = [
  {
    qEn: "How does StudyPlanner+ create my study plan?",
    qHi: "StudyPlanner+ मेरी अध्ययन योजना कैसे बनाता है?",
    aEn: "When you add an exam, we generate a personalized day-by-day study plan based on your exam date, available study hours, days per week, and the complete syllabus. Each day is assigned specific topics so you cover everything before the exam.",
    aHi: "जब आप परीक्षा जोड़ते हैं, हम आपकी परीक्षा तिथि, उपलब्ध अध्ययन घंटे, हफ्ते के दिन और पूरे सिलेबस के आधार पर दिन-वार व्यक्तिगत योजना बनाते हैं। हर दिन के लिए विशेष टॉपिक तय होते हैं ताकि परीक्षा से पहले सब कुछ कवर हो जाए।",
  },
  {
    qEn: "How do I mark a topic as completed?",
    qHi: "मैं किसी टॉपिक को पूरा कैसे चिह्नित करूँ?",
    aEn: "Go to 'Today's Progress' and click 'Mark Done' on your scheduled topic. You'll need to pass a short quiz to confirm your understanding. If you score 60% or above, the topic is marked complete.",
    aHi: "'आज की प्रगति' पर जाएँ और अपने टॉपिक पर 'पूर्ण चिह्नित करें' पर क्लिक करें। समझ की पुष्टि के लिए छोटी क्विज़ पास करनी होगी। 60% या अधिक स्कोर पर टॉपिक पूरा हो जाता है।",
  },
  {
    qEn: "What happens if I fail the quiz?",
    qHi: "अगर मैं क्विज़ में फेल हो जाऊँ तो क्या होगा?",
    aEn: "Don't worry! If you score below 60%, the topic is marked for re-study. You can retry the quiz after 2 hours. Use this time to review the topic using the Study Plan feature.",
    aHi: "चिंता न करें! अगर स्कोर 60% से कम है, टॉपिक दोबारा पढ़ने के लिए चिह्नित होता है। 2 घंटे बाद क्विज़ दोबारा दे सकते हैं। इस समय में अध्ययन योजना से टॉपिक का रिवीज़न करें।",
  },
  {
    qEn: "What is the Daily Test?",
    qHi: "डेली टेस्ट क्या है?",
    aEn: "After completing a topic quiz, a 30-question test is automatically generated based on your day's topics. It includes a timer, and your performance (learning score, speed, confidence) is tracked over time in the Stats page.",
    aHi: "टॉपिक क्विज़ पूरा करने के बाद, दिन के टॉपिक्स पर 30 प्रश्नों का टेस्ट अपने आप बनता है। इसमें टाइमर होता है, और प्रदर्शन (लर्निंग स्कोर, गति, आत्मविश्वास) आँकड़े पेज पर ट्रैक होता है।",
  },
  {
    qEn: "Can I study topics from future dates?",
    qHi: "क्या मैं आगे की तारीखों के टॉपिक पढ़ सकता हूँ?",
    aEn: "The app focuses on today's scheduled topics to keep you on track. However, you can view your complete study plan in 'My Exams' to see upcoming topics.",
    aHi: "ऐप आपको ट्रैक पर रखने के लिए आज के टॉपिक्स पर ध्यान देता है। आप 'मेरी परीक्षाएँ' में पूरी योजना देख सकते हैं।",
  },
  {
    qEn: "How does the Study Plan work?",
    qHi: "अध्ययन योजना कैसे काम करती है?",
    aEn: "Click on any topic or the 'Study Plan' button to get a detailed, structured study guide generated specifically for that topic. You can save these plans for later reference.",
    aHi: "किसी भी टॉपिक या 'अध्ययन योजना' बटन पर क्लिक करके उस टॉपिक के लिए विस्तृत गाइड पाएँ। इन योजनाओं को बाद के लिए सहेज सकते हैं।",
  },
  {
    qEn: "Can I add multiple exams?",
    qHi: "क्या मैं कई परीक्षाएँ जोड़ सकता हूँ?",
    aEn: "Yes! You can prepare for multiple exams simultaneously. Each exam gets its own syllabus, study plan, and progress tracking.",
    aHi: "हाँ! आप एक साथ कई परीक्षाओं की तैयारी कर सकते हैं। हर परीक्षा का अपना सिलेबस, योजना और प्रगति होती है।",
  },
  {
    qEn: "What is the Bookmark feature?",
    qHi: "बुकमार्क फीचर क्या है?",
    aEn: "You can bookmark important topics for quick access later. All bookmarked topics are available in the 'Bookmarks' section with optional notes.",
    aHi: "आप जरूरी टॉपिक्स को बुकमार्क कर सकते हैं ताकि बाद में जल्दी देख सकें। सभी बुकमार्क 'बुकमार्क' सेक्शन में नोट्स के साथ उपलब्ध हैं।",
  },
  {
    qEn: "How is my learning score calculated?",
    qHi: "मेरा लर्निंग स्कोर कैसे गिना जाता है?",
    aEn: "Your learning score considers both accuracy and speed. Fast correct answers score higher than slow ones. This helps measure how well you've truly learned the material.",
    aHi: "लर्निंग स्कोर सटीकता और गति दोनों को देखता है। तेज़ सही उत्तरों का स्कोर ज्यादा होता है। इससे पता चलता है कि आपने सच में कितना सीखा है।",
  },
  {
    qEn: "Is my data safe?",
    qHi: "क्या मेरा डेटा सुरक्षित है?",
    aEn: "Yes, your data is securely stored and only accessible to you. We use industry-standard security practices. Read our Privacy Policy for more details.",
    aHi: "हाँ, आपका डेटा सुरक्षित है और केवल आपको दिखता है। हम उद्योग-मानक सुरक्षा का उपयोग करते हैं। अधिक जानकारी के लिए गोपनीयता नीति पढ़ें।",
  },
  {
    qEn: "Can I change my exam date after setup?",
    qHi: "क्या मैं सेटअप के बाद परीक्षा तिथि बदल सकता हूँ?",
    aEn: "Currently, you would need to set up the exam again with the new date. We recommend planning carefully when setting your exam date.",
    aHi: "फिलहाल आपको नई तारीख के साथ परीक्षा दोबारा सेट करनी होगी। परीक्षा तिथि चुनते समय सोच-समझकर तय करें।",
  },
  {
    qEn: "The app is not loading properly. What should I do?",
    qHi: "ऐप ठीक से लोड नहीं हो रहा। मुझे क्या करना चाहिए?",
    aEn: "Try refreshing the page or clearing your browser cache. If the issue persists, try logging out and logging back in. Contact us if the problem continues.",
    aHi: "पेज को रिफ्रेश करें या ब्राउज़र कैश साफ करें। फिर भी समस्या रहे तो लॉग आउट करके दोबारा लॉगिन करें। समस्या बनी रहे तो हमसे संपर्क करें।",
  },
];

const FAQ = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <Seo title={"StudyPlanner+ FAQ | Study Plans, Quizzes, Premium & Referrals"} description={"Answers to common questions about StudyPlanner+: how AI study plans are made, daily quizzes, mock tests, premium pricing, referrals and language support."} path={"/faq"} />
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> {t("Back", "वापस")}
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <HelpCircle className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-display font-black gradient-text">{t("FAQ", "सामान्य प्रश्न")}</h1>
      </div>
      <p className="text-sm text-muted-foreground">{t("Frequently asked questions about StudyPlanner+", "StudyPlanner+ के बारे में अक्सर पूछे जाने वाले प्रश्न")}</p>

      <div className="space-y-2">
        {faqsBilingual.map((faq, i) => {
          const q = language === "hindi" ? faq.qHi : faq.qEn;
          const a = language === "hindi" ? faq.aHi : faq.aEn;
          return (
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
                  {q}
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
                      <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">{a}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default FAQ;
