import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Founding Member pricing (₹49/149/499)
const FOUNDING_PLANS: Record<string, { amount: number; days: number }> = {
  monthly: { amount: 49, days: 30 },
  quarterly: { amount: 149, days: 90 },
  yearly: { amount: 499, days: 365 },
};

// Regular pricing (₹199/549/1999) - for users after 500 slots
const REGULAR_PLANS: Record<string, { amount: number; days: number }> = {
  monthly: { amount: 199, days: 30 },
  quarterly: { amount: 549, days: 90 },
  yearly: { amount: 1999, days: 365 },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const body = await req.json().catch(() => ({}));
    const plan = body?.plan as string;
    const isFoundingMember = body?.is_founding_member === true;

    if (!plan || (!FOUNDING_PLANS[plan] && !REGULAR_PLANS[plan])) {
      return new Response(JSON.stringify({ error: "Invalid plan" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if founding member slots are still available
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    let shouldUseFoundingPrice = isFoundingMember;
    if (isFoundingMember) {
      // Verify slot availability
      const { data: progressData } = await admin.rpc("get_founding_member_progress");
      const paidCount = progressData?.paid_users_count ?? 0;
      if (paidCount >= 500) {
        // Slots full - use regular pricing
        shouldUseFoundingPrice = false;
      }
    }

    const pricing = shouldUseFoundingPrice ? FOUNDING_PLANS : REGULAR_PLANS;
    const amountPaise = pricing[plan].amount * 100;

    const keyId = Deno.env.get("RAZORPAY_KEY_ID")!;
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const auth = btoa(`${keyId}:${keySecret}`);
    const receipt = `r_${userId.slice(0, 8)}_${Date.now()}`.slice(0, 40);

    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt,
        notes: { user_id: userId, plan, is_founding_member: shouldUseFoundingPrice ? "true" : "false" },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok) {
      console.error("Razorpay order error:", rzpData);
      return new Response(JSON.stringify({ error: rzpData?.error?.description || "Razorpay order failed" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      order_id: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency,
      key_id: keyId,
      is_founding_member: shouldUseFoundingPrice,
    }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("create-razorpay-order error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
