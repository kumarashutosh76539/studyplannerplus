import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Crown, Check, Clock, IndianRupee, Loader2, Star, Shield, ShieldCheck, LockKeyhole, Flame, Sparkles, TrendingUp, Zap, Trophy, Users } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FOUNDING_MEMBER_CONFIG, isFoundingOfferAvailable, getRemainingSlots } from "@/config/foundingMember";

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

// Dynamic plan prices based on founding member offer
const PLANS_BASE = {
  monthly: { duration: "30 days", label: "Monthly" },
  quarterly: { duration: "90 days", label: "Quarterly", save: "Save 27%" },
  yearly: { duration: "365 days", label: "Yearly", save: "Save 29%" },
};

const Premium = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { subscription, isTrialActive, trialDaysLeft, refetch } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<PayablePlan>("quarterly");
  const [loading, setLoading] = useState(false);
  const [foundingProgress, setFoundingProgress] = useState<any>(null);

  useEffect(() => {
    loadRazorpayScript();
    
    // Fetch founding member progress
    supabase.rpc('get_founding_member_progress').then(({ data }) => {
      if (data) setFoundingProgress(data);
    });
  }, []);

  const isFoundingAvailable = foundingProgress ? foundingProgress.is_available : true;
  const remainingSlots = foundingProgress ? foundingProgress.remaining_slots : 500;

  // Get prices based on founding offer availability
  const getPrice = (plan: PayablePlan) => {
    if (isFoundingAvailable && FOUNDING_MEMBER_CONFIG.isActive) {
      return FOUNDING_MEMBER_CONFIG.foundingPrice[plan];
    }
    return FOUNDING_MEMBER_CONFIG.regularPrice[plan];
  };

  const getRegularPrice = (plan: PayablePlan) => {
    return FOUNDING_MEMBER_CONFIG.regularPrice[plan];
  };

  const handlePay = useCallback(async () => {
    if (!user) {
      toast({ title: t("Please sign in", "कृपया साइन इन करें"), variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) throw new Error(t("Could not load payment gateway. Check your internet.", "पेमेंट गेटवे लोड नहीं हो सका। इंटरनेट जांचें।"));

      const { data, error } = await supabase.functions.invoke("create-razorpay-order", {
        body: { 
          plan: selectedPlan,
          is_founding_member: isFoundingAvailable 
        },
      });
      if (error) throw error;
      if (!data?.order_id) throw new Error(data?.error || t("Could not create order", "ऑर्डर नहीं बन सका"));

      const planMeta = PLANS_BASE[selectedPlan];
      const price = getPrice(selectedPlan);

      const rzp = new window.Razorpay({
        key: data.key_id,
        amount: data.amount,
        currency: data.currency,
        name: "StudyPlanner+",
        description: `${planMeta.label} ${isFoundingAvailable ? '(Founding Member)' : 'Premium'} • ${planMeta.duration}`,
        order_id: data.order_id,
        prefill: {
          email: user.email || "",
          name: user.user_metadata?.full_name || "",
          contact: user.user_metadata?.phone_number || "",
        },
        notes: { 
          plan: selectedPlan,
          is_founding_member: isFoundingAvailable 
        },
        theme: { color: "#4F46E5" },
        modal: {
          ondismiss: () => {
            setLoading(false);
            toast({ title: t("Payment cancelled", "भुगतान रद्द") });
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
                  is_founding_member: isFoundingAvailable
                },
              }
            );
            if (vErr) throw vErr;
            if (vData?.activated) {
              const welcomeMsg = isFoundingAvailable 
                ? t("Welcome, Founding Member! 🎉", "स्वागत है, फाउंडिंग मेंबर! 🎉")
                : t("Payment Successful! 🎉", "भुगतान सफल! 🎉");
              
              toast({
                title: welcomeMsg,
                description: `${planMeta.label} Premium ${t("is now active.", "अब सक्रिय है।")}`,
              });
              await refetch();
            } else {
              throw new Error(vData?.error || t("Verification failed", "सत्यापन विफल"));
            }
          } catch (e) {
            const msg = e instanceof Error ? e.message : t("Verification failed", "सत्यापन विफल");
            toast({ title: t("Payment verification issue", "भुगतान सत्यापन समस्या"), description: msg, variant: "destructive" });
          } finally {
            setLoading(false);
          }
        },
      });

      rzp.on("payment.failed", (resp: any) => {
        setLoading(false);
        toast({
          title: t("Payment failed", "भुगतान विफल"),
          description: resp?.error?.description || t("Please try again.", "कृपया पुनः प्रयास करें।"),
          variant: "destructive",
        });
      });

      rzp.open();
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("Something went wrong", "कुछ गलत हो गया");
      toast({ title: t("Error", "त्रुटि"), description: msg, variant: "destructive" });
      setLoading(false);
    }
  }, [user, selectedPlan, refetch, t, isFoundingAvailable]);

  const activeEndDate = subscription?.ends_at
    ? new Date(subscription.ends_at).toLocaleDateString("en-IN", {
        day: "numeric", month: "long", year: "numeric",
      })
    : null;

  const isActive = subscription?.status === "active";

  const planLabels: Record<PayablePlan, { label: string; duration: string }> = {
    monthly: { label: t("Monthly", "मासिक"), duration: t("30 days", "30 दिन") },
    quarterly: { label: t("Quarterly", "त्रैमासिक"), duration: t("90 days", "90 दिन") },
    yearly: { label: t("Yearly", "वार्षिक"), duration: t("365 days", "365 दिन") },
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8 p-4">
      {/* Founding Member Banner */}
      {!isActive && isFoundingAvailable && FOUNDING_MEMBER_CONFIG.isActive && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 via-orange-500 to-pink-500 opacity-10"></div>
          <Card className="border-2 border-yellow-500/50 bg-gradient-to-br from-yellow-50 via-orange-50 to-pink-50 dark:from-yellow-950/20 dark:via-orange-950/20 dark:to-pink-950/20">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="h-16 w-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg">
                    <Trophy className="h-8 w-8 text-white" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-xl font-black text-gray-900 dark:text-white">
                      {FOUNDING_MEMBER_CONFIG.bannerText[language === 'hindi' ? 'hi' : 'en']}
                    </h3>
                    <Badge className="bg-red-500 text-white animate-pulse">
                      {FOUNDING_MEMBER_CONFIG.badgeText[language === 'hindi' ? 'hi' : 'en']}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                    {t(
                      "Lock the lowest price forever! First 500 students get lifetime founding member benefits at ₹49-₹499.",
                      "हमेशा के लिए सबसे कम कीमत लॉक करें! पहले 500 छात्रों को ₹49-₹499 में आजीवन फाउंडिंग मेंबर लाभ मिलेगा।"
                    )}
                  </p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span>{foundingProgress?.founding_members || 0}/500</span>
                        <span className="text-red-600">{remainingSlots} {t("slots left", "स्लॉट बचे")}</span>
                      </div>
                      <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-green-500 to-yellow-500 transition-all duration-500"
                          style={{ width: `${foundingProgress?.progress_percent || 0}%` }}
                        ></div>
                      </div>
                    </div>
                    <Users className="h-5 w-5 text-orange-600" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Status banner */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        {isActive ? (
          <Card className="border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardContent className="p-4 flex items-center gap-3">
              <Crown className="h-8 w-8 text-primary" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground">{t("Premium Active ✨", "प्रीमियम सक्रिय ✨")}</p>
                <p className="text-sm text-muted-foreground">
                  {planLabels[subscription!.plan as PayablePlan]?.label || subscription!.plan} {t("plan • Valid till", "प्लान • मान्य तक")} {activeEndDate}
                </p>
              </div>
              <Link to="/premium/history" className="text-xs text-primary font-medium hover:underline shrink-0">
                {t("History", "इतिहास")}
              </Link>
            </CardContent>
          </Card>
        ) : isTrialActive ? (
          <Card className="border-yellow-500/30 bg-gradient-to-r from-yellow-500/5 to-orange-500/5">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="font-bold text-foreground">{t("5-Day Free Trial Active", "5-दिवसीय निःशुल्क ट्रायल सक्रिय")}</p>
                <p className="text-sm text-muted-foreground">
                  {trialDaysLeft} {t(`day${trialDaysLeft !== 1 ? "s" : ""} remaining • Lock founding price now!`, `दिन बचे • अभी फाउंडिंग प्राइस लॉक करें!`)}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-destructive/30 bg-gradient-to-r from-destructive/5 to-destructive/10">
            <CardContent className="p-4 flex items-center gap-3">
              <Shield className="h-8 w-8 text-destructive" />
              <div>
                <p className="font-bold text-foreground">{t("Trial Expired", "ट्रायल समाप्त")}</p>
                <p className="text-sm text-muted-foreground">
                  {t("Upgrade to Premium to continue", "जारी रखने के लिए प्रीमियम में अपग्रेड करें")}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Value Props */}
      {!isActive && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Zap, title: t("AI Study Plans", "AI स्टडी प्लान"), text: t("Personalized day-wise schedule", "व्यक्तिगत दिन-वार शेड्यूल") },
              { icon: TrendingUp, title: t("Adaptive Quizzes", "एडेप्टिव क्विज़"), text: t("5 easy + 3 medium + 2 hard", "5 आसान + 3 मध्यम + 2 कठिन") },
              { icon: Star, title: t("Weak Topic Analysis", "कमजोर विषय विश्लेषण"), text: t("Track performance & improve", "प्रदर्शन ट्रैक करें और सुधारें") },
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
            <Star className="h-5 w-5 text-primary" /> {t("Premium Features", "प्रीमियम सुविधाएँ")}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {[
            t("🤖 AI Study Plans & Streaming Notes", "🤖 AI स्टडी प्लान और स्ट्रीमिंग नोट्स"),
            t("⚡ 10-Question Adaptive Quiz (5+3+2)", "⚡ 10-प्रश्न एडेप्टिव क्विज़ (5+3+2)"),
            t("📝 30-Question Full Mock Tests", "📝 30-प्रश्न पूर्ण मॉक टेस्ट"),
            t("💬 Unlimited Doubt Solver (24/7)", "💬 असीमित डाउट सॉल्वर (24/7)"),
            t("📊 Weak Topic Analysis & Stats", "📊 कमजोर विषय विश्लेषण और आँकड़े"),
            t("🎯 Daily Task Tracking & Progress", "🎯 दैनिक कार्य ट्रैकिंग और प्रगति"),
            t("🏆 Priority Support", "🏆 प्राथमिकता समर्थन"),
          ].map((f) => (
            <div key={f} className="flex items-start gap-2 text-sm">
              <Check className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
              <span>{f}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {!isActive && (
        <>
          {/* Plan selection */}
          <div className="grid gap-3">
            {(Object.keys(PLANS_BASE) as PayablePlan[]).map((key) => {
              const plan = PLANS_BASE[key];
              const price = getPrice(key);
              const regularPrice = getRegularPrice(key);
              const hasDiscount = isFoundingAvailable && price < regularPrice;

              return (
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
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{planLabels[key].label}</p>
                            {hasDiscount && (
                              <Badge variant="destructive" className="text-[10px]">
                                {FOUNDING_MEMBER_CONFIG.discountPercent[key]}% OFF
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{planLabels[key].duration}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {hasDiscount && (
                            <span className="text-sm text-muted-foreground line-through flex items-center">
                              <IndianRupee className="h-3 w-3" />{regularPrice}
                            </span>
                          )}
                          <p className="font-bold text-lg flex items-center text-green-600">
                            <IndianRupee className="h-4 w-4" />{price}
                          </p>
                        </div>
                        {"save" in plan && (
                          <Badge variant="secondary" className="text-[10px]">{plan.save}</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Pay button */}
          <Button
            className="w-full h-14 text-lg font-bold bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg"
            onClick={handlePay}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : (
              <Sparkles className="h-5 w-5 mr-2" />
            )}
            {isFoundingAvailable 
              ? t("Claim Founding Member Price", "फाउंडिंग मेंबर प्राइस पाएं")
              : t("Unlock Premium", "प्रीमियम अनलॉक करें")
            } — ₹{getPrice(selectedPlan)}
          </Button>

          <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t("Secure payment via Razorpay • UPI, Cards, Wallets", "Razorpay द्वारा सुरक्षित भुगतान • UPI, कार्ड, वॉलेट")}</span>
          </div>

          {/* Footer links */}
          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <Link to="/privacy-policy" className="hover:text-primary hover:underline">{t("Privacy Policy", "गोपनीयता नीति")}</Link>
            <span>•</span>
            <Link to="/refund-policy" className="hover:text-primary hover:underline">{t("Refund Policy", "रिफंड नीति")}</Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-primary hover:underline">{t("Terms", "शर्तें")}</Link>
          </div>
        </>
      )}
    </div>
  );
};

export default Premium;
