import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Check, X, Loader2, IndianRupee, Search } from "lucide-react";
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
}

const PLAN_DAYS: Record<string, number> = { monthly: 30, quarterly: 90, yearly: 365 };

const AdminPayments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const fetchPayments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("payment_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      // Fetch user profiles for all payment requests
      const userIds = [...new Set(data.map((p: any) => p.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone_number")
        .in("user_id", userIds);
      
      const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p]));
      
      const enriched = data.map((p: any) => ({
        ...p,
        user_name: profileMap.get(p.user_id)?.full_name || "Unknown",
        user_phone: profileMap.get(p.user_id)?.phone_number || null,
      }));
      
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

        await supabase.from("subscriptions").update({
          plan: payment.plan,
          status: "active",
          starts_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
          payment_id: payment.id,
        }).eq("user_id", payment.user_id);
      } else if (action === "rejected") {
        // Revoke if was auto-activated
        await supabase.from("subscriptions").update({
          status: "expired",
          ends_at: new Date().toISOString(),
        }).eq("user_id", payment.user_id);
      }

      toast({ title: `Payment ${action}` });
      fetchPayments();
    } catch (e) {
      console.error(e);
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  const filtered = payments.filter(p =>
    !filter || p.utr_number?.includes(filter) || p.user_id.includes(filter) || p.plan.includes(filter)
  );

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
        <Input placeholder="Search by UTR, user ID, or plan..." value={filter} onChange={e => setFilter(e.target.value)} className="pl-9" />
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No payment requests found</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={statusColor(p.status)}>{p.status}</Badge>
                      <span className="text-sm font-semibold capitalize">{p.plan}</span>
                      <span className="flex items-center text-sm font-bold"><IndianRupee className="h-3 w-3" />{p.amount}</span>
                    </div>
                    <p className="text-xs font-medium">{p.user_name || "Unknown User"}</p>
                    {p.user_phone && <p className="text-xs text-muted-foreground">📞 {p.user_phone}</p>}
                    <p className="text-[10px] text-muted-foreground truncate">ID: {p.user_id.slice(0, 8)}…</p>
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
