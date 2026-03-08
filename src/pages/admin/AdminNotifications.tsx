import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Bell, Trash2, Send, Users, User, Megaphone, AlertCircle, Info, CheckCircle2, Star } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  user_id: string | null;
  title: string;
  message: string;
  type: string;
  is_broadcast: boolean;
  created_at: string;
}

interface Profile {
  user_id: string;
  full_name: string | null;
}

const typeConfig: Record<string, { label: string; icon: typeof Info; color: string }> = {
  info: { label: "Info", icon: Info, color: "text-primary" },
  success: { label: "Success", icon: CheckCircle2, color: "text-success" },
  warning: { label: "Warning", icon: AlertCircle, color: "text-accent" },
  important: { label: "Important", icon: Star, color: "text-destructive" },
  update: { label: "Update", icon: Megaphone, color: "text-secondary" },
};

const AdminNotifications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Form
  const [formTitle, setFormTitle] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formType, setFormType] = useState("info");
  const [formTarget, setFormTarget] = useState<"broadcast" | "user">("broadcast");
  const [formUserId, setFormUserId] = useState("");
  const [sending, setSending] = useState(false);

  const fetchAll = async () => {
    const [notifRes, profilesRes] = await Promise.all([
      supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("profiles").select("user_id, full_name"),
    ]);
    setNotifications((notifRes.data as unknown as Notification[]) || []);
    setProfiles(profilesRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const getProfileName = (userId: string | null) => {
    if (!userId) return null;
    return profiles.find((p) => p.user_id === userId)?.full_name || "Unknown";
  };

  const handleOpenSend = () => {
    setFormTitle("");
    setFormMessage("");
    setFormType("info");
    setFormTarget("broadcast");
    setFormUserId("");
    setDialogOpen(true);
  };

  const handleSend = async () => {
    if (!formTitle.trim() || !formMessage.trim()) {
      toast({ title: "Fill title and message", variant: "destructive" });
      return;
    }
    if (formTarget === "user" && !formUserId) {
      toast({ title: "Select a user", variant: "destructive" });
      return;
    }

    setSending(true);
    try {
      const { error } = await supabase.from("notifications").insert({
        title: formTitle.trim(),
        message: formMessage.trim(),
        type: formType,
        is_broadcast: formTarget === "broadcast",
        user_id: formTarget === "broadcast" ? null : formUserId,
        created_by: user?.id,
      } as any);
      if (error) throw error;
      toast({ title: "Notification sent ✅" });
      setDialogOpen(false);
      fetchAll();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this notification?")) return;
    await supabase.from("notifications").delete().eq("id", id);
    toast({ title: "Deleted" });
    fetchAll();
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <h2 className="text-lg md:text-xl font-display font-bold">Notifications ({notifications.length})</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenSend} className="gradient-primary h-9 text-xs md:text-sm w-full sm:w-auto">
              <Send className="h-4 w-4 mr-1" /> Send Notification
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Send Notification</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              {/* Target */}
              <div>
                <label className="text-xs font-medium mb-1.5 block">Send to</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "broadcast" as const, label: "All Users", icon: Users, desc: "Everyone gets it" },
                    { value: "user" as const, label: "Specific User", icon: User, desc: "One person only" },
                  ].map((t) => (
                    <button
                      key={t.value}
                      onClick={() => setFormTarget(t.value)}
                      className={cn(
                        "p-3 rounded-xl border-2 text-left transition-all",
                        formTarget === t.value
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <t.icon className="h-4 w-4 mb-1 text-primary" />
                      <p className="text-sm font-medium">{t.label}</p>
                      <p className="text-[10px] text-muted-foreground">{t.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {formTarget === "user" && (
                <div>
                  <label className="text-xs font-medium mb-1 block">Select User</label>
                  <Select value={formUserId} onValueChange={setFormUserId}>
                    <SelectTrigger className="h-10"><SelectValue placeholder="Choose user..." /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      {profiles.map((p) => (
                        <SelectItem key={p.user_id} value={p.user_id}>
                          {p.full_name || p.user_id.slice(0, 8)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Type */}
              <div>
                <label className="text-xs font-medium mb-1.5 block">Type</label>
                <div className="flex gap-2 flex-wrap">
                  {Object.entries(typeConfig).map(([key, cfg]) => (
                    <button
                      key={key}
                      onClick={() => setFormType(key)}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                        formType === key
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-muted-foreground hover:border-primary/50"
                      )}
                    >
                      <cfg.icon className="h-3.5 w-3.5" />
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="text-xs font-medium mb-1 block">Title</label>
                <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="Notification title" className="h-10" maxLength={100} />
              </div>

              {/* Message */}
              <div>
                <label className="text-xs font-medium mb-1 block">Message</label>
                <Textarea value={formMessage} onChange={(e) => setFormMessage(e.target.value)} placeholder="Write your notification message..." rows={4} maxLength={500} />
                <p className="text-[10px] text-muted-foreground text-right mt-1">{formMessage.length}/500</p>
              </div>

              <Button onClick={handleSend} disabled={sending} className="w-full h-10 gradient-primary">
                {sending ? <><Loader2 className="animate-spin mr-2 h-4 w-4" /> Sending...</> : <><Send className="mr-2 h-4 w-4" /> Send Notification</>}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Notification List */}
      {notifications.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-12 text-center">
            <Bell className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No notifications sent yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const cfg = typeConfig[n.type] || typeConfig.info;
            return (
              <Card key={n.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex gap-3 flex-1 min-w-0">
                      <div className={cn("mt-0.5 flex-shrink-0", cfg.color)}>
                        <cfg.icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <h3 className="font-display font-bold text-sm">{n.title}</h3>
                          <Badge variant="outline" className="text-[10px]">{cfg.label}</Badge>
                          {n.is_broadcast ? (
                            <Badge variant="secondary" className="text-[10px]"><Users className="h-2.5 w-2.5 mr-0.5" /> All</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px]"><User className="h-2.5 w-2.5 mr-0.5" /> {getProfileName(n.user_id)}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">{format(new Date(n.created_at), "dd MMM yyyy, hh:mm a")}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive flex-shrink-0" onClick={() => handleDelete(n.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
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

export default AdminNotifications;
