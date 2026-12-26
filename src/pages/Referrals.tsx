import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Gift, Share2, Copy, Users, Sparkles, Check, MessageCircle, Send } from "lucide-react";
import { buildReferralUrl, maskName } from "@/lib/referral";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";

interface ReferralRow {
  id: string;
  referred_user_id: string;
  days_awarded: number;
  status: string;
  created_at: string;
  payment_verified: boolean;
}

interface ReferralWithName extends ReferralRow {
  friend_name: string;
}

const Referrals = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [code, setCode] = useState<string | null>(null);
  const [rows, setRows] = useState<ReferralWithName[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [paidReferralsCount, setPaidReferralsCount] = useState(0);
  const [freeMonthsEarned, setFreeMonthsEarned] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      setLoading(true);
      const [{ data: prof }, { data: refs }] = await Promise.all([
        supabase.from("profiles").select("referral_code").eq("user_id", user.id).maybeSingle(),
        supabase.from("referrals").select("id,referred_user_id,days_awarded,status,created_at,payment_verified")
          .eq("referrer_id", user.id).order("created_at", { ascending: false }),
      ]);
      setCode((prof as any)?.referral_code ?? null);
      const list = (refs as ReferralRow[] | null) ?? [];
      
      // Count paid referrals (payment_verified = true)
      const paidCount = list.filter(r => r.payment_verified === true).length;
      setPaidReferralsCount(paidCount);
      
      // Calculate free months earned (2 paid friends = 1 free month)
      const freeMonths = Math.floor(paidCount / 2);
      setFreeMonthsEarned(freeMonths);
      
      let withNames: ReferralWithName[] = list.map(r => ({ ...r, friend_name: "A friend" }));
      if (list.length > 0) {
        const ids = list.map(r => r.referred_user_id);
        const { data: profs } = await supabase
          .from("profiles").select("user_id,full_name").in("user_id", ids);
        const map = new Map<string, string | null>((profs as any[] | null ?? []).map(p => [p.user_id, p.full_name]));
        withNames = list.map(r => ({ ...r, friend_name: maskName(map.get(r.referred_user_id) ?? null) }));
      }
      setRows(withNames);
      setLoading(false);
    })();
  }, [user?.id]);

  const url = buildReferralUrl(code);
  const totalDays = rows.reduce((sum, r) => sum + (r.status === "completed" ? r.days_awarded : 0), 0);
  const friends = rows.filter(r => r.status === "completed").length;

  const shareWhatsApp = () => {
    const message = t(
      `I'm preparing for competitive exams with StudyPlanner+ 📚\n\nIt has AI study plans, daily quizzes, mock tests & instant doubt solving.\n\nJoin with my link and help me get 1 free month! 🎁\n\n${url}`,
      `मैं StudyPlanner+ से प्रतियोगी परीक्षाओं की तैयारी कर रहा हूँ 📚\n\nइसमें AI स्टडी प्लान, डेली क्विज़, मॉक टेस्ट और तुरंत डाउट सॉल्विंग है।\n\nमेरे लिंक से जुड़ें और मुझे 1 महीना फ्री दिलाएं! 🎁\n\n${url}`
    );
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
  };

  const shareTelegram = () => {
    const message = t(
      `📚 Check out StudyPlanner+ for exam prep! AI-powered study plans + daily practice`,
      `📚 परीक्षा तैयारी के लिए StudyPlanner+ देखें! AI-पावर्ड स्टडी प्लान + दैनिक अभ्यास`
    );
    window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(message)}`, "_blank");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({ title: t("Link copied!", "लिंक कॉपी हो गया!"), description: t("Share it with your friends.", "इसे अपने दोस्तों के साथ साझा करें।") });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: t("Could not copy", "कॉपी नहीं हो सका"), variant: "destructive" });
    }
  };

  const shareLink = async () => {
    const shareData = {
      title: "StudyPlanner+",
      text: t("I'm using StudyPlanner+ for exam prep — join with my link and help me earn 3 bonus days! 🎁", "मैं परीक्षा तैयारी के लिए StudyPlanner+ का उपयोग कर रहा हूँ — मेरे लिंक से जुड़ें और मुझे 3 बोनस दिन दिलाएँ! 🎁"),
      url,
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch {}
    } else {
      copyLink();
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        <div className="flex items-center gap-2">
          <Gift className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-extrabold font-display">{t("Refer & Earn", "रेफर और कमाएँ")}</h1>
        </div>

        {/* Hero card */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-background">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-2xl bg-primary/15 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{t("Invite friends, earn free months", "दोस्तों को आमंत्रित करें, फ्री महीने पाएँ")}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("Every 2 paid friends = 1 free month added to your plan. No limit!", "हर 2 पेड दोस्त = आपकी योजना में 1 महीना फ्री। कोई सीमा नहीं!")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-background/70 dark:bg-background/40 border border-border/60 p-3 text-center">
                  <div className="text-2xl font-extrabold text-primary">{paidReferralsCount}</div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{t("Paid friends", "पेड दोस्त")}</div>
                </div>
                <div className="rounded-xl bg-background/70 dark:bg-background/40 border border-border/60 p-3 text-center">
                  <div className="text-2xl font-extrabold text-emerald-600">{freeMonthsEarned}</div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{t("Free months", "फ्री महीने")}</div>
                </div>
                <div className="rounded-xl bg-background/70 dark:bg-background/40 border border-border/60 p-3 text-center">
                  <div className="text-2xl font-extrabold text-primary">{friends}</div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{t("Total joined", "कुल शामिल")}</div>
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">{t("Your link", "आपका लिंक")}</p>
                <div className="flex items-center gap-2 rounded-xl border border-border bg-background/80 dark:bg-background/40 px-3 py-2">
                  <span className="text-xs font-mono text-foreground/80 truncate flex-1">{url}</span>
                  <button onClick={copyLink} className="text-primary hover:text-primary/80" aria-label={t("Copy link", "लिंक कॉपी करें")}>
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={shareWhatsApp} className="flex-1 bg-emerald-600 hover:bg-emerald-700" size="sm">
                  <MessageCircle className="h-4 w-4 mr-1.5" /> {t("WhatsApp", "WhatsApp")}
                </Button>
                <Button onClick={shareTelegram} className="flex-1 bg-sky-600 hover:bg-sky-700" size="sm">
                  <Send className="h-4 w-4 mr-1.5" /> {t("Telegram", "Telegram")}
                </Button>
                <Button onClick={copyLink} variant="outline" size="sm">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* How it works */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{t("How it works", "यह कैसे काम करता है")}</p>
            {[
              { n: 1, title: t("Share your link", "अपना लिंक साझा करें"), d: t("Send via WhatsApp or Telegram to friends preparing for exams.", "परीक्षा की तैयारी कर रहे दोस्तों को WhatsApp या Telegram से भेजें।") },
              { n: 2, title: t("2 friends buy Premium", "2 दोस्त Premium खरीदें"), d: t("They must complete a paid plan (any tier).", "उन्हें कोई भी पेड प्लान पूरा करना होगा।") },
              { n: 3, title: t("You get 1 free month", "आपको 1 महीना फ्री मिलता है"), d: t("Added to your plan automatically. Unlimited rewards!", "आपकी योजना में स्वचालित रूप से जुड़ जाता है। असीमित पुरस्कार!") },
            ].map(step => (
              <div key={step.n} className="flex gap-3 items-start">
                <div className="h-7 w-7 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">{step.n}</div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{step.title}</p>
                  <p className="text-xs text-muted-foreground">{step.d}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* History */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{t("Referral history", "रेफरल इतिहास")}</p>
            </div>
            {loading ? (
              <p className="text-xs text-muted-foreground text-center py-6">{t("Loading…", "लोड हो रहा है…")}</p>
            ) : rows.length === 0 ? (
              <div className="text-center py-6">
                <Gift className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm font-semibold text-foreground">{t("No referrals yet", "अभी तक कोई रेफरल नहीं")}</p>
                <p className="text-xs text-muted-foreground mt-1">{t("Share your link to start earning free months!", "फ्री महीने कमाने के लिए अपना लिंक साझा करें!")}</p>
                <div className="flex gap-2 mt-3">
                  <Button onClick={shareWhatsApp} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                    <MessageCircle className="h-4 w-4 mr-1.5" /> WhatsApp
                  </Button>
                  <Button onClick={shareTelegram} size="sm" className="bg-sky-600 hover:bg-sky-700">
                    <Send className="h-4 w-4 mr-1.5" /> Telegram
                  </Button>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-border/60">
                {rows.map(r => (
                  <li key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{r.friend_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    {r.payment_verified ? (
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2 py-1 rounded-full whitespace-nowrap">
                        💰 {t("Paid", "पेड")}
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded-full whitespace-nowrap">
                        {t("Pending", "लंबित")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Referrals;
