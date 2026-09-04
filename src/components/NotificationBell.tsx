import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Bell, Info, CheckCircle2, AlertCircle, Star, Megaphone, Check } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { sendNotification } from "@/hooks/useNotifications";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_broadcast: boolean;
  created_at: string;
}

const typeIcons: Record<string, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertCircle,
  important: Star,
  update: Megaphone,
};

const typeColors: Record<string, string> = {
  info: "text-primary",
  success: "text-success",
  warning: "text-accent",
  important: "text-destructive",
  update: "text-secondary",
};

const NotificationBell = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    const [notifRes, readsRes] = await Promise.all([
      supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("notification_reads")
        .select("notification_id")
        .eq("user_id", user.id),
    ]);
    setNotifications((notifRes.data as unknown as Notification[]) || []);
    setReadIds(new Set((readsRes.data || []).map((r) => r.notification_id)));
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Track known notification IDs to detect truly new ones
  const knownIdsRef = useRef<Set<string>>(new Set());
  const fetchNotificationsRef = useRef(fetchNotifications);
  fetchNotificationsRef.current = fetchNotifications;

  // Initialize known IDs after first fetch
  useEffect(() => {
    if (notifications.length > 0 && knownIdsRef.current.size === 0) {
      knownIdsRef.current = new Set(notifications.map(n => n.id));
    }
  }, [notifications]);

  // Realtime subscription - send push for new admin notifications.
  // SECURITY: subscribe with server-side filters so other users' targeted
  // notifications are never broadcast to this client.
  useEffect(() => {
    if (!user?.id) return;
    const channelName = `notifications-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    try {
      const handler = (payload: any) => {
        const newNotif = payload.new as Notification & { user_id?: string | null; is_broadcast?: boolean };
        if (newNotif && !knownIdsRef.current.has(newNotif.id)) {
          const isForMe = newNotif.is_broadcast || newNotif.user_id === user.id;
          if (isForMe) {
            sendNotification(newNotif.title, newNotif.message, `admin-${newNotif.id}`);
          }
          knownIdsRef.current.add(newNotif.id);
        }
        fetchNotificationsRef.current();
      };

      channel = supabase
        .channel(channelName)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, handler)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "is_broadcast=eq.true" }, handler);

      channel.subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.warn("Realtime notification channel subscription warning");
        }
      });
    } catch (err) {
      console.warn("Failed to subscribe to realtime notifications:", err);
    }

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [user?.id]);

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  const markAsRead = async (notifId: string) => {
    if (!user || readIds.has(notifId)) return;
    await supabase.from("notification_reads").insert({
      notification_id: notifId,
      user_id: user.id,
    } as any);
    setReadIds((prev) => new Set([...prev, notifId]));
  };

  const markAllRead = async () => {
    if (!user) return;
    const unread = notifications.filter((n) => !readIds.has(n.id));
    if (unread.length === 0) return;
    const inserts = unread.map((n) => ({ notification_id: n.id, user_id: user.id }));
    await supabase.from("notification_reads").insert(inserts as any);
    setReadIds(new Set(notifications.map((n) => n.id)));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9">
          <Bell className="h-[18px] w-[18px]" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-0.5 -right-0.5 h-4 min-w-4 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1"
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end" sideOffset={8}>
        <div className="flex items-center justify-between p-3 border-b border-border">
          <h3 className="font-display font-bold text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-[11px] text-primary hover:underline flex items-center gap-1">
              <Check className="h-3 w-3" /> Mark all read
            </button>
          )}
        </div>

        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="py-8 text-center">
              <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
              <p className="text-xs text-muted-foreground">No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((n) => {
                const isRead = readIds.has(n.id);
                const Icon = typeIcons[n.type] || Info;
                const color = typeColors[n.type] || "text-primary";

                return (
                  <button
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className={cn(
                      "w-full text-left p-3 hover:bg-muted/50 transition-colors flex gap-3",
                      !isRead && "bg-primary/[0.03]"
                    )}
                  >
                    <div className={cn("mt-0.5 flex-shrink-0", color)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={cn("text-xs font-medium truncate", !isRead && "font-bold")}>
                          {n.title}
                        </p>
                        {!isRead && (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{n.message}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
