import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Check, X, Loader2, IndianRupee, Search, User, Phone, Mail, Calendar, BookOpen, Activity, CreditCard, Clock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface PaymentRequest {
  id: string;
  user_id: string;
  plan: string;
  amount: number;
  utr_number: string | null;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  admin_note: string | null;
  user_name?: string;
  user_phone?: string | null;
  user_email?: string | null;
  user_dob?: string | null;
  user_joined?: string | null;
  exams_count?: number;
  exam_names?: string[];
  total_spent?: number;
  payment_count?: number;
  sub_status?: string | null;
  sub_plan?: string | null;
  sub_ends_at?: string | null;
  tasks_completed?: number;
}

const PLAN_DAYS: Record<string, number> = { monthly: 30, quarterly: 90, yearly: 365 };

const AdminPayments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [planFilter, setPlanFilter] = useState<"all" | "monthly" | "quarterly" | "yearly">("all");

  const fetchPayments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("payment_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      const userIds = [...new Set(data.map((p: any) => p.user_id))];
      
      // Fetch profiles
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone_number, date_of_birth, created_at")
        .in("user_id", userIds);

      // Fetch all exams (with names) per user
      const { data: exams } = await supabase
        .from("exams")
        .select("user_id, exam_name")
        .in("user_id", userIds);

      // Fetch all payments per user (for total spent + count)
      const { data: allPayments } = await supabase
        .from("payment_requests")
        .select("user_id, amount, status")
        .in("user_id", userIds);

      // Fetch subscriptions per user
      const { data: subs } = await supabase
        .from("subscriptions")
        .select("user_id, status, plan, ends_at")
        .in("user_id", userIds);

      // Fetch tasks completed per user
      const { data: tasks } = await supabase
        .from("daily_tasks")
        .select("user_id")
        .in("user_id", userIds)
        .eq("status", "completed");

      const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p]));
      const examNameMap = new Map<string, string[]>();
      const examCounts = new Map<string, number>();
      (exams || []).forEach((e: any) => {
        examCounts.set(e.user_id, (examCounts.get(e.user_id) || 0) + 1);
        const arr = examNameMap.get(e.user_id) || [];
        arr.push(e.exam_name);
        examNameMap.set(e.user_id, arr);
      });
      const totalSpent = new Map<string, number>();
      const paymentCount = new Map<string, number>();
      (allPayments || []).forEach((pp: any) => {
        if (pp.status === "approved") {
          totalSpent.set(pp.user_id, (totalSpent.get(pp.user_id) || 0) + (pp.amount || 0));
          paymentCount.set(pp.user_id, (paymentCount.get(pp.user_id) || 0) + 1);
        }
      });
      const subMap = new Map((subs || []).map((s: any) => [s.user_id, s]));
      const taskCount = new Map<string, number>();
      (tasks || []).forEach((t: any) => taskCount.set(t.user_id, (taskCount.get(t.user_id) || 0) + 1));

      // Get emails via admin-users edge function
      let emailMap = new Map<string, string>();
      try {
        const res = await supabase.functions.invoke("admin-users", { body: { action: "list_users" } });
        if (res.data?.users) {
          (res.data.users as any[]).forEach((u: any) => {
            emailMap.set(u.id, u.email);
          });
        }
      } catch { /* ignore */ }

      const enriched = data.map((p: any) => {
        const profile = profileMap.get(p.user_id);
        const sub: any = subMap.get(p.user_id);
        return {
          ...p,
          user_name: profile?.full_name || "Unknown",
          user_phone: profile?.phone_number || null,
          user_email: emailMap.get(p.user_id) || null,
          user_dob: profile?.date_of_birth || null,
          user_joined: profile?.created_at || null,
          exams_count: examCounts.get(p.user_id) || 0,
          exam_names: examNameMap.get(p.user_id) || [],
          total_spent: totalSpent.get(p.user_id) || 0,
          payment_count: paymentCount.get(p.user_id) || 0,
          sub_status: sub?.status || null,
          sub_plan: sub?.plan || null,
          sub_ends_at: sub?.ends_at || null,
          tasks_completed: taskCount.get(p.user_id) || 0,
        };
      });

      setPayments(enriched as PaymentRequest[]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchPayments(); }, []);

  const handleAction = async (payment: PaymentRequest, action: "approved" | "rejected") => {
    setActionId(payment.id);
    try {
      // Update payment request status
      await supabase.from("payment_requests").update({
        status: action,
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
      }).eq("id", payment.id);

      if (action === "approved") {
        const days = PLAN_DAYS[payment.plan] || 30;
        const now = new Date();
        const endsAt = new Date();
        endsAt.setDate(endsAt.getDate() + days);

        // Upsert subscription to active
        const { data: existingSub } = await supabase
          .from("subscriptions")
          .select("id")
          .eq("user_id", payment.user_id)
          .maybeSingle();

        if (existingSub) {
          await supabase.from("subscriptions").update({
            plan: payment.plan,
            status: "active",
            starts_at: now.toISOString(),
            ends_at: endsAt.toISOString(),
            payment_id: payment.id,
          }).eq("user_id", payment.user_id);
        } else {
          await supabase.from("subscriptions").insert({
            user_id: payment.user_id,
            plan: payment.plan,
            status: "active",
            starts_at: now.toISOString(),
            ends_at: endsAt.toISOString(),
            payment_id: payment.id,
          });
        }
      }
      // On rejection, DON'T change subscription — user keeps whatever they had before

      toast({ title: `Payment ${action}` });
      fetchPayments();
    } catch (e) {
      console.error(e);
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  const filtered = payments.filter(p => {
    const matchesText = !filter ||
      p.utr_number?.toLowerCase().includes(filter.toLowerCase()) ||
      p.user_name?.toLowerCase().includes(filter.toLowerCase()) ||
      p.user_email?.toLowerCase().includes(filter.toLowerCase()) ||
      p.user_phone?.includes(filter) ||
      p.plan.includes(filter.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    const matchesPlan = planFilter === "all" || p.plan === planFilter;
    return matchesText && matchesStatus && matchesPlan;
  });

  const statusCount = (s: string) => payments.filter(p => p.status === s).length;


  const statusColor = (s: string) => {
    if (s === "approved") return "default";
    if (s === "rejected") return "destructive";
    return "secondary";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Payment Requests</h2>
        <Badge variant="outline">{payments.filter(p => p.status === "pending").length} pending</Badge>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search by name, email, phone, UTR..." value={filter} onChange={e => setFilter(e.target.value)} className="pl-9" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(["all", "pending", "approved", "rejected"] as const).map(s => (
          <Button
            key={s}
            size="sm"
            variant={statusFilter === s ? "default" : "outline"}
            onClick={() => setStatusFilter(s)}
            className="h-7 text-xs capitalize"
          >
            {s} {s !== "all" && <span className="ml-1 opacity-70">({statusCount(s)})</span>}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(["all", "monthly", "quarterly", "yearly"] as const).map(pl => (
          <Button
            key={pl}
            size="sm"
            variant={planFilter === pl ? "secondary" : "outline"}
            onClick={() => setPlanFilter(pl)}
            className="h-7 text-xs capitalize"
          >
            {pl}
          </Button>
        ))}
      </div>


      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No payment requests found</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <Card key={p.id} className={p.status === "pending" ? "ring-1 ring-yellow-500/30" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    {/* Status + Plan + Amount */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={statusColor(p.status)}>{p.status}</Badge>
                      <span className="text-sm font-semibold capitalize">{p.plan}</span>
                      <span className="flex items-center text-sm font-bold"><IndianRupee className="h-3 w-3" />{p.amount}</span>
                    </div>

                    {/* User Details */}
                    <div className="bg-muted/50 rounded-lg p-2.5 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs font-semibold">{p.user_name || "Unknown"}</span>
                      </div>
                      {p.user_email && (
                        <div className="flex items-center gap-1.5">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{p.user_email}</span>
                        </div>
                      )}
                      {p.user_phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{p.user_phone}</span>
                        </div>
                      )}
                      {p.user_dob && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">DOB: {new Date(p.user_dob).toLocaleDateString("en-IN")}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-3 flex-wrap text-[10px] text-muted-foreground">
                        <span>Joined: {p.user_joined ? new Date(p.user_joined).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "N/A"}</span>
                        <span className="flex items-center gap-1"><BookOpen className="h-2.5 w-2.5" />{p.exams_count} exam{p.exams_count === 1 ? "" : "s"}</span>
                        <span className="flex items-center gap-1"><Activity className="h-2.5 w-2.5" />{p.tasks_completed ?? 0} tasks done</span>
                      </div>
                      {p.exam_names && p.exam_names.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {p.exam_names.slice(0, 4).map((name, idx) => (
                            <Badge key={idx} variant="outline" className="text-[9px] py-0 px-1.5 h-4">{name}</Badge>
                          ))}
                          {p.exam_names.length > 4 && (
                            <Badge variant="outline" className="text-[9px] py-0 px-1.5 h-4">+{p.exam_names.length - 4}</Badge>
                          )}
                        </div>
                      )}
                      <div className="flex items-center gap-3 flex-wrap text-[10px] text-muted-foreground pt-1 border-t border-border/50">
                        <span className="flex items-center gap-1">
                          <CreditCard className="h-2.5 w-2.5" />
                          {p.payment_count ?? 0} paid · ₹{(p.total_spent ?? 0).toLocaleString()}
                        </span>
                        {p.sub_status && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-2.5 w-2.5" />
                            <Badge variant={p.sub_status === "active" ? "default" : "secondary"} className="text-[9px] py-0 px-1.5 h-4 capitalize">
                              {p.sub_status} {p.sub_plan ? `· ${p.sub_plan}` : ""}
                            </Badge>
                            {p.sub_ends_at && p.sub_status === "active" && (
                              <span>till {new Date(p.sub_ends_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    {p.utr_number && <p className="text-xs font-mono bg-muted px-2 py-0.5 rounded inline-block">UTR: {p.utr_number}</p>}
                    <p className="text-xs text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  {p.status === "pending" && (
                    <div className="flex gap-2 flex-shrink-0">
                      <Button size="sm" onClick={() => handleAction(p, "approved")} disabled={!!actionId}>
                        {actionId === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleAction(p, "rejected")} disabled={!!actionId}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminPayments;
