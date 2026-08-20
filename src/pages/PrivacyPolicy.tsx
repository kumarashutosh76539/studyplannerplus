import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Privacy Policy | StudyPlanner+"} description={"How StudyPlanner+ collects, uses and protects your personal data, study progress and payment information."} path={"/privacy-policy"} />
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-display font-bold">Privacy Policy</h1>
      </div>

      <div className="p-4 md:p-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert">
        <p className="text-muted-foreground text-xs">Last updated: March 8, 2026</p>

        <h2 className="text-base font-bold mt-6">1. Information We Collect</h2>
        <p>We collect information you provide directly, including your name, email address, phone number, and exam preferences. We also collect usage data such as study progress and quiz scores to personalize your experience.</p>

        <h2 className="text-base font-bold mt-6">2. How We Use Your Information</h2>
        <ul className="space-y-1 text-sm">
          <li>To create and manage your account</li>
          <li>To generate personalized study plans using AI</li>
          <li>To track your progress and provide insights</li>
          <li>To send important notifications about your study schedule</li>
          <li>To improve our services and user experience</li>
        </ul>

        <h2 className="text-base font-bold mt-6">3. Data Storage & Security</h2>
        <p>Your data is stored securely using industry-standard encryption. We use secure cloud infrastructure to protect your personal information and study data.</p>

        <h2 className="text-base font-bold mt-6">4. Data Sharing</h2>
        <p>We do not sell, trade, or share your personal information with third parties except as necessary to provide our services (e.g., AI model providers for generating study plans).</p>

        <h2 className="text-base font-bold mt-6">5. Your Rights</h2>
        <ul className="space-y-1 text-sm">
          <li>Access your personal data</li>
          <li>Request correction of inaccurate data</li>
          <li>Request deletion of your account and data</li>
          <li>Export your study data</li>
        </ul>

        <h2 className="text-base font-bold mt-6">6. Contact Us</h2>
        <p>If you have questions about this privacy policy, please contact us through the app's support channel.</p>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
