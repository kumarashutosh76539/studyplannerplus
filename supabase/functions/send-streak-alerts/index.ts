import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type TokenRow = {
  id: string;
  user_id: string;
  token: string;
  reminder_hour: number;
  timezone: string;
  last_streak_sent_date: string | null;
};

function localParts(timezone: string) {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hour12: false,
    }).formatToParts(new Date()).map((part) => [part.type, part.value]));
    const hour = Number(parts.hour === "24" ? "0" : parts.hour);
    const today = `${parts.year}-${parts.month}-${parts.day}`;
    const yesterdayDate = new Date(`${today}T12:00:00Z`);
    yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
    return { today, yesterday: yesterdayDate.toISOString().slice(0, 10), hour };
  } catch {
    return localParts("Asia/Kolkata");
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const backendUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const firebaseKey = Deno.env.get("FIREBASE_MESSAGING_API_KEY");
    if (!backendUrl || !serviceKey || !anonKey || !lovableKey || !firebaseKey) throw new Error("Push service is not configured");
    if (req.headers.get("Authorization") !== `Bearer ${anonKey}`) {
      return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(backendUrl, serviceKey, { auth: { persistSession: false } });
    const { data, error } = await admin.from("firebase_push_tokens")
      .select("id,user_id,token,reminder_hour,timezone,last_streak_sent_date")
      .eq("enabled", true)
      .eq("streak_alert", true);
    if (error) throw error;

    let sent = 0;
    let skipped = 0;
    let removed = 0;

    for (const device of (data ?? []) as TokenRow[]) {
      const local = localParts(device.timezone);
      if (local.hour !== device.reminder_hour || device.last_streak_sent_date === local.today) {
        skipped++;
        continue;
      }

      const [{ data: yesterdayTasks }, { data: todayTasks }] = await Promise.all([
        admin.from("daily_tasks").select("status").eq("user_id", device.user_id).eq("task_date", local.yesterday),
        admin.from("daily_tasks").select("status").eq("user_id", device.user_id).eq("task_date", local.today),
      ]);
      const hadYesterdayPlan = Boolean(yesterdayTasks?.length);
      const yesterdayComplete = hadYesterdayPlan && yesterdayTasks?.every((task) => task.status === "completed");
      const todayPending = (todayTasks ?? []).filter((task) => task.status !== "completed").length;
      if (!yesterdayComplete || todayPending === 0) {
        await admin.from("firebase_push_tokens").update({ last_streak_sent_date: local.today }).eq("id", device.id);
        skipped++;
        continue;
      }

      const response = await fetch("https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": firebaseKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            token: device.token,
            notification: {
              title: "🔥 Your study streak is at risk",
              body: `You have ${todayPending} topic${todayPending === 1 ? "" : "s"} left today. Finish them to protect your streak.`,
            },
            data: { url: "/today", tag: "streak-alert" },
            webpush: { fcm_options: { link: "/today" } },
          },
        }),
      });

      if (!response.ok) {
        const details = await response.text();
        if ((response.status === 400 && details.includes("INVALID_ARGUMENT")) || (response.status === 404 && details.includes("UNREGISTERED"))) {
          await admin.from("firebase_push_tokens").delete().eq("id", device.id);
          removed++;
          continue;
        }
        console.error(`Firebase send failed [${response.status}]: ${details}`);
        continue;
      }

      sent++;
      await Promise.all([
        admin.from("firebase_push_tokens").update({ last_streak_sent_date: local.today }).eq("id", device.id),
        admin.from("notifications").insert({
          user_id: device.user_id,
          title: "🔥 Your study streak is at risk",
          message: `You have ${todayPending} topic${todayPending === 1 ? "" : "s"} left today.`,
          type: "warning",
        }),
      ]);
    }

    return new Response(JSON.stringify({ ok: true, sent, skipped, removed }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("send-streak-alerts error:", message);
    return new Response(JSON.stringify({ ok: false, error: message }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});