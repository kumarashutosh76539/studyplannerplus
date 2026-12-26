import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ChevronDown, HelpCircle, Search, BookOpen, Zap, Calendar, MessageCircle, Trophy, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import Seo from "@/components/Seo";

const faqCategories = [
  {
    id: "getting-started",
    icon: BookOpen,
    titleEn: "Getting Started",
    titleHi: "शुरू करना",
    color: "blue",
    faqs: [
      {
        qEn: "How do I create an account?",
        qHi: "मैं खाता कैसे बनाऊं?",
        aEn: "Click 'Get Started' on the homepage, enter your email or phone number, and verify with the OTP sent to you. Then set your password and you're ready to go!",
        aHi: "होमपेज पर 'शुरू करें' पर क्लिक करें, अपना ईमेल या फ़ोन नंबर दर्ज करें, और आपको भेजे गए OTP से सत्यापित करें। फिर अपना पासवर्ड सेट करें और आप तैयार हैं!"
      },
      {
        qEn: "Is StudyPlanner+ really free?",
        qHi: "क्या StudyPlanner+ वास्तव में मुफ़्त है?",
        aEn: "Yes! All core features including AI study plans, daily quizzes, mock tests, study materials, and doubt solving are 100% free forever. No hidden charges, no credit card required.",
        aHi: "हाँ! AI स्टडी प्लान, दैनिक क्विज़, मॉक टेस्ट, स्टडी मैटेरियल और डाउट सॉल्विंग सहित सभी मुख्य सुविधाएं हमेशा के लिए 100% मुफ़्त हैं। कोई छिपा हुआ शुल्क नहीं, कोई क्रेडिट कार्ड की आवश्यकता नहीं।"
      },
      {
        qEn: "Which exams are supported?",
        qHi: "कौन सी परीक्षाएं समर्थित हैं?",
        aEn: "We support 15+ competitive exams including JEE Main, NEET UG, UPSC CSE, SSC CGL, GATE, CAT, CLAT, NDA, CDS, Bank PO, RRB NTPC, CTET, UGC NET, State PSCs, and more.",
        aHi: "हम JEE Main, NEET UG, UPSC CSE, SSC CGL, GATE, CAT, CLAT, NDA, CDS, Bank PO, RRB NTPC, CTET, UGC NET, State PSCs और अधिक सहित 15+ प्रतियोगी परीक्षाओं का समर्थन करते हैं।"
      },
      {
        qEn: "Can I prepare for multiple exams?",
        qHi: "क्या मैं कई परीक्षाओं की तैयारी कर सकता हूं?",
        aEn: "Absolutely! You can add multiple exams and each gets its own independent study plan, syllabus, progress tracking, and quizzes. Switch between them anytime.",
        aHi: "बिल्कुल! आप कई परीक्षाएं जोड़ सकते हैं और प्रत्येक को अपना स्वतंत्र अध्ययन योजना, पाठ्यक्रम, प्रगति ट्रैकिंग और क्विज़ मिलती है। किसी भी समय उनके बीच स्विच करें।"
      }
    ]
  },
  {
    id: "study-plans",
    icon: Calendar,
    titleEn: "Study Plans",
    titleHi: "स्टडी प्लान",
    color: "purple",
    faqs: [
      {
        qEn: "How does the AI study plan work?",
        qHi: "AI स्टडी प्लान कैसे काम करती है?",
        aEn: "When you add an exam, our AI analyzes the complete syllabus, your exam date, available study hours, and days per week to create a personalized day-by-day schedule. Every topic is covered with built-in revision days.",
        aHi: "जब आप परीक्षा जोड़ते हैं, तो हमारा AI पूर्ण पाठ्यक्रम, आपकी परीक्षा की तारीख, उपलब्ध अध्ययन घंटे और सप्ताह के दिनों का विश्लेषण करके एक व्यक्तिगत दिन-प्रतिदिन शेड्यूल बनाता है। हर विषय को अंतर्निहित संशोधन दिनों के साथ कवर किया जाता है।"
      },
      {
        qEn: "Can I modify my study plan?",
        qHi: "क्या मैं अपनी स्टडी प्लान को संशोधित कर सकता हूं?",
        aEn: "Yes! You can update your exam date, change available study hours, or adjust days per week. The plan will automatically regenerate to fit your new schedule.",
        aHi: "हाँ! आप अपनी परीक्षा की तारीख अपडेट कर सकते हैं, उपलब्ध अध्ययन घंटे बदल सकते हैं, या सप्ताह के दिन समायोजित कर सकते हैं। योजना स्वचालित रूप से आपके नए शेड्यूल के अनुसार फिर से तैयार हो जाएगी।"
      },
      {
        qEn: "What if I miss a day?",
        qHi: "अगर मैं एक दिन छूट जाऊं तो क्या होगा?",
        aEn: "No problem! Missed topics automatically carry forward to the next available day. You can also manually reschedule topics or mark them for later study.",
        aHi: "कोई समस्या नहीं! छूटे हुए विषय स्वचालित रूप से अगले उपलब्ध दिन तक आगे बढ़ते हैं। आप मैन्युअल रूप से विषयों को पुनर्निर्धारित भी कर सकते हैं या उन्हें बाद के अध्ययन के लिए चिह्नित कर सकते हैं।"
      },
      {
        qEn: "How do I track my progress?",
        qHi: "मैं अपनी प्रगति को कैसे ट्रैक करूं?",
        aEn: "Go to 'My Exams' to see your complete study plan with color-coded progress. Green = completed, Yellow = in progress, Red = pending. The Stats page shows detailed analytics.",
        aHi: "'मेरी परीक्षाएं' पर जाएं और रंग-कोडित प्रगति के साथ अपनी पूर्ण अध्ययन योजना देखें। हरा = पूर्ण, पीला = प्रगति में, लाल = लंबित। आँकड़े पृष्ठ विस्तृत विश्लेषण दिखाता है।"
      }
    ]
  },
  {
    id: "quizzes-tests",
    icon: Zap,
    titleEn: "Quizzes & Tests",
    titleHi: "क्विज़ और टेस्ट",
    color: "green",
    faqs: [
      {
        qEn: "How do daily quizzes work?",
        qHi: "दैनिक क्विज़ कैसे काम करती हैं?",
        aEn: "Each day, after studying your scheduled topics, take a 10-question MCQ quiz to test your understanding. Score 60% or above to mark the topic complete. If you score less, the topic is marked for re-study.",
        aHi: "हर दिन, अपने निर्धारित विषयों का अध्ययन करने के बाद, अपनी समझ का परीक्षण करने के लिए 10-प्रश्न MCQ क्विज़ लें। विषय को पूर्ण चिह्नित करने के लिए 60% या अधिक स्कोर करें। यदि आप कम स्कोर करते हैं, तो विषय को फिर से अध्ययन के लिए चिह्नित किया जाता है।"
      },
      {
        qEn: "What happens if I fail a quiz?",
        qHi: "अगर मैं क्विज़ में फेल हो जाऊं तो क्या होगा?",
        aEn: "Don't worry! You can retry after 1 hour. Use this time to review the topic using Study Material. The app tracks your attempts and helps identify weak areas.",
        aHi: "चिंता मत करो! आप 1 घंटे बाद फिर से प्रयास कर सकते हैं। इस समय का उपयोग स्टडी मैटेरियल का उपयोग करके विषय की समीक्षा करने के लिए करें। ऐप आपके प्रयासों को ट्रैक करता है और कमजोर क्षेत्रों की पहचान करने में मदद करता है।"
      },
      {
        qEn: "How are mock tests different from daily quizzes?",
        qHi: "मॉक टेस्ट दैनिक क्विज़ से कैसे अलग हैं?",
        aEn: "Mock tests are full-length exams with real exam interface, question palette, timer, and detailed analytics. They simulate the actual exam experience and help you practice time management.",
        aHi: "मॉक टेस्ट वास्तविक परीक्षा इंटरफ़ेस, प्रश्न पैलेट, टाइमर और विस्तृत विश्लेषण के साथ पूर्ण-लंबाई की परीक्षाएं हैं। वे वास्तविक परीक्षा अनुभव का अनुकरण करते हैं और आपको समय प्रबंधन का अभ्यास करने में मदद करते हैं।"
      },
      {
        qEn: "Can I retake mock tests?",
        qHi: "क्या मैं मॉक टेस्ट फिर से ले सकता हूं?",
        aEn: "Yes! You can take mock tests multiple times. Each attempt is saved with detailed analytics so you can track your improvement over time.",
        aHi: "हाँ! आप कई बार मॉक टेस्ट ले सकते हैं। प्रत्येक प्रयास को विस्तृत विश्लेषण के साथ सहेजा जाता है ताकि आप समय के साथ अपने सुधार को ट्रैक कर सकें।"
      }
    ]
  },
  {
    id: "study-material",
    icon: BookOpen,
    titleEn: "Study Material",
    titleHi: "स्टडी मैटेरियल",
    color: "yellow",
    faqs: [
      {
        qEn: "How do I generate study material?",
        qHi: "मैं स्टडी मैटेरियल कैसे बनाऊं?",
        aEn: "Click on any topic or the 'Study Material' button to instantly generate comprehensive notes with diagrams, tables, formulas, and examples. You can save these for offline access.",
        aHi: "किसी भी विषय या 'स्टडी मैटेरियल' बटन पर क्लिक करें और तुरंत आरेख, तालिका, सूत्र और उदाहरणों के साथ व्यापक नोट्स उत्पन्न करें। आप इन्हें ऑफ़लाइन पहुंच के लिए सहेज सकते हैं।"
      },
      {
        qEn: "Can I save study materials?",
        qHi: "क्या मैं स्टडी मैटेरियल सहेज सकता हूं?",
        aEn: "Yes! Click the bookmark icon to save any study material, quiz, or topic. Access all saved items from the Bookmarks page for quick revision.",
        aHi: "हाँ! किसी भी स्टडी मैटेरियल, क्विज़ या विषय को सहेजने के लिए बुकमार्क आइकन पर क्लिक करें। त्वरित संशोधन के लिए बुकमार्क पृष्ठ से सभी सहेजी गई वस्तुओं तक पहुंचें।"
      },
      {
        qEn: "Are study materials available offline?",
        qHi: "क्या स्टडी मैटेरियल ऑफ़लाइन उपलब्ध हैं?",
        aEn: "Yes! StudyPlanner+ works as a Progressive Web App (PWA). Install it on your phone and saved study materials will be available offline.",
        aHi: "हाँ! StudyPlanner+ एक Progressive Web App (PWA) के रूप में काम करता है। इसे अपने फ़ोन पर इंस्टॉल करें और सहेजी गई स्टडी मैटेरियल ऑफ़लाइन उपलब्ध होगी।"
      },
      {
        qEn: "What are flashcards and how do I use them?",
        qHi: "फ्लैशकार्ड क्या हैं और मैं उनका उपयोग कैसे करूं?",
        aEn: "Flashcards are quick revision cards with key concepts. Click on any topic to generate flashcards. They're perfect for last-minute revision before exams.",
        aHi: "फ्लैशकार्ड मुख्य अवधारणाओं के साथ त्वरित संशोधन कार्ड हैं। फ्लैशकार्ड उत्पन्न करने के लिए किसी भी विषय पर क्लिक करें। वे परीक्षा से पहले अंतिम-मिनट संशोधन के लिए एकदम सही हैं।"
      }
    ]
  },
  {
    id: "doubt-solving",
    icon: MessageCircle,
    titleEn: "Doubt Solving",
    titleHi: "संदेह समाधान",
    color: "pink",
    faqs: [
      {
        qEn: "How does the doubt solver work?",
        qHi: "संदेह समाधानकर्ता कैसे काम करता है?",
        aEn: "Click the 'Ask Doubt' button, type or paste your question, and get instant detailed explanations with step-by-step solutions. Available 24/7 for any topic.",
        aHi: "'संदेह पूछें' बटन पर क्लिक करें, अपना प्रश्न टाइप या पेस्ट करें, और चरण-दर-चरण समाधान के साथ तुरंत विस्तृत स्पष्टीकरण प्राप्त करें। किसी भी विषय के लिए 24/7 उपलब्ध।"
      },
      {
        qEn: "Is there a limit on doubts I can ask?",
        qHi: "क्या मैं जितने संदेह पूछ सकता हूं उस पर कोई सीमा है?",
        aEn: "No! Ask unlimited doubts completely free. We want to remove every barrier to your learning success.",
        aHi: "नहीं! पूरी तरह से मुफ्त में असीमित संदेह पूछें। हम आपकी सीखने की सफलता में हर बाधा को दूर करना चाहते हैं।"
      },
      {
        qEn: "Can I ask doubts in Hindi?",
        qHi: "क्या मैं हिंदी में संदेह पूछ सकता हूं?",
        aEn: "Yes! You can ask doubts in both English and Hindi. The system understands both languages and provides answers accordingly.",
        aHi: "हाँ! आप अंग्रेजी और हिंदी दोनों में संदेह पूछ सकते हैं। सिस्टम दोनों भाषाओं को समझता है और तदनुसार उत्तर प्रदान करता है।"
      }
    ]
  },
  {
    id: "account-settings",
    icon: Settings,
    titleEn: "Account & Settings",
    titleHi: "खाता और सेटिंग्स",
    color: "indigo",
    faqs: [
      {
        qEn: "How do I change my exam date?",
        qHi: "मैं अपनी परीक्षा की तारीख कैसे बदलूं?",
        aEn: "Go to 'My Exams', select your exam, click 'Edit', and update the exam date. Your study plan will automatically adjust to the new timeline.",
        aHi: "'मेरी परीक्षाएं' पर जाएं, अपनी परीक्षा का चयन करें, 'संपादित करें' पर क्लिक करें, और परीक्षा की तारीख अपडेट करें। आपकी स्टडी प्लान स्वचालित रूप से नई समयरेखा के अनुसार समायोजित हो जाएगी।"
      },
      {
        qEn: "Can I delete my account?",
        qHi: "क्या मैं अपना खाता हटा सकता हूं?",
        aEn: "Yes. Go to Profile > Settings > Account > Delete Account. This will permanently delete all your data. This action cannot be undone.",
        aHi: "हाँ। प्रोफ़ाइल > सेटिंग्स > खाता > खाता हटाएं पर जाएं। यह आपके सभी डेटा को स्थायी रूप से हटा देगा। इस क्रिया को पूर्ववत नहीं किया जा सकता।"
      },
      {
        qEn: "How do I turn off notifications?",
        qHi: "मैं सूचनाएं कैसे बंद करूं?",
        aEn: "Go to Profile > Settings > Notifications. You can customize which notifications you want to receive - study reminders, motivational quotes, or achievement updates.",
        aHi: "प्रोफ़ाइल > सेटिंग्स > सूचनाएं पर जाएं। आप अनुकूलित कर सकते हैं कि आप कौन सी सूचनाएं प्राप्त करना चाहते हैं - अध्ययन अनुस्मारक, प्रेरक उद्धरण, या उपलब्धि अपडेट।"
      },
      {
        qEn: "Is my data secure?",
        qHi: "क्या मेरा डेटा सुरक्षित है?",
        aEn: "Yes! We use industry-standard encryption to protect your data. Your information is stored securely and never shared with third parties. Read our Privacy Policy for details.",
        aHi: "हाँ! हम आपके डेटा की सुरक्षा के लिए उद्योग-मानक एन्क्रिप्शन का उपयोग करते हैं। आपकी जानकारी सुरक्षित रूप से संग्रहीत है और कभी भी तीसरे पक्ष के साथ साझा नहीं की जाती है। विवरण के लिए हमारी गोपनीयता नीति पढ़ें।"
      }
    ]
  }
];

const FAQ = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const lang = useLanguage().language === "hindi" ? "hi" : "en";
  const [openFaqIndex, setOpenFaqIndex] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredFaqs = faqCategories.filter(category => {
    if (selectedCategory && category.id !== selectedCategory) return false;
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return category.faqs.some(faq => 
      faq.qEn.toLowerCase().includes(query) || 
      faq.qHi.includes(query) ||
      faq.aEn.toLowerCase().includes(query) ||
      faq.aHi.includes(query)
    );
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-950">
      <Seo 
        title="FAQ - Frequently Asked Questions | StudyPlanner+" 
        description="Find answers to common questions about StudyPlanner+. Learn how to use study plans, quizzes, mock tests, and more." 
        path="/faq" 
      />
      
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-blue-600" />
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">
              {t("Frequently Asked Questions", "अक्सर पूछे जाने वाले प्रश्न")}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Introduction */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            {t("How Can We Help You?", "हम आपकी कैसे मदद कर सकते हैं?")}
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-8">
            {t(
              "Find answers to common questions about using StudyPlanner+",
              "StudyPlanner+ का उपयोग करने के बारे में सामान्य प्रश्नों के उत्तर खोजें"
            )}
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              type="text"
              placeholder={t("Search for answers...", "उत्तर खोजें...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-14 text-base border-2 border-gray-300 dark:border-gray-700 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
          {faqCategories.map((category) => {
            const Icon = category.icon;
            const isSelected = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(isSelected ? null : category.id)}
                className={`p-4 rounded-xl border-2 transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-lg'
                    : 'border-gray-200 dark:border-gray-800 hover:border-blue-400 dark:hover:border-blue-600'
                }`}
              >
                <Icon className={`h-6 w-6 mx-auto mb-2 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`} />
                <p className={`text-xs font-semibold ${isSelected ? 'text-blue-600' : 'text-gray-900 dark:text-white'}`}>
                  {lang === "hi" ? category.titleHi : category.titleEn}
                </p>
              </button>
            );
          })}
        </div>

        {/* FAQ Sections */}
        <div className="space-y-8">
          {filteredFaqs.map((category) => {
            const Icon = category.icon;
            return (
              <div key={category.id}>
                <div className="flex items-center gap-3 mb-6">
                  <div className={`w-10 h-10 rounded-xl bg-${category.color}-100 dark:bg-${category.color}-900/30 flex items-center justify-center`}>
                    <Icon className={`h-5 w-5 text-${category.color}-600`} />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {lang === "hi" ? category.titleHi : category.titleEn}
                  </h3>
                </div>

                <div className="space-y-4">
                  {category.faqs.map((faq, index) => {
                    const faqId = `${category.id}-${index}`;
                    const isOpen = openFaqIndex === faqId;
                    const question = lang === "hi" ? faq.qHi : faq.qEn;
                    const answer = lang === "hi" ? faq.aHi : faq.aEn;

                    return (
                      <Card 
                        key={faqId} 
                        className="border-2 border-gray-200 dark:border-gray-800 hover:border-blue-400 dark:hover:border-blue-600 transition-colors overflow-hidden"
                      >
                        <button
                          onClick={() => setOpenFaqIndex(isOpen ? null : faqId)}
                          className="w-full p-6 flex items-center justify-between text-left"
                        >
                          <span className="font-semibold text-gray-900 dark:text-white pr-4">
                            {question}
                          </span>
                          <ChevronDown 
                            className={`h-5 w-5 text-gray-600 flex-shrink-0 transition-transform ${
                              isOpen ? 'transform rotate-180' : ''
                            }`}
                          />
                        </button>
                        
                        <AnimatePresence>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <div className="px-6 pb-6 pt-0">
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                                  {answer}
                                </p>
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
          })}
        </div>

        {/* Still Have Questions */}
        <div className="mt-16 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-2xl p-8 border-2 border-blue-200 dark:border-blue-800 text-center">
          <Trophy className="h-12 w-12 text-blue-600 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {t("Still Have Questions?", "अभी भी प्रश्न हैं?")}
          </h3>
          <p className="text-gray-700 dark:text-gray-300 mb-6 max-w-2xl mx-auto">
            {t(
              "Can't find what you're looking for? Our support team is here to help!",
              "वह नहीं मिल रहा जो आप ढूंढ रहे हैं? हमारी सहायता टीम मदद के लिए यहाँ है!"
            )}
          </p>
          <Button 
            onClick={() => navigate("/contact-us")}
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
          >
            <MessageCircle className="h-5 w-5 mr-2" />
            {t("Contact Support", "सहायता से संपर्क करें")}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FAQ;
