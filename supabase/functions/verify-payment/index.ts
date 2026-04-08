import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const PLAN_DAYS: Record<string, number> = {
  monthly: 30,
  quarterly: 90,
  yearly: 365,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    
    const supabaseAnon = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );
    const { data: userData } = await supabaseAnon.auth.getUser(token);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated");

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    // Find the latest completed checkout session for this user
    const sessions = await stripe.checkout.sessions.list({
      limit: 5,
    });

    let matchedSession: Stripe.Checkout.Session | null = null;
    for (const session of sessions.data) {
      if (
        session.metadata?.user_id === user.id &&
        session.payment_status === "paid"
      ) {
        matchedSession = session;
        break;
      }
    }

    if (!matchedSession) {
      return new Response(JSON.stringify({ activated: false, message: "No completed payment found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const plan = matchedSession.metadata?.plan || "monthly";
    const days = PLAN_DAYS[plan] || 30;
    const now = new Date();
    const endsAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    // Check if already activated for this session
    const { data: existingSub } = await supabaseClient
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingSub?.status === "active" && existingSub?.payment_id === matchedSession.id) {
      return new Response(JSON.stringify({ activated: true, already: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Activate subscription
    if (existingSub) {
      await supabaseClient
        .from("subscriptions")
        .update({
          status: "active",
          plan: plan,
          starts_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
          payment_id: matchedSession.id,
          updated_at: now.toISOString(),
        })
        .eq("id", existingSub.id);
    } else {
      await supabaseClient
        .from("subscriptions")
        .insert({
          user_id: user.id,
          status: "active",
          plan: plan,
          starts_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
          payment_id: matchedSession.id,
        });
    }

    return new Response(JSON.stringify({ activated: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: msg }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
