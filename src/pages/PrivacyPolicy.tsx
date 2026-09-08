import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";
import { useLanguage } from "@/contexts/LanguageContext";

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Privacy Policy | StudyPlanner+"} description={"How StudyPlanner+ collects, uses and protects your personal data, study progress and payment information."} path={"/privacy-policy"} />
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-display font-bold">{t("Privacy Policy", "गोपनीयता नीति")}</h1>
      </div>

      <div className="p-4 md:p-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert">
        <p className="text-muted-foreground text-xs">{t("Last updated: March 8, 2026", "अंतिम अद्यतन: 8 मार्च 2026")}</p>

        <h2 className="text-base font-bold mt-6">{t("1. Information We Collect", "1. हम कौन-सी जानकारी लेते हैं")}</h2>
        <p>{t(
          "We collect information you provide directly, including your name, email address, phone number, and exam preferences. We also collect usage data such as study progress and quiz scores to personalize your experience.",
          "हम वह जानकारी एकत्र करते हैं जो आप स्वयं देते हैं, जैसे आपका नाम, ईमेल पता, फ़ोन नंबर और परीक्षा से जुड़ी पसंद। आपके अनुभव को व्यक्तिगत बनाने के लिए हम पढ़ाई की प्रगति और क्विज़ स्कोर जैसी उपयोग संबंधी जानकारी भी लेते हैं।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("2. How We Use Your Information", "2. हम आपकी जानकारी का उपयोग कैसे करते हैं")}</h2>
        <ul className="space-y-1 text-sm">
          <li>{t("To create and manage your account", "आपका खाता बनाने और उसका प्रबंधन करने के लिए")}</li>
          <li>{t("To generate personalized study plans", "व्यक्तिगत अध्ययन योजना तैयार करने के लिए")}</li>
          <li>{t("To track your progress and provide insights", "आपकी प्रगति ट्रैक करने और जानकारी देने के लिए")}</li>
          <li>{t("To send important notifications about your study schedule", "आपकी पढ़ाई की समय-सारिणी से जुड़ी ज़रूरी सूचनाएँ भेजने के लिए")}</li>
          <li>{t("To improve our services and user experience", "हमारी सेवाओं और उपयोगकर्ता अनुभव को बेहतर बनाने के लिए")}</li>
        </ul>

        <h2 className="text-base font-bold mt-6">{t("3. Data Storage & Security", "3. डेटा भंडारण और सुरक्षा")}</h2>
        <p>{t(
          "Your data is stored securely using industry-standard encryption. We use secure cloud infrastructure to protect your personal information and study data.",
          "आपका डेटा उद्योग-मानक एन्क्रिप्शन के साथ सुरक्षित रूप से संग्रहीत किया जाता है। आपकी व्यक्तिगत जानकारी और अध्ययन डेटा की सुरक्षा के लिए हम सुरक्षित क्लाउड अवसंरचना का उपयोग करते हैं।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("4. Data Sharing", "4. डेटा साझा करना")}</h2>
        <p>{t(
          "We do not sell, trade, or share your personal information with third parties except as necessary to provide our services.",
          "हम आपकी व्यक्तिगत जानकारी न बेचते हैं, न उसका व्यापार करते हैं और न ही किसी तीसरे पक्ष के साथ साझा करते हैं, सिवाय उतना जितना सेवाएँ देने के लिए आवश्यक हो।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("5. Your Rights", "5. आपके अधिकार")}</h2>
        <ul className="space-y-1 text-sm">
          <li>{t("Access your personal data", "अपने व्यक्तिगत डेटा तक पहुँच")}</li>
          <li>{t("Request correction of inaccurate data", "गलत डेटा में सुधार का अनुरोध")}</li>
          <li>{t("Request deletion of your account and data", "अपने खाते और डेटा को हटाने का अनुरोध")}</li>
          <li>{t("Export your study data", "अपना अध्ययन डेटा निर्यात करना")}</li>
        </ul>

        <h2 className="text-base font-bold mt-6">{t("6. Contact Us", "6. संपर्क करें")}</h2>
        <p>{t(
          "If you have questions about this privacy policy, please contact us through the app's support channel.",
          "यदि इस गोपनीयता नीति के बारे में आपके कोई प्रश्न हैं, तो कृपया ऐप के सहायता चैनल के माध्यम से हमसे संपर्क करें।"
        )}</p>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
