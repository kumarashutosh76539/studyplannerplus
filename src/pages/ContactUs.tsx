import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Mail, MessageSquare, Phone, MapPin, Send, CheckCircle2, Lightbulb, Bug, DollarSign, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import Seo from "@/components/Seo";
import { useToast } from "@/hooks/use-toast";

const ContactUs = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate form submission
    setTimeout(() => {
      toast({
        title: t("Message Sent!", "संदेश भेज दिया!"),
        description: t("We'll get back to you within 24 hours.", "हम 24 घंटे के भीतर आपसे संपर्क करेंगे।"),
      });
      setFormData({ name: "", email: "", subject: "", message: "" });
      setIsSubmitting(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-950">
      <Seo 
        title="Contact StudyPlanner+ | Support & Help" 
        description="Get in touch with StudyPlanner+ team for support, feedback, or partnership inquiries. We're here to help!" 
        path="/contact-us" 
      />
      
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">
              {t("Contact Us", "हमसे संपर्क करें")}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Introduction */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            {t("We'd Love to Hear From You!", "हम आपसे सुनना पसंद करेंगे!")}
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            {t(
              "Have questions, feedback, or need help? Our team is here to support your exam preparation journey.",
              "प्रश्न, फ़ीडबैक या सहायता चाहिए? हमारी टीम आपकी परीक्षा की तैयारी की यात्रा में सहायता के लिए यहाँ है।"
            )}
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card className="border-2 border-gray-200 dark:border-gray-800 shadow-xl">
              <CardContent className="p-8">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                  {t("Send us a message", "हमें संदेश भेजें")}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      {t("Your Name", "आपका नाम")}
                    </label>
                    <Input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder={t("Enter your full name", "अपना पूरा नाम दर्ज करें")}
                      required
                      className="h-12"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      {t("Email Address", "ईमेल पता")}
                    </label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder={t("your.email@example.com", "your.email@example.com")}
                      required
                      className="h-12"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      {t("Subject", "विषय")}
                    </label>
                    <Input
                      type="text"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder={t("What is this regarding?", "यह किस बारे में है?")}
                      required
                      className="h-12"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      {t("Message", "संदेश")}
                    </label>
                    <Textarea
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder={t("Tell us more about your question or feedback...", "अपने प्रश्न या फ़ीडबैक के बारे में और बताएं...")}
                      required
                      rows={6}
                      className="resize-none"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base"
                  >
                    {isSubmitting ? (
                      <>{t("Sending...", "भेज रहे हैं...")}</>
                    ) : (
                      <>
                        <Send className="h-5 w-5 mr-2" />
                        {t("Send Message", "संदेश भेजें")}
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Contact Info Sidebar */}
          <div className="space-y-6">
            {/* Direct Contact */}
            <Card className="border-2 border-gray-200 dark:border-gray-800 shadow-lg">
              <CardContent className="p-6">
                <h3 className="font-bold text-gray-900 dark:text-white mb-4">
                  {t("Direct Contact", "सीधे संपर्क")}
                </h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                      <Mail className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {t("Email", "ईमेल")}
                      </p>
                      <a href="mailto:support@studyplannerplus.com" className="text-sm text-blue-600 hover:underline">
                        support@studyplannerplus.com
                      </a>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {t("24-hour response time", "24 घंटे का जवाब समय")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
                      <Phone className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {t("Phone", "फ़ोन")}
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        +91 XXX-XXX-XXXX
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {t("Mon-Fri, 9 AM - 6 PM IST", "सोमवार-शुक्रवार, सुबह 9 - शाम 6 IST")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center flex-shrink-0">
                      <MapPin className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {t("Location", "स्थान")}
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {t("New Delhi, India", "नई दिल्ली, भारत")}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Help Topics */}
            <Card className="border-2 border-gray-200 dark:border-gray-800 shadow-lg">
              <CardContent className="p-6">
                <h3 className="font-bold text-gray-900 dark:text-white mb-4">
                  {t("Quick Help", "त्वरित सहायता")}
                </h3>
                <div className="space-y-3">
                  <button 
                    onClick={() => navigate("/faq")}
                    className="w-full flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left"
                  >
                    <MessageSquare className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {t("FAQs", "सामान्य प्रश्न")}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {t("Common questions", "सामान्य प्रश्न")}
                      </p>
                    </div>
                  </button>

                  <button 
                    onClick={() => navigate("/how-to-use")}
                    className="w-full flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left"
                  >
                    <Lightbulb className="h-5 w-5 text-yellow-600" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {t("User Guide", "उपयोगकर्ता गाइड")}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {t("Learn how to use", "उपयोग करना सीखें")}
                      </p>
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Response Time */}
            <Card className="border-2 border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-green-600 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white mb-1">
                      {t("Fast Response Guaranteed", "तेज़ प्रतिक्रिया की गारंटी")}
                    </p>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {t(
                        "We typically respond to all inquiries within 24 hours during business days.",
                        "हम आमतौर पर व्यावसायिक दिनों के दौरान 24 घंटे के भीतर सभी पूछताछ का जवाब देते हैं।"
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Help Categories */}
        <div className="mt-16">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-8">
            {t("What can we help you with?", "हम आपकी किस चीज़ में मदद कर सकते हैं?")}
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Bug,
                title: t("Report a Bug", "बग रिपोर्ट करें"),
                desc: t("Found an issue? Let us know", "कोई समस्या मिली? हमें बताएं"),
                color: "red"
              },
              {
                icon: Lightbulb,
                title: t("Feature Request", "फीचर अनुरोध"),
                desc: t("Suggest improvements", "सुधार सुझाएं"),
                color: "yellow"
              },
              {
                icon: DollarSign,
                title: t("Billing & Payments", "बिलिंग और भुगतान"),
                desc: t("Questions about pricing", "मूल्य निर्धारण के बारे में प्रश्न"),
                color: "green"
              },
              {
                icon: Users,
                title: t("Partnership", "भागीदारी"),
                desc: t("Collaborate with us", "हमारे साथ सहयोग करें"),
                color: "purple"
              }
            ].map((category, i) => (
              <Card key={i} className="border-2 border-gray-200 dark:border-gray-800 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-xl transition-all cursor-pointer">
                <CardContent className="p-6 text-center">
                  <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-${category.color}-100 dark:bg-${category.color}-900/30 flex items-center justify-center`}>
                    <category.icon className={`h-6 w-6 text-${category.color}-600`} />
                  </div>
                  <h4 className="font-bold text-gray-900 dark:text-white mb-2">
                    {category.title}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {category.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactUs;
