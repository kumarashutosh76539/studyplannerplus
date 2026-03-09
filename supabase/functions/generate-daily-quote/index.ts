import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const today = new Date().toISOString().split("T")[0];

    // Check if we already have today's quote
    const { data: existing } = await supabase
      .from("daily_quotes")
      .select("*")
      .eq("quote_date", today)
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify(existing), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate new quote via AI
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: "You generate one unique, powerful motivational quote for students preparing for competitive exams. CRITICAL LANGUAGE RULE: Each quote MUST be in ONE language only. Either write the ENTIRE quote in English OR write the ENTIRE quote in Hindi (Devanagari script). ABSOLUTELY NO mixing of languages - no Hinglish, no English words in Hindi quotes, no Hindi words in English quotes. If you choose Hindi, every single word must be in Devanagari script. If you choose English, every single word must be in English. Return ONLY valid JSON: {\"text\": \"...\", \"author\": \"...\"}. No markdown, no extra text.",
          },
          {
            role: "user",
            content: `Generate a fresh motivational quote for ${today}. Make it inspiring for students studying hard for exams. IMPORTANT: Pick ONE language - either 100% English or 100% Hindi (Devanagari). NEVER mix languages. Keep it concise (under 120 chars).`,
          },
        ],
      }),
    });

    if (!aiResp.ok) {
      const errText = await aiResp.text();
      console.error("AI error:", aiResp.status, errText);
      throw new Error("AI generation failed");
    }

    const aiData = await aiResp.json();
    let content = aiData.choices?.[0]?.message?.content || "";
    
    // Clean up markdown code blocks if present
    content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
    
    let quote;
    try {
      quote = JSON.parse(content);
    } catch {
      quote = { text: content, author: "Unknown" };
    }

    // Save to DB
    const { data: saved, error } = await supabase
      .from("daily_quotes")
      .insert({
        quote_date: today,
        text: quote.text || "Keep pushing forward!",
        author: quote.author || "Unknown",
      })
      .select()
      .single();

    if (error) {
      console.error("DB error:", error);
      throw error;
    }

    return new Response(JSON.stringify(saved), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
