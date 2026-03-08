import { useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

const REMINDER_KEY = "push-reminder-settings";
const LAST_CHECK_KEY = "push-last-check";

export interface ReminderSettings {
  enabled: boolean;
  studyReminder: boolean;
  streakAlert: boolean;
  mockTestExpiry: boolean;
  reminderTime: string; // HH:mm format
}

const DEFAULT_SETTINGS: ReminderSettings = {
  enabled: false,
  studyReminder: true,
  streakAlert: true,
  mockTestExpiry: true,
  reminderTime: "09:00",
};

export const getSettings = (): ReminderSettings => {
  try {
    const stored = localStorage.getItem(REMINDER_KEY);
    return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings: ReminderSettings) => {
  localStorage.setItem(REMINDER_KEY, JSON.stringify(settings));
};

export const requestPermission = async (): Promise<boolean> => {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
};

const playNotificationSound = () => {
  try {
    const audio = new Audio("/notification-sound.mp3");
    audio.volume = 0.5;
    audio.play().catch(() => {});
  } catch {}
};

export const sendNotification = (title: string, body: string, tag?: string) => {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  playNotificationSound();

  try {
    const options: any = {
      body,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
      tag: tag || "studyplanner",
      renotify: true,
      silent: true, // we play our own sound
    };
    const notif = new Notification(title, options);
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
  } catch {
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(title, {
          body,
          icon: "/pwa-192x192.png",
          badge: "/pwa-192x192.png",
          tag: tag || "studyplanner",
        });
      });
    }
  }
};

export const useNotificationChecker = () => {
  const { user } = useAuth();

  const checkAndNotify = useCallback(async () => {
    if (!user) return;
    const settings = getSettings();
    if (!settings.enabled) return;
    if (Notification.permission !== "granted") return;

    const now = new Date();
    const today = format(now, "yyyy-MM-dd");
    const lastCheck = localStorage.getItem(LAST_CHECK_KEY);

    // Only check once per hour
    if (lastCheck) {
      const lastTime = new Date(lastCheck);
      if (now.getTime() - lastTime.getTime() < 60 * 60 * 1000) return;
    }
    localStorage.setItem(LAST_CHECK_KEY, now.toISOString());

    try {
      // 1. Study reminder - check if today has pending tasks
      if (settings.studyReminder) {
        const { data: todayTasks } = await supabase
          .from("daily_tasks")
          .select("id, status, topic")
          .eq("user_id", user.id)
          .eq("task_date", today)
          .eq("status", "pending");

        if (todayTasks && todayTasks.length > 0) {
          sendNotification(
            "📚 Time to Study!",
            `You have ${todayTasks.length} topic${todayTasks.length > 1 ? "s" : ""} scheduled today. Don't break your streak!`,
            "study-reminder"
          );
        }
      }

      // 2. Streak alert - check if yesterday was missed
      if (settings.streakAlert) {
        const yesterday = format(new Date(now.getTime() - 86400000), "yyyy-MM-dd");
        const { data: yesterdayTasks } = await supabase
          .from("daily_tasks")
          .select("id, status")
          .eq("user_id", user.id)
          .eq("task_date", yesterday);

        if (yesterdayTasks && yesterdayTasks.length > 0) {
          const allPending = yesterdayTasks.every(t => t.status === "pending");
          if (allPending) {
            sendNotification(
              "🔥 Streak at Risk!",
              "You missed yesterday's study. Complete today's topics to keep your streak alive!",
              "streak-alert"
            );
          }
        }
      }

      // 3. Mock test expiry
      if (settings.mockTestExpiry) {
        const { data: pendingTests } = await supabase
          .from("pending_mock_tests")
          .select("id, expires_at, topics")
          .eq("user_id", user.id)
          .eq("status", "pending");

        if (pendingTests && pendingTests.length > 0) {
          const expiringSoon = pendingTests.filter(t => {
            const expires = new Date(t.expires_at);
            const daysLeft = Math.ceil((expires.getTime() - now.getTime()) / 86400000);
            return daysLeft <= 2 && daysLeft > 0;
          });

          if (expiringSoon.length > 0) {
            sendNotification(
              "⏰ Mock Test Expiring Soon!",
              `${expiringSoon.length} mock test${expiringSoon.length > 1 ? "s" : ""} will expire in less than 2 days. Take ${expiringSoon.length > 1 ? "them" : "it"} now!`,
              "mock-expiry"
            );
          }
        }
      }
    } catch (err) {
      console.error("Notification check error:", err);
    }
  }, [user]);

  // Check on mount and set up interval
  useEffect(() => {
    if (!user) return;
    // Delay initial check by 5 seconds
    const timeout = setTimeout(checkAndNotify, 5000);
    // Then check every hour
    const interval = setInterval(checkAndNotify, 60 * 60 * 1000);
    return () => { clearTimeout(timeout); clearInterval(interval); };
  }, [user, checkAndNotify]);
};

// Schedule a local reminder using setTimeout
export const scheduleReminder = (settings: ReminderSettings) => {
  if (!settings.enabled || !settings.studyReminder) return;
  const [hours, minutes] = settings.reminderTime.split(":").map(Number);
  const now = new Date();
  const target = new Date(now);
  target.setHours(hours, minutes, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  const delay = target.getTime() - now.getTime();

  setTimeout(() => {
    sendNotification(
      "📖 Daily Study Reminder",
      "It's your scheduled study time! Open the app and start today's topics.",
      "daily-reminder"
    );
    // Reschedule for next day
    scheduleReminder(settings);
  }, delay);
};
