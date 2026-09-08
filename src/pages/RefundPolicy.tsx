import { ArrowLeft } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";
import { useLanguage } from "@/contexts/LanguageContext";

const RefundPolicy = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Refund Policy | StudyPlanner+ Premium"} description={"Refund eligibility, timelines and how to request a refund for StudyPlanner+ premium subscriptions."} path={"/refund-policy"} />
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-display font-bold">{t("Refund & Cancellation Policy", "रिफ़ंड और रद्दीकरण नीति")}</h1>
      </div>

      <div className="p-4 md:p-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert">
        <p className="text-muted-foreground text-xs">{t("Last updated: April 8, 2026", "अंतिम अद्यतन: 8 अप्रैल 2026")}</p>

        <h2 className="text-base font-bold mt-6">{t("1. Subscription Plans", "1. सदस्यता योजनाएँ")}</h2>
        <p>{t(
          "StudyPlanner+ offers premium subscription plans (Monthly, Quarterly, and Yearly). All payments are processed securely through the payment gateway.",
          "StudyPlanner+ प्रीमियम सदस्यता योजनाएँ (मासिक, त्रैमासिक और वार्षिक) प्रदान करता है। सभी भुगतान भुगतान गेटवे के माध्यम से सुरक्षित रूप से किए जाते हैं।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("2. Free Trial", "2. निःशुल्क ट्रायल")}</h2>
        <p>{t(
          "All new users receive a 3-day free trial of premium features. No payment is required during the trial period. If you do not subscribe after the trial, access to premium features will be restricted.",
          "सभी नए उपयोगकर्ताओं को प्रीमियम सुविधाओं का 3-दिन का निःशुल्क ट्रायल मिलता है। ट्रायल अवधि में कोई भुगतान आवश्यक नहीं है। ट्रायल के बाद सदस्यता न लेने पर प्रीमियम सुविधाएँ सीमित हो जाएँगी।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("3. Refund Policy", "3. रिफ़ंड नीति")}</h2>
        <ul className="space-y-1 text-sm">
          <li>{t("Refund requests must be made within 7 days of purchase", "रिफ़ंड का अनुरोध खरीद के 7 दिनों के भीतर करना होगा")}</li>
          <li>{t("Refunds are processed within 5-10 business days to the original payment method", "रिफ़ंड 5-10 कार्य दिवसों में मूल भुगतान माध्यम में भेजा जाता है")}</li>
          <li>{t("No refund will be issued after 7 days from the date of purchase", "खरीद की तारीख से 7 दिनों के बाद कोई रिफ़ंड नहीं दिया जाएगा")}</li>
          <li>{t("Partial refunds are not available for unused periods", "अप्रयुक्त अवधि के लिए आंशिक रिफ़ंड उपलब्ध नहीं है")}</li>
        </ul>

        <h2 className="text-base font-bold mt-6">{t("4. Cancellation", "4. रद्दीकरण")}</h2>
        <ul className="space-y-1 text-sm">
          <li>{t("You can cancel your subscription at any time from the Premium page", "आप प्रीमियम पेज से कभी भी अपनी सदस्यता रद्द कर सकते हैं")}</li>
          <li>{t("After cancellation, you will continue to have access until the end of your current billing period", "रद्द करने के बाद भी मौजूदा बिलिंग अवधि समाप्त होने तक पहुँच बनी रहेगी")}</li>
          <li>{t("No charges will be made after cancellation", "रद्दीकरण के बाद कोई शुल्क नहीं लिया जाएगा")}</li>
        </ul>

        <h2 className="text-base font-bold mt-6">{t("5. How to Request a Refund", "5. रिफ़ंड कैसे माँगें")}</h2>
        <p>{t(
          "To request a refund, contact us with your registered email address and payment details. Our team will review your request and respond within 48 hours.",
          "रिफ़ंड के लिए अपने पंजीकृत ईमेल पते और भुगतान विवरण के साथ हमसे संपर्क करें। हमारी टीम 48 घंटों के भीतर आपके अनुरोध की समीक्षा कर उत्तर देगी।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("6. Exceptions", "6. अपवाद")}</h2>
        <p>{t(
          "Refunds will not be provided in cases of violation of our Terms & Conditions or misuse of the platform.",
          "नियम और शर्तों के उल्लंघन या प्लेटफ़ॉर्म के दुरुपयोग की स्थिति में रिफ़ंड नहीं दिया जाएगा।"
        )}</p>

        <h2 className="text-base font-bold mt-6">{t("7. Contact Us", "7. संपर्क करें")}</h2>
        <p>
          {t("For any questions regarding refunds or cancellations, reach out through our ", "रिफ़ंड या रद्दीकरण से जुड़े किसी भी प्रश्न के लिए हमारे ")}
          <Link to="/contact" className="text-primary hover:underline">{t("Contact page", "संपर्क पेज")}</Link>
          {t(".", " के माध्यम से संपर्क करें।")}
        </p>
      </div>
    </div>
  );
};

export default RefundPolicy;
