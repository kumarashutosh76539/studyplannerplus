import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription, PLANS, PlanType } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Crown, Check, Clock, IndianRupee, Loader2, Star, Zap, Shield, AlertCircle, CreditCard, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { useSearchParams, Link } from "react-router-dom";

type PayablePlan = "monthly" | "quarterly" | "yearly";

const Premium = () => {
  const { user } = useAuth();
  const { subscription, isPremium, isTrialActive, trialDaysLeft, isExpired, hasPendingPayment, refetch } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<PayablePlan>("quarterly");
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();

  // Handle payment success redirect
  useEffect(() => {
    const paymentStatus = searchParams.get("payment");
    if (paymentStatus === "success") {
      // Verify payment and activate subscription
      const verifyPayment = async () => {
        setLoading(true);
        try {
          const { data, error } = await supabase.functions.invoke("verify-payment");
          if (error) throw error;
          if (data?.activated) {
            toast({ title: "Payment Successful! 🎉", description: "Your premium subscription is now active." });
            refetch();
          } else {
            toast({ title: "Payment verification pending", description: "Please wait a moment and refresh." });
          }
        } catch (e) {
          console.error(e);
          toast({ title: "Verification issue", description: "Please contact support if premium is not activated.", variant: "destructive" });
        } finally {
          setLoading(false);
        }
      };
      verifyPayment();
    } else if (paymentStatus === "cancelled") {
      toast({ title: "Payment cancelled", description: "You can try again anytime." });
    }
  }, [searchParams]);

  const handleStripeCheckout = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { plan: selectedPlan },
      });
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (e) {
      console.error(e);
      toast({ title: "Error starting payment", description: "Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const activeEndDate = subscription?.ends_at ? new Date(subscription.ends_at).toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric"
  }) : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8 p-4">
      {/* Status Banner */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        {subscription?.status === "active" ? (
          <Card className="border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardContent className="p-4 flex items-center gap-3">
              <Crown className="h-8 w-8 text-primary" />
              <div>
                <p className="font-bold text-foreground">Premium Active ✨</p>
                <p className="text-sm text-muted-foreground">
                  {subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1)} plan • Valid till {activeEndDate}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : isTrialActive ? (
          <Card className="border-yellow-500/30 bg-gradient-to-r from-yellow-500/5 to-orange-500/5">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="font-bold text-foreground">Free Trial Active</p>
                <p className="text-sm text-muted-foreground">
                  {trialDaysLeft} day{trialDaysLeft !== 1 ? "s" : ""} remaining • Upgrade now to continue
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-destructive/30 bg-gradient-to-r from-destructive/5 to-destructive/10">
            <CardContent className="p-4 flex items-center gap-3">
              <Shield className="h-8 w-8 text-destructive" />
              <div>
                <p className="font-bold text-foreground">Trial Expired</p>
                <p className="text-sm text-muted-foreground">
                  Upgrade to Premium to continue using all features
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Features */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Star className="h-5 w-5 text-primary" /> Premium Features
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {[
            "AI-Powered Study Plans & Syllabus",
            "Unlimited Doubt Solver (AI Chat)",
            "Smart Flashcards & Mock Tests",
            "Detailed Study Materials",
            "Performance Analytics & Stats",
            "Daily Quizzes & Progress Tracking",
            "Priority Support",
          ].map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm">
              <Check className="h-4 w-4 text-primary flex-shrink-0" />
              <span>{f}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Plans - show if not active */}
      {subscription?.status !== "active" && (
        <>
          <div className="grid gap-3">
            {(Object.entries(PLANS) as [PayablePlan, typeof PLANS[PayablePlan]][]).map(([key, plan]) => (
              <motion.div key={key} whileTap={{ scale: 0.98 }}>
                <Card
                  className={`cursor-pointer transition-all ${
                    selectedPlan === key
                      ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                      : "hover:border-primary/30"
                  }`}
                  onClick={() => setSelectedPlan(key)}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${
                        selectedPlan === key ? "border-primary" : "border-muted-foreground/30"
                      }`}>
                        {selectedPlan === key && <div className="h-2.5 w-2.5 rounded-full bg-primary" />}
                      </div>
                      <div>
                        <p className="font-semibold">{plan.label}</p>
                        <p className="text-xs text-muted-foreground">{plan.duration}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg flex items-center">
                        <IndianRupee className="h-4 w-4" />{plan.price}
                      </p>
                      {"save" in plan && (
                        <Badge variant="secondary" className="text-[10px]">{plan.save}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <Button
            className="w-full h-12 text-base"
            onClick={handleStripeCheckout}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : (
              <CreditCard className="h-5 w-5 mr-2" />
            )}
            Pay ₹{PLANS[selectedPlan].price} securely with Stripe
          </Button>

          <p className="text-[10px] text-center text-muted-foreground">
            Secure payment powered by Stripe. By subscribing, you agree to our{" "}
            <Link to="/terms" className="text-primary hover:underline">Terms</Link>,{" "}
            <Link to="/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link> &{" "}
            <Link to="/refund-policy" className="text-primary hover:underline">Refund Policy</Link>.
          </p>
        </>
      )}
    </div>
  );
};

export default Premium;
