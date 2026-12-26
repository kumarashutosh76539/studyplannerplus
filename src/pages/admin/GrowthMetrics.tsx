import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Users, Award, Gift, DollarSign, Target } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface GrowthProgress {
  paid_users_count: number;
  founding_members_count: number;
  remaining_slots: number;
  completion_percentage: number;
}

interface RevenueStats {
  total_revenue: number;
  founding_revenue: number;
  regular_revenue: number;
}

const GrowthMetrics = () => {
  const { t } = useLanguage();
  const [progress, setProgress] = useState<GrowthProgress | null>(null);
  const [revenue, setRevenue] = useState<RevenueStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
    // Refresh every 30 seconds
    const interval = setInterval(fetchMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchMetrics = async () => {
    try {
      // Get founding member progress
      const { data: progressData } = await supabase.rpc("get_founding_member_progress");
      setProgress(progressData as GrowthProgress);

      // Calculate revenue from payment_requests
      const { data: payments } = await supabase
        .from("payment_requests")
        .select("amount, admin_note")
        .eq("status", "approved");

      if (payments) {
        const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const foundingRevenue = payments
          .filter(p => p.admin_note?.includes("Founding Member"))
          .reduce((sum, p) => sum + (p.amount || 0), 0);
        const regularRevenue = totalRevenue - foundingRevenue;

        setRevenue({ total_revenue: totalRevenue, founding_revenue: foundingRevenue, regular_revenue: regularRevenue });
      }
    } catch (err) {
      console.error("Failed to fetch growth metrics:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-6xl mx-auto">
          <p className="text-muted-foreground">{t("Loading metrics...", "मेट्रिक्स लोड हो रहे हैं...")}</p>
        </div>
      </div>
    );
  }

  const paidCount = progress?.paid_users_count || 0;
  const foundingCount = progress?.founding_members_count || 0;
  const remaining = progress?.remaining_slots || 500;
  const completionPct = progress?.completion_percentage || 0;

  const totalRev = revenue?.total_revenue || 0;
  const foundingRev = revenue?.founding_revenue || 0;
  const regularRev = revenue?.regular_revenue || 0;

  return (
    <div className="min-h-screen bg-background p-4 pb-20">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <TrendingUp className="h-7 w-7 text-primary" />
          <h1 className="text-2xl font-extrabold font-display">
            {t("Growth KPI Dashboard", "ग्रोथ KPI डैशबोर्ड")}
          </h1>
        </div>

        {/* 500 Paid Users Target */}
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              {t("500 Paid Users Target", "500 पेड यूज़र्स लक्ष्य")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">{t("Progress", "प्रगति")}</span>
                <span className="text-muted-foreground">
                  {paidCount} / 500 ({completionPct.toFixed(1)}%)
                </span>
              </div>
              <Progress value={completionPct} className="h-3" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="rounded-xl bg-primary/10 border border-primary/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-5 w-5 text-primary" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t("Total Paid", "कुल पेड")}
                  </span>
                </div>
                <div className="text-3xl font-extrabold text-primary">{paidCount}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("All paid users", "सभी पेड यूज़र्स")}
                </p>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Award className="h-5 w-5 text-amber-600" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t("Founding", "फाउंडिंग")}
                  </span>
                </div>
                <div className="text-3xl font-extrabold text-amber-600">{foundingCount}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("Members at ₹49-₹499", "₹49-₹499 पर सदस्य")}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-5 w-5 text-emerald-600" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t("Remaining", "बाकी")}
                  </span>
                </div>
                <div className="text-3xl font-extrabold text-emerald-600">{remaining}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("Slots left", "स्लॉट्स बचे")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Revenue Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-600" />
              {t("Revenue Breakdown", "राजस्व विवरण")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl bg-background border p-4">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {t("Total Revenue", "कुल राजस्व")}
                </div>
                <div className="text-2xl font-extrabold text-foreground">₹{totalRev.toLocaleString()}</div>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-4">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {t("Founding Revenue", "फाउंडिंग राजस्व")}
                </div>
                <div className="text-2xl font-extrabold text-amber-600">₹{foundingRev.toLocaleString()}</div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {totalRev > 0 ? `${((foundingRev / totalRev) * 100).toFixed(1)}% of total` : ""}
                </p>
              </div>

              <div className="rounded-xl bg-background border p-4">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {t("Regular Revenue", "नियमित राजस्व")}
                </div>
                <div className="text-2xl font-extrabold text-foreground">₹{regularRev.toLocaleString()}</div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {totalRev > 0 ? `${((regularRev / totalRev) * 100).toFixed(1)}% of total` : ""}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-primary" />
              {t("Key Metrics", "प्रमुख मेट्रिक्स")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center py-2 border-b border-border/50">
                <span className="text-muted-foreground">{t("Average per user", "प्रति यूज़र औसत")}</span>
                <span className="font-bold">₹{paidCount > 0 ? Math.round(totalRev / paidCount) : 0}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50">
                <span className="text-muted-foreground">{t("Founding conversion", "फाउंडिंग रूपांतरण")}</span>
                <span className="font-bold">{paidCount > 0 ? ((foundingCount / paidCount) * 100).toFixed(1) : 0}%</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground">{t("Target completion", "लक्ष्य पूर्णता")}</span>
                <span className="font-bold">{completionPct.toFixed(1)}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card className="bg-muted/40">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t(
                "This dashboard tracks the 500 Paid Users Growth System. Founding Member slots are available for the first 500 paid users at discounted pricing (₹49/149/499). Once 500 paid users are reached, new users will be charged regular prices (₹199/549/1999). All data is pulled from the payment_requests table and user_profiles.",
                "यह डैशबोर्ड 500 पेड यूज़र्स ग्रोथ सिस्टम को ट्रैक करता है। पहले 500 पेड यूज़र्स के लिए फाउंडिंग मेंबर स्लॉट्स डिस्काउंटेड कीमत (₹49/149/499) पर उपलब्ध हैं। 500 पेड यूज़र्स तक पहुंचने के बाद, नए यूज़र्स को नियमित कीमतें (₹199/549/1999) चार्ज की जाएंगी। सभी डेटा payment_requests टेबल और user_profiles से लिया गया है।"
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GrowthMetrics;
