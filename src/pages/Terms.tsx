import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Terms & Conditions | StudyPlanner+"} description={"The terms governing your use of StudyPlanner+, including accounts, acceptable use, exam limits and liability."} path={"/terms"} />
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-display font-bold">Terms & Conditions</h1>
      </div>

      <div className="p-4 md:p-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert">
        <p className="text-muted-foreground text-xs">Last updated: March 8, 2026</p>

        <h2 className="text-base font-bold mt-6">1. Acceptance of Terms</h2>
        <p>By accessing and using StudyPlanner+, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the application.</p>

        <h2 className="text-base font-bold mt-6">2. User Accounts</h2>
        <p>You are responsible for maintaining the confidentiality of your account credentials. You must provide accurate information during registration and keep your profile up to date.</p>

        <h2 className="text-base font-bold mt-6">3. Acceptable Use</h2>
        <ul className="space-y-1 text-sm">
          <li>Use the app only for personal study and exam preparation</li>
          <li>Do not attempt to reverse-engineer or misuse the app features</li>
          <li>Do not share your account with others</li>
          <li>Do not upload harmful or inappropriate content</li>
        </ul>

        <h2 className="text-base font-bold mt-6">4. Generated Content</h2>
        <p>StudyPlanner+ generates syllabi, study plans, and quizzes. While we strive for accuracy, generated content may contain errors. Always verify important information with official sources.</p>

        <h2 className="text-base font-bold mt-6">5. Exam Limit</h2>
        <p>Each user account is limited to a maximum of 3 active exams at any time. You can delete an existing exam to add a new one.</p>

        <h2 className="text-base font-bold mt-6">6. Service Availability</h2>
        <p>We aim to provide uninterrupted service but do not guarantee 100% uptime. We may perform maintenance or updates that temporarily affect availability.</p>

        <h2 className="text-base font-bold mt-6">7. Limitation of Liability</h2>
        <p>StudyPlanner+ is a study aid tool. We are not responsible for exam outcomes. Success depends on your dedication and effort in following the study plan.</p>

        <h2 className="text-base font-bold mt-6">8. Changes to Terms</h2>
        <p>We reserve the right to update these terms at any time. Continued use of the app after changes constitutes acceptance of the new terms.</p>
      </div>
    </div>
  );
};

export default Terms;
