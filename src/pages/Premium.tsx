import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription, PLANS } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Crown, Check, Clock, IndianRupee, Loader2, Star, Shield, ShieldCheck, LockKeyhole, Flame } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

type PayablePlan = "monthly" | "quarterly" | "yearly";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

const RZP_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector(`script[src="${RZP_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const s = document.createElement("script");
    s.src = RZP_SCRIPT_URL;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const Premium = () => {
  const { user } = useAuth();
  const { subscription, isTrialActive, trialDaysLeft, refetch } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<PayablePlan>("quarterly");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRazorpayScript();
  }, []);

  const handlePay = useCallback(async () => {
    if (!user) {
      toast({ title: "Please sign in", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) throw new Error("Could not load payment gateway. Check your internet.");

      const { data, error } = await supabase.functions.invoke("create-razorpay-order", {
        body: { plan: selectedPlan },
      });
      if (error) throw error;
      if (!data?.order_id) throw new Error(data?.error || "Could not create order");

      const planMeta = PLANS[selectedPlan];

      const rzp = new window.Razorpay({
        key: data.key_id,
        amount: data.amount,
        currency: data.currency,
        name: "StudyPlanner+",
        description: `${planMeta.label} Premium • ${planMeta.duration}`,
        order_id: data.order_id,
        prefill: {
          email: user.email || "",
          name: user.user_metadata?.full_name || "",
          contact: user.user_metadata?.phone_number || "",
        },
        notes: { plan: selectedPlan },
        theme: { color: "#4F46E5" },
        modal: {
          ondismiss: () => {
            setLoading(false);
            toast({ title: "Payment cancelled" });
          },
        },
        handler: async (resp: any) => {
          try {
            const { data: vData, error: vErr } = await supabase.functions.invoke(
              "verify-razorpay-payment",
              {
                body: {
                  razorpay_order_id: resp.razorpay_order_id,
                  razorpay_payment_id: resp.razorpay_payment_id,
                  razorpay_signature: resp.razorpay_signature,
                  plan: selectedPlan,
                },
              }
            );
            if (vErr) throw vErr;
            if (vData?.activated) {
              toast({
                title: "Payment Successful! 🎉",
                description: `${planMeta.label} Premium is now active.`,
              });
              await refetch();
            } else {
              throw new Error(vData?.error || "Verification failed");
            }
          } catch (e) {
            const msg = e instanceof Error ? e.message : "Verification failed";
            toast({ title: "Payment verification issue", description: msg, variant: "destructive" });
          } finally {
            setLoading(false);
          }
        },
      });

      rzp.on("payment.failed", (resp: any) => {
        setLoading(false);
        toast({
          title: "Payment failed",
          description: resp?.error?.description || "Please try again.",
          variant: "destructive",
        });
      });

      rzp.open();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      toast({ title: "Error", description: msg, variant: "destructive" });
      setLoading(false);
    }
  }, [user, selectedPlan, refetch]);

  const activeEndDate = subscription?.ends_at
    ? new Date(subscription.ends_at).toLocaleDateString("en-IN", {
        day: "numeric", month: "long", year: "numeric",
      })
    : null;

  const isActive = subscription?.status === "active";

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8 p-4">
      {/* Status banner */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        {isActive ? (
          <Card className="border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardContent className="p-4 flex items-center gap-3">
              <Crown className="h-8 w-8 text-primary" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground">Premium Active ✨</p>
                <p className="text-sm text-muted-foreground">
                  {subscription!.plan.charAt(0).toUpperCase() + subscription!.plan.slice(1)} plan • Valid till {activeEndDate}
                </p>
              </div>
              <Link to="/premium/history" className="text-xs text-primary font-medium hover:underline shrink-0">
                History
              </Link>
            </CardContent>
          </Card>
        ) : isTrialActive ? (
          <Card className="border-yellow-500/30 bg-gradient-to-r from-yellow-500/5 to-orange-500/5">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="font-bold text-foreground">7-Day Free Trial Active</p>
                <p className="text-sm text-muted-foreground">
                  {trialDaysLeft} day{trialDaysLeft !== 1 ? "s" : ""} remaining • Lock today’s price before your syllabus pauses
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

      {!isActive && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 grid gap-3 sm:grid-cols-3">
            {[
              { icon: LockKeyhole, title: "Incomplete syllabus", text: "Locked topics reopen only with Premium." },
              { icon: Flame, title: "Keep momentum", text: "Protect your streak, plan and daily flow." },
              { icon: ShieldCheck, title: "Lowest entry", text: "Resume instantly from ₹49." },
            ].map((item) => (
              <div key={item.title} className="flex gap-2 sm:flex-col">
                <item.icon className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <p className="text-sm font-bold">{item.title}</p>
                  <p className="text-xs text-muted-foreground leading-snug">{item.text}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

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

      {!isActive && (
        <>
          {/* Plan selection */}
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
                      <p className="font-bold text-lg flex items-center justify-end">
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

          {/* Pay button */}
          <Button
            className="w-full h-12 text-base font-semibold"
            onClick={handlePay}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : (
              <ShieldCheck className="h-5 w-5 mr-2" />
            )}
            Unlock Full Syllabus — Pay ₹{PLANS[selectedPlan].price}
          </Button>

          <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>UPI • Cards • Net Banking • Wallets — Powered by Razorpay</span>
          </div>

          <p className="text-[10px] text-center text-muted-foreground">
            By subscribing, you agree to our{" "}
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
