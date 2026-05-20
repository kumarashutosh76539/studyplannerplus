import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Eye, EyeOff, RefreshCw, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";

type UsageRow = {
  id: string;
  function_name: string;
  provider: string;
  model: string | null;
  success: boolean;
  status_code: number | null;
  error: string | null;
  user_id: string | null;
  created_at: string;
};

const RANGES = [
  { id: "24h", label: "Last 24h", hours: 24 },
  { id: "7d", label: "Last 7 days", hours: 24 * 7 },
  { id: "30d", label: "Last 30 days", hours: 24 * 30 },
];

const AdminAIUsage = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<UsageRow[]>([]);
  const [range, setRange] = useState("24h");

  // keys
  const [lovableKey, setLovableKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [showLovable, setShowLovable] = useState(false);
  const [showGemini, setShowGemini] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const loadUsage = async () => {
    setLoading(true);
    const hours = RANGES.find((r) => r.id === range)?.hours ?? 24;
    const since = new Date(Date.now() - hours * 3600 * 1000).toISOString();
    const { data, error } = await supabase
      .from("ai_usage_log")
      .select("*")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) toast.error("Failed to load usage");
    setRows((data as any) || []);
    setLoading(false);
  };

  const loadKeys = async () => {
    const { data } = await supabase.from("app_api_keys").select("key_name, key_value");
    for (const row of data || []) {
      if (row.key_name === "LOVABLE_API_KEY") setLovableKey(row.key_value || "");
      if (row.key_name === "GEMINI_API_KEY") setGeminiKey(row.key_value || "");
    }
  };

  useEffect(() => { loadUsage(); }, [range]);
  useEffect(() => { loadKeys(); }, []);

  const saveKey = async (keyName: string, value: string) => {
    setSavingKey(keyName);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("app_api_keys")
      .upsert({ key_name: keyName, key_value: value.trim(), updated_at: new Date().toISOString(), updated_by: user?.id });
    setSavingKey(null);
    if (error) toast.error(`Failed: ${error.message}`);
    else toast.success(`${keyName} updated. New calls will use it within ~30s.`);
  };

  const clearKey = async (keyName: string) => {
    setSavingKey(keyName);
    const { error } = await supabase.from("app_api_keys").delete().eq("key_name", keyName);
    setSavingKey(null);
    if (error) toast.error(`Failed: ${error.message}`);
    else {
      toast.success(`${keyName} cleared. Reverting to backend secret.`);
      if (keyName === "LOVABLE_API_KEY") setLovableKey("");
      if (keyName === "GEMINI_API_KEY") setGeminiKey("");
    }
  };

  // Stats
  const total = rows.length;
  const success = rows.filter((r) => r.success).length;
  const failed = total - success;
  const byProvider = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.provider] = (acc[r.provider] || 0) + 1; return acc;
  }, {});
  const byFunction = rows.reduce<Record<string, { total: number; ok: number }>>((acc, r) => {
    const k = r.function_name;
    if (!acc[k]) acc[k] = { total: 0, ok: 0 };
    acc[k].total++;
    if (r.success) acc[k].ok++;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h1 className="text-xl md:text-2xl font-display font-bold">AI Usage & Keys</h1>
        </div>
        <Button variant="outline" size="sm" onClick={loadUsage} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <Tabs defaultValue="usage">
        <TabsList>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="keys">API Keys</TabsTrigger>
        </TabsList>

        <TabsContent value="usage" className="space-y-4">
          <div className="flex gap-2">
            {RANGES.map((r) => (
              <Button key={r.id} size="sm" variant={range === r.id ? "default" : "outline"} onClick={() => setRange(r.id)}>
                {r.label}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Total Hits" value={total} />
            <StatCard label="Success" value={success} tone="ok" />
            <StatCard label="Failed" value={failed} tone={failed ? "err" : undefined} />
            <StatCard label="Success Rate" value={total ? `${Math.round((success / total) * 100)}%` : "—"} />
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">By Provider</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {Object.keys(byProvider).length === 0 && <p className="text-sm text-muted-foreground">No data</p>}
              {Object.entries(byProvider).map(([p, n]) => (
                <Badge key={p} variant="secondary" className="text-sm">
                  {p}: {n}
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">By Function</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {Object.keys(byFunction).length === 0 && <p className="text-sm text-muted-foreground">No data</p>}
              {Object.entries(byFunction).sort((a, b) => b[1].total - a[1].total).map(([fn, s]) => (
                <div key={fn} className="flex items-center justify-between border-b border-border/40 pb-1.5 text-sm">
                  <span className="font-medium">{fn}</span>
                  <span className="text-muted-foreground">{s.ok}/{s.total} ok</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Recent calls (last 50)</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto text-xs">
                {rows.slice(0, 50).map((r) => (
                  <div key={r.id} className="flex items-center gap-2 border-b border-border/30 py-1">
                    <span className="text-muted-foreground w-32 shrink-0">{new Date(r.created_at).toLocaleString()}</span>
                    <span className="w-44 truncate">{r.function_name}</span>
                    <Badge variant={r.provider === "lovable" ? "default" : "secondary"} className="text-[10px]">{r.provider}</Badge>
                    {r.success ? (
                      <Badge variant="outline" className="text-[10px] text-green-600 border-green-600/40">OK</Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[10px]">FAIL {r.status_code ?? ""}</Badge>
                    )}
                    {r.error && <span className="text-destructive/80 truncate flex-1" title={r.error}>{r.error}</span>}
                  </div>
                ))}
                {rows.length === 0 && !loading && <p className="text-muted-foreground">No calls yet in this range.</p>}
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="keys" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">API Key Management</CardTitle>
              <p className="text-xs text-muted-foreground">
                Keys saved here override the backend secrets. Changes apply within ~30 seconds. Leave empty and clear to revert to the backend secret.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              <KeyField
                label="LOVABLE_API_KEY (primary)"
                value={lovableKey}
                onChange={setLovableKey}
                show={showLovable}
                onToggleShow={() => setShowLovable((s) => !s)}
                onSave={() => saveKey("LOVABLE_API_KEY", lovableKey)}
                onClear={() => clearKey("LOVABLE_API_KEY")}
                saving={savingKey === "LOVABLE_API_KEY"}
              />
              <KeyField
                label="GEMINI_API_KEY (fallback)"
                value={geminiKey}
                onChange={setGeminiKey}
                show={showGemini}
                onToggleShow={() => setShowGemini((s) => !s)}
                onSave={() => saveKey("GEMINI_API_KEY", geminiKey)}
                onClear={() => clearKey("GEMINI_API_KEY")}
                saving={savingKey === "GEMINI_API_KEY"}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const StatCard = ({ label, value, tone }: { label: string; value: number | string; tone?: "ok" | "err" }) => (
  <Card>
    <CardContent className="p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-xl font-bold ${tone === "ok" ? "text-green-600" : tone === "err" ? "text-destructive" : ""}`}>{value}</p>
    </CardContent>
  </Card>
);

const KeyField = ({ label, value, onChange, show, onToggleShow, onSave, onClear, saving }: any) => (
  <div className="space-y-2">
    <Label>{label}</Label>
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste API key…"
          className="pr-10"
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
          aria-label={show ? "Hide" : "Show"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <Button onClick={onSave} disabled={saving || !value.trim()}>
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
      </Button>
      <Button variant="outline" onClick={onClear} disabled={saving}>Clear</Button>
    </div>
  </div>
);

export default AdminAIUsage;
