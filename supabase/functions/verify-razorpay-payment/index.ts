import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PLANS: Record<string, { amount: number; days: number }> = {
  monthly: { amount: 49, days: 30 },
  quarterly: { amount: 139, days: 90 },
  yearly: { amount: 499, days: 365 },
};

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await supabaseAuth.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const body = await req.json().catch(() => ({}));
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !plan || !PLANS[plan]) {
      return new Response(JSON.stringify({ activated: false, error: "Invalid payload" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const expected = await hmacSha256Hex(keySecret, `${razorpay_order_id}|${razorpay_payment_id}`);

    if (expected !== razorpay_signature) {
      console.warn("Signature mismatch", { userId, razorpay_order_id });
      return new Response(JSON.stringify({ activated: false, error: "Invalid signature" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const now = new Date();
    const endsAt = new Date(now.getTime() + PLANS[plan].days * 86400 * 1000);

    const { data: existing } = await admin
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (existing) {
      await admin.from("subscriptions").update({
        status: "active",
        plan,
        starts_at: now.toISOString(),
        ends_at: endsAt.toISOString(),
        updated_at: now.toISOString(),
      }).eq("id", existing.id);
    } else {
      await admin.from("subscriptions").insert({
        user_id: userId,
        status: "active",
        plan,
        starts_at: now.toISOString(),
        ends_at: endsAt.toISOString(),
      });
    }

    // Audit trail in payment_requests (already approved)
    await admin.from("payment_requests").insert({
      user_id: userId,
      plan,
      amount: PLANS[plan].amount,
      utr_number: razorpay_payment_id,
      status: "approved",
      reviewed_at: now.toISOString(),
      admin_note: `Razorpay order ${razorpay_order_id}`,
    });

    // Send premium confirmation email (best-effort, don't block activation)
    try {
      const { data: userData } = await admin.auth.admin.getUserById(userId);
      const email = userData?.user?.email;
      const fullName =
        (userData?.user?.user_metadata as any)?.full_name ||
        email?.split("@")[0] ||
        "there";

      if (email) {
        const planLabel =
          plan === "monthly" ? "Monthly (30 Days)"
          : plan === "quarterly" ? "Quarterly (90 Days)"
          : "Yearly (365 Days)";
        const fmt = (d: Date) =>
          d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

        const html = `
<!DOCTYPE html>
<html><body style="margin:0;background:#f5f6fa;font-family:Arial,sans-serif;color:#222;">
  <div style="max-width:560px;margin:0 auto;background:#fff;">
    <div style="background:#4f46e5;padding:32px 28px;color:#fff;">
      <h1 style="margin:0;font-size:24px;">StudyPlanner+ Premium</h1>
      <p style="margin:6px 0 0;opacity:.9;font-size:14px;">Welcome aboard, ${fullName}! 🎉</p>
    </div>
    <div style="padding:28px;">
      <p style="font-size:15px;line-height:1.6;">
        Your premium subscription is now <b style="color:#16a34a;">active</b>. Here are the details:
      </p>
      <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px;">
        <tr><td style="padding:10px 0;color:#666;border-bottom:1px solid #eee;">Plan</td>
            <td style="padding:10px 0;text-align:right;font-weight:600;border-bottom:1px solid #eee;">${planLabel}</td></tr>
        <tr><td style="padding:10px 0;color:#666;border-bottom:1px solid #eee;">Amount Paid</td>
            <td style="padding:10px 0;text-align:right;font-weight:600;border-bottom:1px solid #eee;">₹${PLANS[plan].amount}</td></tr>
        <tr><td style="padding:10px 0;color:#666;border-bottom:1px solid #eee;">Started On</td>
            <td style="padding:10px 0;text-align:right;font-weight:600;border-bottom:1px solid #eee;">${fmt(now)}</td></tr>
        <tr><td style="padding:10px 0;color:#666;border-bottom:1px solid #eee;">Expires On</td>
            <td style="padding:10px 0;text-align:right;font-weight:600;border-bottom:1px solid #eee;">${fmt(endsAt)}</td></tr>
        <tr><td style="padding:10px 0;color:#666;">Transaction ID</td>
            <td style="padding:10px 0;text-align:right;font-family:monospace;font-size:12px;">${razorpay_payment_id}</td></tr>
      </table>
      <div style="background:#eef2ff;border-radius:10px;padding:16px;margin:16px 0;">
        <p style="margin:0 0 8px;font-weight:600;color:#4f46e5;">What's unlocked:</p>
        <ul style="margin:0;padding-left:20px;font-size:13px;line-height:1.7;color:#444;">
          <li>Unlimited AI study plans &amp; mock tests</li>
          <li>Personalized daily quizzes &amp; doubt solver</li>
          <li>Flashcards, weak-topic insights, full analytics</li>
          <li>Priority support</li>
        </ul>
      </div>
      <div style="text-align:center;margin:24px 0 8px;">
        <a href="https://studyplannerplus.lovable.app/premium/history"
           style="background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;display:inline-block;">
           View Premium History
        </a>
      </div>
      <p style="font-size:12px;color:#888;margin-top:24px;text-align:center;">
        Need help? Reply to this email or visit our contact page.<br/>
        Thank you for choosing StudyPlanner+.
      </p>
    </div>
  </div>
</body></html>`;

        const resendKey = Deno.env.get("RESEND_API_KEY");
        if (resendKey) {
          const r = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${resendKey}`,
            },
            body: JSON.stringify({
              from: "StudyPlanner+ <noreply@studyplannerplus.online>",
              to: [email],
              subject: `🎉 Premium Activated — ${planLabel}`,
              html,
            }),
          });
          if (!r.ok) {
            console.warn("Premium email send failed:", await r.text());
          }
        }
      }
    } catch (mailErr) {
      console.warn("Premium email skipped:", mailErr);
    }

    return new Response(JSON.stringify({ activated: true }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("verify-razorpay-payment error:", msg);
    return new Response(JSON.stringify({ activated: false, error: msg }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
