import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, RefreshCw, ShieldCheck, ShieldAlert, Lock, Clock, CheckCircle2 } from "lucide-react";

interface AuditRow {
  id: string;
  user_id: string;
  decision: string;
  status: string | null;
  plan: string | null;
  trial_ends_at: string | null;
  ends_at: string | null;
  path: string | null;
  created_at: string;
  user_email?: string | null;
  user_name?: string | null;
}

const DECISIONS = [
  "all",
  "allowed",
  "allowed_public_route",
  "verified_valid",
  "blocked_expired",
  "blocked_pending_payment",
  "blocked_premium_required",
] as const;

const decisionMeta = (d: string) => {
  switch (d) {
    case "allowed":
    case "allowed_public_route":
      return { variant: "default" as const, icon: CheckCircle2, color: "text-green-600" };
    case "verified_valid":
      return { variant: "default" as const, icon: ShieldCheck, color: "text-emerald-600" };
    case "blocked_expired":
      return { variant: "destructive" as const, icon: ShieldAlert, color: "text-red-600" };
    case "blocked_pending_payment":
      return { variant: "secondary" as const, icon: Clock, color: "text-yellow-600" };
    case "blocked_premium_required":
      return { variant: "destructive" as const, icon: Lock, color: "text-orange-600" };
    default:
      return { variant: "outline" as const, icon: ShieldCheck, color: "text-muted-foreground" };
  }
};

const AdminGuardAudit = () => {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [decisionFilter, setDecisionFilter] = useState<(typeof DECISIONS)[number]>("all");

  const fetchLogs = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("guard_audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);

    const logs = (data || []) as AuditRow[];
    const userIds = [...new Set(logs.map((l) => l.user_id))];

    let profileMap = new Map<string, { full_name: string | null }>();
    let emailMap = new Map<string, string>();

    if (userIds.length) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);
      profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p]));

      try {
        const res = await supabase.functions.invoke("admin-users", { body: { action: "list_users" } });
        if (res.data?.users) {
          (res.data.users as any[]).forEach((u: any) => emailMap.set(u.id, u.email));
        }
      } catch {
        /* ignore */
      }
    }

    setRows(
      logs.map((l) => ({
        ...l,
        user_name: profileMap.get(l.user_id)?.full_name || null,
        user_email: emailMap.get(l.user_id) || null,
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    rows.forEach((r) => {
      c[r.decision] = (c[r.decision] || 0) + 1;
    });
    return c;
  }, [rows]);

  const filtered = rows.filter((r) => {
    if (decisionFilter !== "all" && r.decision !== decisionFilter) return false;
    if (!filter) return true;
    const q = filter.toLowerCase();
    return (
      r.user_email?.toLowerCase().includes(q) ||
      r.user_name?.toLowerCase().includes(q) ||
      r.path?.toLowerCase().includes(q) ||
      r.user_id.includes(filter)
    );
  });

  const fmt = (s: string | null) =>
    s
      ? new Date(s).toLocaleString("en-IN", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Guard Audit Log</h2>
          <p className="text-xs text-muted-foreground">Every premium/expired access decision, with the trial_ends_at value used</p>
        </div>
        <Button size="sm" variant="outline" onClick={fetchLogs} disabled={loading} className="gap-1.5">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by email, name, path, user id..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {DECISIONS.map((d) => (
          <Button
            key={d}
            size="sm"
            variant={decisionFilter === d ? "default" : "outline"}
            onClick={() => setDecisionFilter(d)}
            className="h-7 text-xs"
          >
            {d.replace(/_/g, " ")}
            {d !== "all" && <span className="ml-1 opacity-70">({counts[d] || 0})</span>}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No audit entries found</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((r) => {
            const meta = decisionMeta(r.decision);
            const Icon = meta.icon;
            return (
              <Card key={r.id}>
                <CardContent className="p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className={`h-4 w-4 flex-shrink-0 ${meta.color}`} />
                      <Badge variant={meta.variant} className="text-[10px] capitalize">
                        {r.decision.replace(/_/g, " ")}
                      </Badge>
                      {r.path && (
                        <span className="text-xs font-mono text-muted-foreground truncate">{r.path}</span>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">{fmt(r.created_at)}</span>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    {r.user_name || r.user_email || r.user_id.slice(0, 8)}
                    {r.user_email && r.user_name && <span className="ml-1.5 opacity-70">· {r.user_email}</span>}
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                    {r.status && (
                      <span>
                        Status: <span className="font-medium text-foreground capitalize">{r.status}</span>
                      </span>
                    )}
                    {r.plan && (
                      <span>
                        Plan: <span className="font-medium text-foreground capitalize">{r.plan}</span>
                      </span>
                    )}
                    <span>
                      trial_ends_at: <span className="font-mono text-foreground">{fmt(r.trial_ends_at)}</span>
                    </span>
                    {r.ends_at && (
                      <span>
                        ends_at: <span className="font-mono text-foreground">{fmt(r.ends_at)}</span>
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminGuardAudit;
