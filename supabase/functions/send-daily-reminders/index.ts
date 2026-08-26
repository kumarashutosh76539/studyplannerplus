import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SubRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  reminder_hour: number;
  timezone: string;
  last_sent_date: string | null;
}

/** Current local date + hour for a timezone. */
function localParts(tz: string) {
  try {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((p) => [p.type, p.value]));
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      hour: parseInt(parts.hour === "24" ? "0" : parts.hour, 10),
    };
  } catch {
    return localParts("Asia/Kolkata");
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const publicKey = Deno.env.get("VAPID_PUBLIC_KEY")!;
    const privateKey = Deno.env.get("VAPID_PRIVATE_KEY")!;
    const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:noreply@studyplannerplus.online";
    webpush.setVapidDetails(subject, publicKey, privateKey);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const body = await req.json().catch(() => ({}));
    const force = body?.force === true;
    const onlyUser: string | undefined = body?.user_id;

    let query = admin
      .from("push_subscriptions")
      .select("id,user_id,endpoint,p256dh,auth,reminder_hour,timezone,last_sent_date")
      .eq("enabled", true);
    if (onlyUser) query = query.eq("user_id", onlyUser);

    const { data: subs, error } = await query;
    if (error) throw error;

    let sent = 0;
    let skipped = 0;
    const removed: string[] = [];

    for (const s of (subs || []) as SubRow[]) {
      const { date, hour } = localParts(s.timezone);

      if (!force) {
        if (hour !== s.reminder_hour) { skipped++; continue; }
        if (s.last_sent_date === date) { skipped++; continue; }
      }

      // Has the user marked today's routine?
      const { data: tasks } = await admin
        .from("daily_tasks")
        .select("id,status")
        .eq("user_id", s.user_id)
        .eq("task_date", date);

      const total = tasks?.length || 0;
      const done = (tasks || []).filter((t: { status: string }) => t.status === "completed").length;
      const pending = total - done;

      if (!force && (total === 0 || pending === 0)) {
        // Nothing scheduled, or everything already marked — no nagging.
        await admin.from("push_subscriptions").update({ last_sent_date: date }).eq("id", s.id);
        skipped++;
        continue;
      }

      const payload = JSON.stringify({
        title: "📚 Today's routine is still pending",
        body:
          pending > 0
            ? `${pending} of ${total} topic${total > 1 ? "s" : ""} not marked yet. Tap to complete today's plan.`
            : "Open StudyPlanner+ and mark today's study routine.",
        url: "/today",
        tag: "daily-routine-reminder",
      });

      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload
        );
        sent++;
        await admin.from("push_subscriptions").update({ last_sent_date: date }).eq("id", s.id);

        // Mirror into in-app notification bell (once per day per user)
        await admin.from("notifications").insert({
          user_id: s.user_id,
          title: "📚 Today's routine is still pending",
          message: `You have ${pending} topic${pending > 1 ? "s" : ""} left to mark today.`,
          type: "warning",
        });
      } catch (err) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await admin.from("push_subscriptions").delete().eq("id", s.id);
          removed.push(s.id);
        } else {
          console.warn("push failed", s.id, String(err));
        }
      }
    }

    return new Response(JSON.stringify({ ok: true, sent, skipped, removed: removed.length }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("send-daily-reminders error:", msg);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
