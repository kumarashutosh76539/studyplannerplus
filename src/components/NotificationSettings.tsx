import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Bell, Clock, Flame, FileText, BellRing, CalendarCheck } from "lucide-react";
import {
  getSettings,
  saveSettings,
  requestPermission,
  scheduleReminder,
  type ReminderSettings,
} from "@/hooks/useNotifications";
import {
  enableDailyPush,
  disableDailyPush,
  isDailyPushActive,
  updateReminderHour,
  pushSupported,
} from "@/lib/push";
import {
  disableFirebaseStreakPush,
  enableFirebaseStreakPush,
  isFirebaseStreakPushActive,
  updateFirebaseReminderHour,
  type FirebasePushResult,
} from "@/lib/firebasePush";

const NotificationSettings = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<ReminderSettings>(getSettings());
  const [permissionState, setPermissionState] = useState<NotificationPermission>(
    "Notification" in window ? Notification.permission : "denied"
  );

  useEffect(() => {
    saveSettings(settings);
    if (settings.enabled) scheduleReminder(settings);
  }, [settings]);

  const handleEnable = async () => {
    const granted = await requestPermission();
    setPermissionState(Notification.permission);
    if (granted) {
      setSettings(s => ({ ...s, enabled: true }));
      toast({ title: "Notifications enabled! 🔔" });
    } else {
      toast({
        title: "Permission denied",
        description: "Please enable notifications in your browser settings.",
        variant: "destructive",
      });
    }
  };

  const toggle = (key: keyof ReminderSettings) => {
    setSettings(s => ({ ...s, [key]: !s[key] }));
  };

  // ---- Daily routine push reminder (works even when app is closed) ----
  const [dailyPush, setDailyPush] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [streakPush, setStreakPush] = useState(false);
  const [streakBusy, setStreakBusy] = useState(false);

  useEffect(() => {
    isDailyPushActive().then(setDailyPush).catch(() => {});
    isFirebaseStreakPushActive().then(setStreakPush).catch(() => {});
  }, []);

  const reminderHour = Number(settings.reminderTime.split(":")[0] || 20);

  useEffect(() => {
    if (dailyPush) updateReminderHour(reminderHour).catch(() => {});
    if (streakPush) updateFirebaseReminderHour(reminderHour).catch(() => {});
  }, [reminderHour, dailyPush, streakPush]);

  const streakFailureCopy: Record<Exclude<FirebasePushResult["status"], "registered">, string> = {
    "open-in-new-tab": "Open StudyPlanner+ in its own browser tab or the installed app, then try again.",
    denied: "Allow notifications in your browser's site settings.",
    unsupported: "Firebase notifications are not supported on this device.",
    "not-configured": "Web push is not enabled in the Firebase connection.",
    "signed-out": "Sign in again, then enable streak alerts.",
    failed: "Please try again in a moment.",
  };

  const toggleStreakPush = async (next: boolean) => {
    setStreakBusy(true);
    try {
      if (next) {
        const result = await enableFirebaseStreakPush(reminderHour);
        if (result.status === "registered") {
          setStreakPush(true);
          setSettings((current) => ({ ...current, streakAlert: true }));
          toast({ title: "Streak alerts on 🔥", description: "We'll warn you when your streak is at risk." });
        } else {
          toast({ title: "Couldn't enable streak alerts", description: streakFailureCopy[result.status], variant: "destructive" });
        }
      } else {
        await disableFirebaseStreakPush();
        setStreakPush(false);
        setSettings((current) => ({ ...current, streakAlert: false }));
        toast({ title: "Streak alerts turned off" });
      }
    } finally {
      setStreakBusy(false);
    }
  };

  const toggleDailyPush = async (next: boolean) => {
    setPushBusy(true);
    try {
      if (next) {
        const res = await enableDailyPush(reminderHour);
        if (res.ok) {
          setDailyPush(true);
          toast({
            title: "Daily reminders on 🔔",
            description: "We'll ping you if today's routine isn't marked yet.",
          });
        } else {
          toast({
            title: "Couldn't enable reminders",
            description:
              res.reason === "denied"
                ? "Allow notifications in your browser settings."
                : res.reason === "no-sw"
                ? "Install the app (Add to Home Screen) to receive reminders."
                : "Please try again.",
            variant: "destructive",
          });
        }
      } else {
        await disableDailyPush();
        setDailyPush(false);
        toast({ title: "Daily reminders turned off" });
      }
    } finally {
      setPushBusy(false);
    }
  };


  const notSupported = !("Notification" in window);

  if (notSupported) {
    return (
      <Card className="border-0 shadow-lg">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-5 w-5 text-primary" /> Notifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Push notifications are not supported in this browser.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bell className="h-5 w-5 text-primary" /> Notifications & Reminders
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Master toggle */}
        {!settings.enabled ? (
          <Button onClick={handleEnable} className="w-full gap-2">
            <BellRing className="h-4 w-4" />
            {permissionState === "denied" ? "Notifications Blocked — Check Browser Settings" : "Enable Push Notifications"}
          </Button>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-success" />
                <span className="text-sm font-semibold text-success">Notifications Active</span>
              </div>
              <Switch
                checked={settings.enabled}
                onCheckedChange={() => toggle("enabled")}
              />
            </div>

            {/* Study reminder */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Clock className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Daily Study Reminder</p>
                    <p className="text-[10px] text-muted-foreground">Get reminded to study at your set time</p>
                  </div>
                </div>
                <Switch
                  checked={settings.studyReminder}
                  onCheckedChange={() => toggle("studyReminder")}
                />
              </div>

              {settings.studyReminder && (
                <div className="ml-10">
                  <label className="text-xs text-muted-foreground font-medium mb-1 block">Reminder Time</label>
                  <Input
                    type="time"
                    value={settings.reminderTime}
                    onChange={e => setSettings(s => ({ ...s, reminderTime: e.target.value }))}
                    className="h-9 w-32 text-sm"
                  />
                </div>
              )}

              {/* Streak alert */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center">
                    <Flame className="h-4 w-4 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Streak Alerts</p>
                    <p className="text-[10px] text-muted-foreground">Warning when your streak is at risk</p>
                  </div>
                </div>
                <Switch
                  checked={streakPush}
                  disabled={streakBusy}
                  onCheckedChange={toggleStreakPush}
                  aria-label="Enable streak push alerts"
                />
              </div>

              {/* Mock test expiry */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-secondary/10 flex items-center justify-center">
                    <FileText className="h-4 w-4 text-secondary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Mock Test Expiry</p>
                    <p className="text-[10px] text-muted-foreground">Alert when mock tests are about to expire</p>
                  </div>
                </div>
                <Switch
                  checked={settings.mockTestExpiry}
                  onCheckedChange={() => toggle("mockTestExpiry")}
                />
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default NotificationSettings;
