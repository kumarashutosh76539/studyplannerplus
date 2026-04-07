import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription, PLANS, PlanType } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Crown, Check, Clock, IndianRupee, Copy, Loader2, Star, Zap, Shield, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

const UPI_ID = "7897781415-3@ybl";
type PayablePlan = "monthly" | "quarterly" | "yearly";

interface PaymentHistory {
  id: string;
  plan: string;
  amount: number;
  utr_number: string | null;
  status: string;
  created_at: string;
}

const Premium = () => {
  const { user } = useAuth();
  const { subscription, isPremium, isTrialActive, trialDaysLeft, isExpired, hasPendingPayment, refetch } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<PayablePlan>("quarterly");
  const [utrNumber, setUtrNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [payments, setPayments] = useState<PaymentHistory[]>([]);

  useEffect(() => {
    if (user) {
      supabase
        .from("payment_requests")
        .select("id, plan, amount, utr_number, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10)
        .then(({ data }) => {
          if (data) setPayments(data as PaymentHistory[]);
        });
    }
  }, [user]);

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(UPI_ID);
    toast({ title: "UPI ID copied!", description: "Paste it in any UPI app to pay." });
  };

  const handleSubmitPayment = async () => {
    if (!utrNumber.trim()) {
      toast({ title: "Enter UTR/Transaction ID", variant: "destructive" });
      return;
    }
    if (!user) return;

    setSubmitting(true);
    try {
      const plan = PLANS[selectedPlan];
      
      const { error } = await supabase.from("payment_requests").insert({
        user_id: user.id,
        plan: selectedPlan,
        amount: plan.price,
        utr_number: utrNumber.trim(),
        status: "pending",
      });

      if (error) throw error;

      toast({ title: "Payment Submitted! ⏳", description: "Premium will be activated once verified by admin (usually within a few hours)." });
      setUtrNumber("");
      setShowPayment(false);
      
      // Refresh payments list
      const { data } = await supabase
        .from("payment_requests")
        .select("id, plan, amount, utr_number, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (data) setPayments(data as PaymentHistory[]);
      
      refetch();
    } catch (e) {
      console.error(e);
      toast({ title: "Error submitting payment", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const activeEndDate = subscription?.ends_at ? new Date(subscription.ends_at).toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric"
  }) : null;

  const statusBadge = (status: string) => {
    if (status === "approved") return <Badge className="bg-green-500/15 text-green-600 border-0 text-[10px]">✅ Approved</Badge>;
    if (status === "rejected") return <Badge variant="destructive" className="text-[10px]">❌ Rejected</Badge>;
    return <Badge variant="secondary" className="text-[10px]">⏳ Pending</Badge>;
  };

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
        ) : hasPendingPayment ? (
          <Card className="border-yellow-500/30 bg-gradient-to-r from-yellow-500/5 to-orange-500/5">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertCircle className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="font-bold text-foreground">Payment Under Review ⏳</p>
                <p className="text-sm text-muted-foreground">
                  Your payment is being verified by admin. Premium will be activated once approved.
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

          {!showPayment ? (
            <Button className="w-full h-12 text-base" onClick={() => setShowPayment(true)}>
              <Zap className="h-5 w-5 mr-2" />
              Pay ₹{PLANS[selectedPlan as keyof typeof PLANS].price} via UPI
            </Button>
          ) : (
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Pay via UPI</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                  <p className="text-sm text-muted-foreground">Step 1: Copy UPI ID & pay ₹{PLANS[selectedPlan as keyof typeof PLANS].price}</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-background px-3 py-2 rounded-lg text-sm font-mono border">
                      {UPI_ID}
                    </code>
                    <Button size="sm" variant="outline" onClick={handleCopyUPI}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Open any UPI app (GPay, PhonePe, Paytm) → Send money → Paste UPI ID → Pay ₹{PLANS[selectedPlan as keyof typeof PLANS].price}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Step 2: Enter UTR / Transaction ID</p>
                  <Input
                    placeholder="e.g. 412345678901 or UPI ref number"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Find UTR in your UPI app → Transaction history → Transaction details
                  </p>
                </div>

                <Button
                  className="w-full"
                  onClick={handleSubmitPayment}
                  disabled={submitting || !utrNumber.trim()}
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                  Submit for Verification
                </Button>

                <Button variant="ghost" className="w-full" onClick={() => setShowPayment(false)}>
                  Cancel
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Payment History */}
      {payments.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Payment History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between bg-muted/40 rounded-lg p-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold capitalize">{p.plan}</span>
                    <span className="text-sm font-bold flex items-center"><IndianRupee className="h-3 w-3" />{p.amount}</span>
                  </div>
                  {p.utr_number && <p className="text-[10px] font-mono text-muted-foreground">UTR: {p.utr_number}</p>}
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                {statusBadge(p.status)}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Premium;
