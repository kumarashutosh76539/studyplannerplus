import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";
import { useLanguage } from "@/contexts/LanguageContext";

const Terms = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Terms & Conditions | StudyPlanner+"} description={"The terms governing your use of StudyPlanner+, including accounts, acceptable use, exam limits and liability."} path={"/terms"} />
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-display font-bold">{t("Terms & Conditions", "नियम और शर्तें")}</h1>
      </div>

      <div className="p-4 md:p-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert">
        <p className="text-muted-foreground text-xs">{t("Last updated: March 8, 2026", "अंतिम अद्यतन: 8 मार्च 2026")}</p>

        <h2 className="text-base font-bold mt-6">{t("1. Acceptance of Terms", "1. शर्तों की स्वीकृति")}</h2>
        <p>{t(
          "By accessing and using StudyPlanner+, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the application.",
          "StudyPlanner+ का उपयोग करने पर आप इन नियमों और शर्तों से बंधे होने के लिए सहमत होते हैं। यदि आप सहमत नहीं हैं, तो कृपया इस ऐप का उपयोग न करें।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("2. User Accounts", "2. उपयोगकर्ता खाते")}</h2>
        <p>{t(
          "You are responsible for maintaining the confidentiality of your account credentials. You must provide accurate information during registration and keep your profile up to date.",
          "अपने खाते की जानकारी गोपनीय रखने की ज़िम्मेदारी आपकी है। पंजीकरण के समय सही जानकारी दें और अपनी प्रोफ़ाइल अद्यतन रखें।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("3. Acceptable Use", "3. उचित उपयोग")}</h2>
        <ul className="space-y-1 text-sm">
          <li>{t("Use the app only for personal study and exam preparation", "ऐप का उपयोग केवल अपनी पढ़ाई और परीक्षा तैयारी के लिए करें")}</li>
          <li>{t("Do not attempt to reverse-engineer or misuse the app features", "ऐप की सुविधाओं का दुरुपयोग या रिवर्स-इंजीनियरिंग न करें")}</li>
          <li>{t("Do not share your account with others", "अपना खाता दूसरों के साथ साझा न करें")}</li>
          <li>{t("Do not upload harmful or inappropriate content", "हानिकारक या अनुचित सामग्री अपलोड न करें")}</li>
        </ul>

        <h2 className="text-base font-bold mt-6">{t("4. Generated Content", "4. तैयार की गई सामग्री")}</h2>
        <p>{t(
          "StudyPlanner+ generates syllabi, study plans, and quizzes. While we strive for accuracy, generated content may contain errors. Always verify important information with official sources.",
          "StudyPlanner+ पाठ्यक्रम, अध्ययन योजनाएँ और क्विज़ तैयार करता है। हम सटीकता का पूरा प्रयास करते हैं, फिर भी सामग्री में त्रुटि हो सकती है। महत्वपूर्ण जानकारी हमेशा आधिकारिक स्रोतों से जाँचें।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("5. Exam Limit", "5. परीक्षा सीमा")}</h2>
        <p>{t(
          "Each user account is limited to a maximum of 3 active exams at any time. You can delete an existing exam to add a new one.",
          "प्रत्येक खाते में एक समय पर अधिकतम 3 सक्रिय परीक्षाएँ रखी जा सकती हैं। नई परीक्षा जोड़ने के लिए किसी पुरानी परीक्षा को हटाएँ।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("6. Service Availability", "6. सेवा उपलब्धता")}</h2>
        <p>{t(
          "We aim to provide uninterrupted service but do not guarantee 100% uptime. We may perform maintenance or updates that temporarily affect availability.",
          "हम निर्बाध सेवा देने का प्रयास करते हैं, परंतु 100% उपलब्धता की गारंटी नहीं देते। रखरखाव या अद्यतन के कारण सेवा अस्थायी रूप से प्रभावित हो सकती है।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("7. Limitation of Liability", "7. दायित्व की सीमा")}</h2>
        <p>{t(
          "StudyPlanner+ is a study aid tool. We are not responsible for exam outcomes. Success depends on your dedication and effort in following the study plan.",
          "StudyPlanner+ एक अध्ययन सहायक उपकरण है। परीक्षा के परिणाम के लिए हम ज़िम्मेदार नहीं हैं। सफलता आपकी मेहनत और योजना के पालन पर निर्भर करती है।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("8. Changes to Terms", "8. शर्तों में बदलाव")}</h2>
        <p>{t(
          "We reserve the right to update these terms at any time. Continued use of the app after changes constitutes acceptance of the new terms.",
          "हम किसी भी समय इन शर्तों को अद्यतन करने का अधिकार रखते हैं। बदलाव के बाद ऐप का उपयोग जारी रखना नई शर्तों की स्वीकृति माना जाएगा।"
        )}</p>
      </div>
    </div>
  );
};

export default Terms;
