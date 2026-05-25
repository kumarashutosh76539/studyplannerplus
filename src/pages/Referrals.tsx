import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Gift, Share2, Copy, Users, Sparkles, Check } from "lucide-react";
import { buildReferralUrl, maskName } from "@/lib/referral";
import { motion } from "framer-motion";

interface ReferralRow {
  id: string;
  referred_user_id: string;
  days_awarded: number;
  status: string;
  created_at: string;
}

interface ReferralWithName extends ReferralRow {
  friend_name: string;
}

const Referrals = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [code, setCode] = useState<string | null>(null);
  const [rows, setRows] = useState<ReferralWithName[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      setLoading(true);
      const [{ data: prof }, { data: refs }] = await Promise.all([
        supabase.from("profiles").select("referral_code").eq("user_id", user.id).maybeSingle(),
        supabase.from("referrals").select("id,referred_user_id,days_awarded,status,created_at")
          .eq("referrer_id", user.id).order("created_at", { ascending: false }),
      ]);
      setCode((prof as any)?.referral_code ?? null);
      const list = (refs as ReferralRow[] | null) ?? [];
      // Fetch names of referred users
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

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({ title: "Link copied!", description: "Share it with your friends." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Could not copy", variant: "destructive" });
    }
  };

  const shareLink = async () => {
    const shareData = {
      title: "StudyPlanner+",
      text: "I'm using StudyPlanner+ for exam prep — join with my link and help me earn 3 bonus days! 🎁",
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
          <h1 className="text-xl font-extrabold font-display">Refer & Earn</h1>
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
                  <p className="text-sm font-semibold text-foreground">Invite friends, earn 3 bonus days each</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    For every friend who signs up with your link, you get +3 days added to your plan — works on trial and premium.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-background/70 dark:bg-background/40 border border-border/60 p-3 text-center">
                  <div className="text-2xl font-extrabold text-primary">{totalDays}</div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Days earned</div>
                </div>
                <div className="rounded-xl bg-background/70 dark:bg-background/40 border border-border/60 p-3 text-center">
                  <div className="text-2xl font-extrabold text-primary">{friends}</div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Friends joined</div>
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Your link</p>
                <div className="flex items-center gap-2 rounded-xl border border-border bg-background/80 dark:bg-background/40 px-3 py-2">
                  <span className="text-xs font-mono text-foreground/80 truncate flex-1">{url}</span>
                  <button onClick={copyLink} className="text-primary hover:text-primary/80" aria-label="Copy link">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={shareLink} className="flex-1" size="sm">
                  <Share2 className="h-4 w-4 mr-1.5" /> Share now
                </Button>
                <Button onClick={copyLink} variant="outline" size="sm" className="flex-1">
                  {copied ? <Check className="h-4 w-4 mr-1.5" /> : <Copy className="h-4 w-4 mr-1.5" />}
                  {copied ? "Copied" : "Copy link"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* How it works */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">How it works</p>
            {[
              { n: 1, t: "Share your link", d: "Send it to friends preparing for exams." },
              { n: 2, t: "Friend signs up", d: "They create an account using your link." },
              { n: 3, t: "Both get +3 days", d: "Added to your trial or premium plan instantly." },
            ].map(step => (
              <div key={step.n} className="flex gap-3 items-start">
                <div className="h-7 w-7 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">{step.n}</div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{step.t}</p>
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
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Referral history</p>
            </div>
            {loading ? (
              <p className="text-xs text-muted-foreground text-center py-6">Loading…</p>
            ) : rows.length === 0 ? (
              <div className="text-center py-6">
                <Gift className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm font-semibold text-foreground">No referrals yet</p>
                <p className="text-xs text-muted-foreground mt-1">Share your link to start earning bonus days!</p>
                <Button onClick={shareLink} size="sm" className="mt-3">
                  <Share2 className="h-4 w-4 mr-1.5" /> Share now
                </Button>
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
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2 py-1 rounded-full whitespace-nowrap">
                      +{r.days_awarded} days
                    </span>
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
