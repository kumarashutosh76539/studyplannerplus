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

  const downloadReceipt = (p: PaymentRow) => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 48;
    let y = 64;

    // Header band
    doc.setFillColor(79, 70, 229); // indigo
    doc.rect(0, 0, pageW, 90, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("StudyPlanner+", margin, 50);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("Payment Receipt", margin, 70);

    y = 130;
    doc.setTextColor(20, 20, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Receipt", margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(110, 110, 110);
    doc.text(`Receipt ID: ${p.id.slice(0, 8).toUpperCase()}`, pageW - margin, y, { align: "right" });
    doc.text(`Issued: ${formatDateTime(p.created_at)}`, pageW - margin, y + 14, { align: "right" });

    y += 40;
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, y, pageW - margin, y);

    // Billed to
    y += 24;
    doc.setTextColor(110, 110, 110);
    doc.setFontSize(9);
    doc.text("BILLED TO", margin, y);
    doc.setTextColor(20, 20, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(user?.email || "—", margin, y + 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(110, 110, 110);
    doc.text(`User ID: ${user?.id?.slice(0, 8).toUpperCase() || "—"}`, margin, y + 32);

    // Status
    doc.setTextColor(110, 110, 110);
    doc.setFontSize(9);
    doc.text("STATUS", pageW - margin, y, { align: "right" });
    const statusText =
      p.status === "approved" || p.status === "active"
        ? "PAID"
        : p.status.toUpperCase();
    if (statusText === "PAID") doc.setTextColor(34, 139, 76);
    else if (p.status === "pending") doc.setTextColor(202, 138, 4);
    else doc.setTextColor(200, 50, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(statusText, pageW - margin, y + 18, { align: "right" });

    // Item table
    y += 70;
    doc.setFillColor(245, 246, 250);
    doc.rect(margin, y, pageW - margin * 2, 28, "F");
    doc.setTextColor(70, 70, 70);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("DESCRIPTION", margin + 12, y + 18);
    doc.text("AMOUNT", pageW - margin - 12, y + 18, { align: "right" });

    y += 44;
    doc.setTextColor(20, 20, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`${planLabel(p.plan)} Premium Plan`, margin + 12, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    const planDesc =
      p.plan === "monthly" ? "30 days access"
      : p.plan === "quarterly" ? "90 days access"
      : p.plan === "yearly" ? "365 days access"
      : "Premium subscription";
    doc.text(planDesc, margin + 12, y + 14);

    doc.setTextColor(20, 20, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`Rs. ${p.amount}`, pageW - margin - 12, y, { align: "right" });

    // Total
    y += 50;
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, y, pageW - margin, y);
    y += 28;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(110, 110, 110);
    doc.text("Total Paid", pageW - margin - 110, y, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(20, 20, 20);
    doc.text(`Rs. ${p.amount}`, pageW - margin, y, { align: "right" });

    // Transaction details
    y += 50;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(70, 70, 70);
    doc.text("Transaction Details", margin, y);
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    const rows: [string, string][] = [
      ["Payment Method", "Razorpay"],
      ["Transaction ID", p.utr_number || "—"],
      ["Payment Date", formatDateTime(p.created_at)],
    ];
    if (p.reviewed_at) rows.push(["Verified On", formatDateTime(p.reviewed_at)]);
    rows.forEach(([k, v]) => {
      doc.setTextColor(110, 110, 110);
      doc.text(k, margin, y);
      doc.setTextColor(20, 20, 20);
      doc.text(v, pageW - margin, y, { align: "right" });
      y += 16;
    });

    // Footer
    const footY = doc.internal.pageSize.getHeight() - 60;
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, footY, pageW - margin, footY);
    doc.setFontSize(9);
    doc.setTextColor(140, 140, 140);
    doc.text("Thank you for choosing StudyPlanner+", pageW / 2, footY + 18, { align: "center" });
    doc.text("This is a system-generated receipt and does not require a signature.", pageW / 2, footY + 32, { align: "center" });

    doc.save(`StudyPlannerPlus-Receipt-${p.id.slice(0, 8)}.pdf`);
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
