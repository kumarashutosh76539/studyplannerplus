import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, MessageSquare, Phone, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import Seo from "@/components/Seo";

const ContactUs = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      <Seo title={"Contact StudyPlanner+ | Support for Exam Aspirants"} description={"Get in touch with the StudyPlanner+ team for support, feedback, billing help or partnership queries."} path={"/contact"} />
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> {t("Back", "वापस")}
        </Button>
      </div>

      <h1 className="text-2xl font-display font-black gradient-text">{t("Contact Us", "संपर्क करें")}</h1>
      <p className="text-sm text-muted-foreground">{t("We'd love to hear from you! Reach out with any questions, feedback, or suggestions.", "हम आपसे सुनना चाहेंगे! किसी भी सवाल, फीडबैक या सुझाव के लिए हमसे संपर्क करें।")}</p>

      <div className="grid gap-3">
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">{t("Email", "ईमेल")}</p>
              <a href="mailto:support@studyplannerplus.com" className="text-xs text-primary hover:underline">
                support@studyplannerplus.com
              </a>
              <p className="text-[10px] text-muted-foreground mt-0.5">{t("We typically reply within 24 hours", "हम आमतौर पर 24 घंटे में जवाब देते हैं")}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <MessageSquare className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">{t("Feedback & Suggestions", "फीडबैक और सुझाव")}</p>
              <p className="text-xs text-muted-foreground">{t("Have an idea to improve StudyPlanner+? We're always looking for ways to make your study experience better.", "StudyPlanner+ को बेहतर बनाने का कोई आइडिया है? हम आपकी पढ़ाई का अनुभव बेहतर बनाने के तरीके खोजते रहते हैं।")}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Phone className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">{t("Support Hours", "सहायता समय")}</p>
              <p className="text-xs text-muted-foreground">{t("Monday - Saturday: 9:00 AM - 6:00 PM IST", "सोमवार - शनिवार: सुबह 9:00 - शाम 6:00 IST")}</p>
              <p className="text-xs text-muted-foreground">{t("Sunday: Closed", "रविवार: बंद")}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">{t("Location", "स्थान")}</p>
              <p className="text-xs text-muted-foreground">{t("India", "भारत")}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContactUs;
