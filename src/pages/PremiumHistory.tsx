import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, Crown, Calendar, IndianRupee, ReceiptText, CheckCircle2,
  Clock, XCircle, Sparkles, ShieldCheck, Download,
} from "lucide-react";
import { motion } from "framer-motion";
import jsPDF from "jspdf";

interface PaymentRow {
  id: string;
  plan: string;
  amount: number;
  status: string;
  utr_number: string | null;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

const formatDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

const planLabel = (p: string) => p.charAt(0).toUpperCase() + p.slice(1);

const statusBadge = (status: string) => {
  switch (status) {
    case "approved":
    case "active":
      return (
        <Badge className="bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30 hover:bg-green-500/20 gap-1">
          <CheckCircle2 className="h-3 w-3" /> Successful
        </Badge>
      );
    case "pending":
      return (
        <Badge className="bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30 hover:bg-yellow-500/20 gap-1">
          <Clock className="h-3 w-3" /> Pending
        </Badge>
      );
    case "rejected":
    case "failed":
      return (
        <Badge variant="destructive" className="gap-1">
          <XCircle className="h-3 w-3" /> Failed
        </Badge>
      );
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const PremiumHistory = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscription, loading: subLoading, isTrialActive, trialDaysLeft } = useSubscription();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error } = await supabase
        .from("payment_requests")
        .select("id, plan, amount, status, utr_number, admin_note, created_at, reviewed_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!error && data) setPayments(data as PaymentRow[]);
      setLoading(false);
    })();
  }, [user?.id]);

  const isActive = subscription?.status === "active";
  const totalSpent = payments
    .filter((p) => p.status === "approved")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const daysLeft = subscription?.ends_at
    ? Math.max(0, Math.ceil((new Date(subscription.ends_at).getTime() - Date.now()) / 86400000))
    : 0;

  const loadLogo = async (): Promise<string | null> => {
    try {
      const res = await fetch("/pwa-192x192.png");
      const blob = await res.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  };

  const downloadReceipt = async (p: PaymentRow) => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 48;
    const INDIGO: [number, number, number] = [79, 70, 229];
    const INK: [number, number, number] = [24, 24, 32];
    const MUTED: [number, number, number] = [122, 122, 138];

    const isPaid = p.status === "approved" || p.status === "active";
    const logo = await loadLogo();

    // ---------- Header ----------
    doc.setFillColor(...INDIGO);
    doc.rect(0, 0, pageW, 120, "F");
    // subtle accent stripes
    doc.setFillColor(99, 91, 255);
    doc.circle(pageW - 40, 20, 70, "F");
    doc.setFillColor(...INDIGO);
    doc.circle(pageW - 40, 20, 46, "F");

    if (logo) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin, 30, 54, 54, 12, 12, "F");
      try { doc.addImage(logo, "PNG", margin + 6, 36, 42, 42); } catch { /* ignore */ }
    }

    const textX = logo ? margin + 70 : margin;
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("StudyPlanner+", textX, 56);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("AI Study Planner for Competitive Exams", textX, 72);
    doc.text("studyplannerplus.online  ·  support@studyplannerplus.online", textX, 86);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("PAYMENT RECEIPT", pageW - margin, 56, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`No. SP-${p.id.slice(0, 8).toUpperCase()}`, pageW - margin, 72, { align: "right" });
    doc.text(formatDateTime(p.created_at), pageW - margin, 86, { align: "right" });

    // ---------- Status stamp ----------
    let y = 152;
    const stampW = 96, stampH = 30;
    const stampColor: [number, number, number] = isPaid ? [22, 163, 74] : p.status === "pending" ? [202, 138, 4] : [200, 50, 50];
    doc.setFillColor(stampColor[0], stampColor[1], stampColor[2]);
    doc.roundedRect(pageW - margin - stampW, y - 20, stampW, stampH, 8, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(isPaid ? "PAID" : p.status.toUpperCase(), pageW - margin - stampW / 2, y, { align: "center" });

    // ---------- Billed to ----------
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("BILLED TO", margin, y - 8);
    doc.setTextColor(...INK);
    doc.setFontSize(12);
    doc.text(user?.email || "—", margin, y + 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(`Customer ID: ${user?.id?.slice(0, 8).toUpperCase() || "—"}`, margin, y + 26);

    // ---------- Item card ----------
    y += 60;
    const cardW = pageW - margin * 2;
    doc.setFillColor(247, 247, 252);
    doc.roundedRect(margin, y, cardW, 116, 12, 12, "F");

    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("DESCRIPTION", margin + 18, y + 24);
    doc.text("AMOUNT", pageW - margin - 18, y + 24, { align: "right" });

    doc.setDrawColor(226, 226, 238);
    doc.line(margin + 18, y + 34, pageW - margin - 18, y + 34);

    doc.setTextColor(...INK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`${planLabel(p.plan)} Premium Plan`, margin + 18, y + 58);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    const planDesc =
      p.plan === "monthly" ? "30 days full access"
      : p.plan === "quarterly" ? "90 days full access"
      : p.plan === "yearly" ? "365 days full access"
      : "Premium subscription";
    doc.text(planDesc, margin + 18, y + 74);
    doc.text("Unlimited AI plans, quizzes, mock tests & analytics", margin + 18, y + 88);

    doc.setTextColor(...INK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`Rs. ${p.amount}.00`, pageW - margin - 18, y + 58, { align: "right" });

    // Total band
    y += 132;
    doc.setFillColor(...INDIGO);
    doc.roundedRect(pageW - margin - 230, y, 230, 46, 10, 10, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("Total Paid", pageW - margin - 214, y + 28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(`Rs. ${p.amount}.00`, pageW - margin - 16, y + 30, { align: "right" });

    // ---------- Transaction details ----------
    y += 82;
    doc.setTextColor(...INK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Transaction Details", margin, y);
    y += 10;
    doc.setDrawColor(232, 232, 240);
    doc.line(margin, y, pageW - margin, y);
    y += 22;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const rows: [string, string][] = [
      ["Payment Method", "Razorpay (UPI / Card / Netbanking)"],
      ["Transaction ID", p.utr_number || "—"],
      ["Payment Date", formatDateTime(p.created_at)],
      ["Currency", "INR (Indian Rupee)"],
    ];
    if (p.reviewed_at) rows.push(["Verified On", formatDateTime(p.reviewed_at)]);
    rows.forEach(([k, v], i) => {
      if (i % 2 === 0) {
        doc.setFillColor(250, 250, 253);
        doc.rect(margin, y - 12, pageW - margin * 2, 22, "F");
      }
      doc.setTextColor(...MUTED);
      doc.text(k, margin + 8, y + 2);
      doc.setTextColor(...INK);
      doc.text(v, pageW - margin - 8, y + 2, { align: "right" });
      y += 22;
    });

    // ---------- Note ----------
    y += 18;
    doc.setFillColor(238, 242, 255);
    doc.roundedRect(margin, y, cardW, 52, 10, 10, "F");
    doc.setTextColor(...INDIGO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("NOTE", margin + 14, y + 18);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(90, 90, 110);
    doc.text(
      "Your premium access is activated instantly after successful payment. Keep this receipt",
      margin + 14, y + 32
    );
    doc.text("for your records. For any billing query, contact our support team.", margin + 14, y + 44);

    // ---------- Footer ----------
    const footY = pageH - 70;
    doc.setDrawColor(232, 232, 240);
    doc.line(margin, footY, pageW - margin, footY);
    doc.setFontSize(9);
    doc.setTextColor(...INDIGO);
    doc.setFont("helvetica", "bold");
    doc.text("Thank you for choosing StudyPlanner+", pageW / 2, footY + 20, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(150, 150, 162);
    doc.setFontSize(8);
    doc.text("This is a system-generated receipt and does not require a signature.", pageW / 2, footY + 34, { align: "center" });
    doc.text("studyplannerplus.online", pageW / 2, footY + 46, { align: "center" });

    doc.save(`StudyPlannerPlus-Receipt-${p.id.slice(0, 8).toUpperCase()}.pdf`);
  };


  return (
    <div className="max-w-2xl mx-auto p-4 pt-6 pb-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="h-9 w-9">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-bold">Premium History</h1>
      </div>

      {/* Current subscription */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {subLoading ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : isActive ? (
          <Card className="border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-background overflow-hidden">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-primary/15 flex items-center justify-center">
                    <Crown className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-bold text-base">{planLabel(subscription!.plan)} Premium</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> Currently Active
                    </p>
                  </div>
                </div>
                <Badge className="bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30">
                  Active
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-lg bg-background/60 backdrop-blur p-3 border">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Started</p>
                  <p className="font-semibold text-sm mt-0.5">{formatDate(subscription!.starts_at)}</p>
                </div>
                <div className="rounded-lg bg-background/60 backdrop-blur p-3 border">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Expires</p>
                  <p className="font-semibold text-sm mt-0.5">{formatDate(subscription!.ends_at)}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-muted-foreground">{daysLeft} days remaining</span>
                <Button size="sm" variant="outline" onClick={() => navigate("/premium")} className="h-8">
                  Renew / Upgrade
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : isTrialActive ? (
          <Card className="border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 to-orange-500/5">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-yellow-500/15 flex items-center justify-center">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="flex-1">
                <p className="font-bold">Free Trial Active</p>
                <p className="text-xs text-muted-foreground">{trialDaysLeft} day{trialDaysLeft !== 1 ? "s" : ""} remaining</p>
              </div>
              <Button size="sm" onClick={() => navigate("/premium")}>Upgrade</Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-muted">
            <CardContent className="p-5 text-center space-y-3">
              <div className="h-12 w-12 rounded-xl bg-muted mx-auto flex items-center justify-center">
                <Crown className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="font-semibold">No Active Premium</p>
                <p className="text-xs text-muted-foreground">Upgrade to unlock all features</p>
              </div>
              <Button onClick={() => navigate("/premium")} className="gap-2">
                <Crown className="h-4 w-4" /> Get Premium
              </Button>
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Lifetime stats */}
      {payments.filter((p) => p.status === "approved").length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total Spent</p>
              <p className="font-bold text-lg flex items-center mt-1">
                <IndianRupee className="h-4 w-4" />{totalSpent}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Renewals</p>
              <p className="font-bold text-lg mt-1">{payments.filter((p) => p.status === "approved").length}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payment history */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-primary" /> Payment History
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <>
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </>
          ) : payments.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <Calendar className="h-10 w-10 text-muted-foreground/40 mx-auto" />
              <p className="text-sm text-muted-foreground">No payments yet</p>
              <p className="text-xs text-muted-foreground">Your renewal history will appear here</p>
            </div>
          ) : (
            payments.map((p) => {
              const isPaid = p.status === "approved" || p.status === "active";
              return (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border rounded-lg p-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{planLabel(p.plan)} Plan</p>
                        {statusBadge(p.status)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{formatDateTime(p.created_at)}</p>
                      {p.utr_number && (
                        <p className="text-[10px] text-muted-foreground mt-1 font-mono truncate">
                          Txn: {p.utr_number}
                        </p>
                      )}
                    </div>
                    <p className="font-bold text-base flex items-center shrink-0">
                      <IndianRupee className="h-3.5 w-3.5" />{p.amount}
                    </p>
                  </div>
                  {isPaid && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadReceipt(p)}
                      className="w-full mt-3 h-8 gap-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Receipt
                    </Button>
                  )}
                </motion.div>
              );
            })
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground pt-2">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Need help with a payment?{" "}
          <Link to="/contact" className="text-primary hover:underline">Contact support</Link>
        </span>
      </div>
    </div>
  );
};

export default PremiumHistory;
