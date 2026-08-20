import { ArrowLeft } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";

const RefundPolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Refund Policy | StudyPlanner+ Premium"} description={"Refund eligibility, timelines and how to request a refund for StudyPlanner+ premium subscriptions."} path={"/refund-policy"} />
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-display font-bold">Refund & Cancellation Policy</h1>
      </div>

      <div className="p-4 md:p-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert">
        <p className="text-muted-foreground text-xs">Last updated: April 8, 2026</p>

        <h2 className="text-base font-bold mt-6">1. Subscription Plans</h2>
        <p>StudyPlanner+ offers premium subscription plans (Monthly, Quarterly, and Yearly). All payments are processed securely through Stripe payment gateway.</p>

        <h2 className="text-base font-bold mt-6">2. Free Trial</h2>
        <p>All new users receive a 3-day free trial of premium features. No payment is required during the trial period. If you do not subscribe after the trial, access to premium features will be restricted.</p>

        <h2 className="text-base font-bold mt-6">3. Refund Policy</h2>
        <ul className="space-y-1 text-sm">
          <li>Refund requests must be made within 7 days of purchase</li>
          <li>Refunds are processed within 5-10 business days to the original payment method</li>
          <li>No refund will be issued after 7 days from the date of purchase</li>
          <li>Partial refunds are not available for unused periods</li>
        </ul>

        <h2 className="text-base font-bold mt-6">4. Cancellation</h2>
        <ul className="space-y-1 text-sm">
          <li>You can cancel your subscription at any time from the Premium page</li>
          <li>After cancellation, you will continue to have access until the end of your current billing period</li>
          <li>No charges will be made after cancellation</li>
        </ul>

        <h2 className="text-base font-bold mt-6">5. How to Request a Refund</h2>
        <p>To request a refund, please contact us at <a href="mailto:support@studyplannerplus.com" className="text-primary hover:underline">support@studyplannerplus.com</a> with your registered email address and payment details. Our team will review your request and respond within 48 hours.</p>

        <h2 className="text-base font-bold mt-6">6. Exceptions</h2>
        <p>Refunds will not be provided in cases of violation of our Terms & Conditions or misuse of the platform.</p>

        <h2 className="text-base font-bold mt-6">7. Contact Us</h2>
        <p>For any questions regarding refunds or cancellations, reach out to us through our <Link to="/contact" className="text-primary hover:underline">Contact page</Link> or email us at support@studyplannerplus.com.</p>
      </div>
    </div>
  );
};

export default RefundPolicy;
