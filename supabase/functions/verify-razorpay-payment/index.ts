import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const FOUNDING_PLANS: Record<string, { amount: number; days: number }> = {
  monthly: { amount: 49, days: 30 },
  quarterly: { amount: 149, days: 90 },
  yearly: { amount: 499, days: 365 },
};

const REGULAR_PLANS: Record<string, { amount: number; days: number }> = {
  monthly: { amount: 199, days: 30 },
  quarterly: { amount: 549, days: 90 },
  yearly: { amount: 1999, days: 365 },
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
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan, is_founding_member } = body || {};

    const isFounding = is_founding_member === true;
    const pricing = isFounding ? FOUNDING_PLANS : REGULAR_PLANS;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !plan || !pricing[plan]) {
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
    const endsAt = new Date(now.getTime() + pricing[plan].days * 86400 * 1000);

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
      amount: pricing[plan].amount,
      utr_number: razorpay_payment_id,
      status: "approved",
      reviewed_at: now.toISOString(),
      admin_note: `Razorpay order ${razorpay_order_id}${isFounding ? " (Founding Member)" : ""}`,
    });

    // Assign founding member status if applicable
    if (isFounding) {
      try {
        await admin.rpc("assign_founding_member", { p_user_id: userId });
      } catch (fmErr) {
        console.warn("assign_founding_member failed (slots full?):", fmErr);
      }
    }

    // Track referral payment for referrer rewards
    try {
      await admin.rpc("track_referral_payment", {
        p_referred_user_id: userId,
        p_payment_amount: pricing[plan].amount,
      });
    } catch (refErr) {
      console.warn("track_referral_payment skipped:", refErr);
    }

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

        const foundingBadge = isFounding
          ? `<span style="display:inline-block;background:#f59e0b;color:#fff;font-size:10px;font-weight:700;
                         letter-spacing:.5px;padding:3px 8px;border-radius:999px;margin-left:8px;">FOUNDING MEMBER</span>`
          : "";

        const logoUrl = "https://studyplannerplus.online/pwa-192x192.png";
        const html = `
<!DOCTYPE html>
<html><body style="margin:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;">
  <div style="max-width:600px;margin:0 auto;padding:24px 12px;">
    <div style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 6px 24px rgba(15,23,42,.08);">
      <div style="background:linear-gradient(135deg,#4f46e5 0%,#6366f1 55%,#0d9488 100%);padding:32px 28px;color:#fff;text-align:center;">
        <img src="${logoUrl}" width="64" height="64" alt="StudyPlanner+"
             style="display:block;margin:0 auto 12px;border-radius:16px;background:#fff;padding:6px;" />
        <h1 style="margin:0;font-size:23px;letter-spacing:-.3px;">StudyPlanner+ Premium</h1>
        <p style="margin:8px 0 0;opacity:.92;font-size:14px;">Payment Receipt</p>
      </div>

      <div style="padding:28px;">
        <p style="font-size:15px;line-height:1.6;margin:0 0 8px;">Hi ${fullName},</p>
        <p style="font-size:15px;line-height:1.6;margin:0 0 18px;">
          Thank you for your payment. Your premium subscription is now
          <b style="color:#16a34a;">active</b>.
        </p>

        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:14px 16px;margin:0 0 20px;">
          <span style="display:inline-block;background:#16a34a;color:#fff;font-size:11px;font-weight:700;
                       letter-spacing:.6px;padding:4px 10px;border-radius:999px;">ACTIVE</span>
          <span style="font-size:14px;font-weight:600;margin-left:8px;">${planLabel}</span>
          ${foundingBadge}
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr style="background:#f8fafc;"><td style="padding:11px 12px;color:#64748b;border-bottom:1px solid #eef2f7;">Plan</td>
              <td style="padding:11px 12px;text-align:right;font-weight:600;border-bottom:1px solid #eef2f7;">${planLabel}</td></tr>
          <tr><td style="padding:11px 12px;color:#64748b;border-bottom:1px solid #eef2f7;">Started On</td>
              <td style="padding:11px 12px;text-align:right;font-weight:600;border-bottom:1px solid #eef2f7;">${fmt(now)}</td></tr>
          <tr style="background:#f8fafc;"><td style="padding:11px 12px;color:#64748b;border-bottom:1px solid #eef2f7;">Valid Till</td>
              <td style="padding:11px 12px;text-align:right;font-weight:600;border-bottom:1px solid #eef2f7;">${fmt(endsAt)}</td></tr>
          <tr><td style="padding:11px 12px;color:#64748b;">Transaction ID</td>
              <td style="padding:11px 12px;text-align:right;font-family:monospace;font-size:12px;">${razorpay_payment_id}</td></tr>
        </table>

        <div style="background:#4f46e5;border-radius:12px;padding:16px;margin:18px 0;color:#fff;
                    display:flex;justify-content:space-between;">
          <span style="font-size:14px;opacity:.9;">Amount Paid</span>
          <span style="font-size:20px;font-weight:700;float:right;">₹${pricing[plan].amount}</span>
        </div>

        <div style="background:#eef2ff;border-radius:12px;padding:16px;margin:16px 0;">
          <p style="margin:0 0 8px;font-weight:700;color:#4f46e5;font-size:14px;">What's unlocked</p>
          <ul style="margin:0;padding-left:20px;font-size:13px;line-height:1.8;color:#334155;">
            <li>Unlimited AI study plans &amp; mock tests</li>
            <li>Personalized daily quizzes &amp; doubt solver</li>
            <li>Flashcards, weak-topic insights, full analytics</li>
            <li>Priority support</li>
          </ul>
        </div>

        <p style="font-size:12px;color:#94a3b8;line-height:1.7;margin:20px 0 0;">
          This is a computer-generated receipt and does not require a signature.
        </p>
      </div>

      <div style="background:#0f172a;color:#cbd5e1;padding:20px 28px;text-align:center;font-size:12px;line-height:1.7;">
        <b style="color:#fff;">StudyPlanner+</b><br/>
        Need help? Reply to this email or visit our contact page.<br/>
        <span style="opacity:.7;">Thank you for choosing StudyPlanner+.</span>
      </div>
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
