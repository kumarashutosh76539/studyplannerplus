import { ArrowLeft, Shield, Lock, Eye, Database, UserCheck, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";
import { useLanguage } from "@/contexts/LanguageContext";

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-950">
      <Seo 
        title="Privacy Policy | StudyPlanner+" 
        description="Learn how StudyPlanner+ collects, uses, and protects your personal data, study progress, and information." 
        path="/privacy-policy" 
      />
      
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">
              {t("Privacy Policy", "गोपनीयता नीति")}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Introduction */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg border border-gray-200 dark:border-gray-800 mb-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
              <Shield className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                {t("Your Privacy Matters to Us", "आपकी गोपनीयता हमारे लिए महत्वपूर्ण है")}
              </h2>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                {t("Last updated: December 2024", "अंतिम अद्यतन: दिसंबर 2024")}
              </p>
            </div>
          </div>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
            {t(
              "At StudyPlanner+, we are committed to protecting your personal information and your right to privacy. This Privacy Policy explains what information we collect, how we use it, and your rights regarding your data.",
              "StudyPlanner+ में, हम आपकी व्यक्तिगत जानकारी और आपकी गोपनीयता के अधिकार की रक्षा के लिए प्रतिबद्ध हैं। यह गोपनीयता नीति बताती है कि हम कौन सी जानकारी एकत्र करते हैं, इसका उपयोग कैसे करते हैं, और आपके डेटा के संबंध में आपके अधिकार क्या हैं।"
            )}
          </p>
        </div>

        {/* Section 1: Information We Collect */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg border border-gray-200 dark:border-gray-800 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <Database className="h-5 w-5 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {t("1. Information We Collect", "1. हम कौन सी जानकारी एकत्र करते हैं")}
            </h3>
          </div>

          <div className="space-y-6">
            <div>
              <h4 className="font-bold text-gray-900 dark:text-white mb-2">
                {t("Personal Information:", "व्यक्तिगत जानकारी:")}
              </h4>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>{t("Name and email address when you create an account", "खाता बनाते समय नाम और ईमेल पता")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>{t("Phone number (optional) for account recovery", "खाता पुनर्प्राप्ति के लिए फ़ोन नंबर (वैकल्पिक)")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>{t("Profile information including profile picture", "प्रोफ़ाइल चित्र सहित प्रोफ़ाइल जानकारी")}</span>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 dark:text-white mb-2">
                {t("Study Data:", "अध्ययन डेटा:")}
              </h4>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>{t("Selected exams and study preferences", "चयनित परीक्षाएं और अध्ययन प्राथमिकताएं")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>{t("Study plans, completed topics, and progress tracking", "अध्ययन योजना, पूर्ण विषय और प्रगति ट्रैकिंग")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>{t("Quiz scores, mock test results, and performance analytics", "क्विज़ स्कोर, मॉक टेस्ट परिणाम और प्रदर्शन विश्लेषण")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>{t("Study materials you generate or save", "आपके द्वारा बनाई या सहेजी गई अध्ययन सामग्री")}</span>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 dark:text-white mb-2">
                {t("Usage Information:", "उपयोग जानकारी:")}
              </h4>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">•</span>
                  <span>{t("Device information (browser, OS, screen size)", "डिवाइस जानकारी (ब्राउज़र, OS, स्क्रीन आकार)")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">•</span>
                  <span>{t("IP address and location (country/city level only)", "IP पता और स्थान (केवल देश/शहर स्तर)")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">•</span>
                  <span>{t("Usage patterns and feature interactions", "उपयोग पैटर्न और सुविधा इंटरैक्शन")}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Section 2: How We Use Your Information */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg border border-gray-200 dark:border-gray-800 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <UserCheck className="h-5 w-5 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {t("2. How We Use Your Information", "2. हम आपकी जानकारी का उपयोग कैसे करते हैं")}
            </h3>
          </div>

          <div className="space-y-4 text-gray-700 dark:text-gray-300">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-800">
              <span className="text-2xl">📚</span>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white mb-1">
                  {t("To Provide Our Services", "हमारी सेवाएं प्रदान करने के लिए")}
                </p>
                <p className="text-sm">{t("Create personalized study plans, generate quizzes, track progress, and provide performance analytics", "व्यक्तिगत अध्ययन योजना बनाएं, क्विज़ बनाएं, प्रगति ट्रैक करें और प्रदर्शन विश्लेषण प्रदान करें")}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-800">
              <span className="text-2xl">🔔</span>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white mb-1">
                  {t("To Communicate With You", "आपसे संवाद करने के लिए")}
                </p>
                <p className="text-sm">{t("Send study reminders, motivational notifications, and important updates about your exams", "अध्ययन अनुस्मारक, प्रेरक अधिसूचनाएं और आपकी परीक्षाओं के बारे में महत्वपूर्ण अपडेट भेजें")}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-800">
              <span className="text-2xl">📊</span>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white mb-1">
                  {t("To Improve Our Platform", "हमारे प्लेटफ़ॉर्म को बेहतर बनाने के लिए")}
                </p>
                <p className="text-sm">{t("Analyze usage patterns to enhance features, fix bugs, and develop new tools to help you study better", "सुविधाओं को बढ़ाने, बग्स को ठीक करने और आपको बेहतर अध्ययन में मदद करने के लिए नए टूल विकसित करने के लिए उपयोग पैटर्न का विश्लेषण करें")}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-800">
              <span className="text-2xl">🛡️</span>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white mb-1">
                  {t("To Ensure Security", "सुरक्षा सुनिश्चित करने के लिए")}
                </p>
                <p className="text-sm">{t("Detect and prevent fraud, abuse, and unauthorized access to your account", "धोखाधड़ी, दुरुपयोग और आपके खाते तक अनधिकृत पहुंच का पता लगाएं और रोकें")}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Data Security */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg border border-gray-200 dark:border-gray-800 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
              <Lock className="h-5 w-5 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {t("3. Data Security & Protection", "3. डेटा सुरक्षा और संरक्षण")}
            </h3>
          </div>

          <div className="space-y-4 text-gray-700 dark:text-gray-300">
            <p>{t(
              "We implement industry-standard security measures to protect your information:",
              "हम आपकी जानकारी की सुरक्षा के लिए उद्योग-मानक सुरक्षा उपाय लागू करते हैं:"
            )}</p>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border border-blue-200 dark:border-blue-800">
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="h-4 w-4 text-blue-600" />
                  <span className="font-semibold text-gray-900 dark:text-white text-sm">
                    {t("Encryption", "एन्क्रिप्शन")}
                  </span>
                </div>
                <p className="text-xs">{t("All data transmitted between your device and our servers is encrypted using SSL/TLS", "आपके डिवाइस और हमारे सर्वर के बीच प्रेषित सभी डेटा SSL/TLS का उपयोग करके एन्क्रिप्ट किया गया है")}</p>
              </div>

              <div className="p-4 rounded-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="h-4 w-4 text-green-600" />
                  <span className="font-semibold text-gray-900 dark:text-white text-sm">
                    {t("Secure Storage", "सुरक्षित भंडारण")}
                  </span>
                </div>
                <p className="text-xs">{t("Your data is stored on secure cloud servers with regular backups", "आपका डेटा नियमित बैकअप के साथ सुरक्षित क्लाउड सर्वर पर संग्रहीत है")}</p>
              </div>

              <div className="p-4 rounded-lg bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border border-purple-200 dark:border-purple-800">
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="h-4 w-4 text-purple-600" />
                  <span className="font-semibold text-gray-900 dark:text-white text-sm">
                    {t("Access Control", "पहुंच नियंत्रण")}
                  </span>
                </div>
                <p className="text-xs">{t("Strict access controls ensure only authorized personnel can access your data", "सख्त पहुंच नियंत्रण सुनिश्चित करते हैं कि केवल अधिकृत कर्मी ही आपके डेटा तक पहुंच सकें")}</p>
              </div>

              <div className="p-4 rounded-lg bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20 border border-yellow-200 dark:border-yellow-800">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <span className="font-semibold text-gray-900 dark:text-white text-sm">
                    {t("Monitoring", "निगरानी")}
                  </span>
                </div>
                <p className="text-xs">{t("Continuous monitoring for suspicious activity and security threats", "संदिग्ध गतिविधि और सुरक्षा खतरों के लिए निरंतर निगरानी")}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Your Rights */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg border border-gray-200 dark:border-gray-800 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl flex items-center justify-center">
              <UserCheck className="h-5 w-5 text-yellow-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {t("4. Your Privacy Rights", "4. आपके गोपनीयता अधिकार")}
            </h3>
          </div>

          <div className="space-y-3 text-gray-700 dark:text-gray-300">
            <div className="flex items-start gap-3">
              <span className="text-blue-600 font-bold">✓</span>
              <p><strong>{t("Access:", "पहुंच:")}</strong> {t("You can request a copy of your personal data at any time", "आप किसी भी समय अपने व्यक्तिगत डेटा की एक प्रति का अनुरोध कर सकते हैं")}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-600 font-bold">✓</span>
              <p><strong>{t("Correction:", "सुधार:")}</strong> {t("Update or correct inaccurate information from your profile settings", "अपनी प्रोफ़ाइल सेटिंग से गलत जानकारी अपडेट या सुधारें")}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-600 font-bold">✓</span>
              <p><strong>{t("Deletion:", "हटाना:")}</strong> {t("Request deletion of your account and all associated data", "अपने खाते और सभी संबंधित डेटा को हटाने का अनुरोध करें")}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-600 font-bold">✓</span>
              <p><strong>{t("Export:", "निर्यात:")}</strong> {t("Download your study data in a portable format", "अपने अध्ययन डेटा को पोर्टेबल प्रारूप में डाउनलोड करें")}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-blue-600 font-bold">✓</span>
              <p><strong>{t("Opt-out:", "ऑप्ट-आउट:")}</strong> {t("Unsubscribe from promotional emails (study reminders continue)", "प्रचार ईमेल से सदस्यता समाप्त करें (अध्ययन अनुस्मारक जारी रहते हैं)")}</p>
            </div>
          </div>
        </div>

        {/* Section 5: Data Sharing */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-lg border border-gray-200 dark:border-gray-800 mb-8">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            {t("5. Data Sharing & Third Parties", "5. डेटा साझाकरण और तृतीय पक्ष")}
          </h3>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            {t(
              "We DO NOT sell, rent, or share your personal information with third parties for their marketing purposes. We only share data in these limited circumstances:",
              "हम आपकी व्यक्तिगत जानकारी को उनके विपणन उद्देश्यों के लिए तीसरे पक्ष के साथ बेचते, किराए पर नहीं देते या साझा नहीं करते हैं। हम केवल इन सीमित परिस्थितियों में डेटा साझा करते हैं:"
            )}
          </p>
          <ul className="space-y-2 text-gray-700 dark:text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-red-600 mt-1">•</span>
              <span><strong>{t("Service Providers:", "सेवा प्रदाता:")}</strong> {t("Cloud hosting, analytics, and authentication services", "क्लाउड होस्टिंग, विश्लेषण और प्रमाणीकरण सेवाएं")}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-600 mt-1">•</span>
              <span><strong>{t("Legal Requirements:", "कानूनी आवश्यकताएं:")}</strong> {t("When required by law or to protect rights and safety", "जब कानून द्वारा आवश्यक हो या अधिकारों और सुरक्षा की रक्षा के लिए")}</span>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-2xl p-8 border border-blue-200 dark:border-blue-800">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            {t("Questions About Privacy?", "गोपनीयता के बारे में प्रश्न?")}
          </h3>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            {t(
              "If you have any questions or concerns about this Privacy Policy or how we handle your data, please contact us:",
              "यदि इस गोपनीयता नीति या हम आपके डेटा को कैसे संभालते हैं, के बारे में आपके कोई प्रश्न या चिंताएं हैं, तो कृपया हमसे संपर्क करें:"
            )}
          </p>
          <Button onClick={() => navigate("/contact-us")} className="bg-blue-600 hover:bg-blue-700 text-white">
            {t("Contact Us", "हमसे संपर्क करें")}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
