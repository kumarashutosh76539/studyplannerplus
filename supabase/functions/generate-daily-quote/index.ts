import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

import { AIProviderError, callAI as _callAI } from "../_shared/ai.ts";

const FUNCTION_NAME = "generate-daily-quote";
let CURRENT_USER_ID: string | null = null;
async function callAI(body: any): Promise<Response> {
  return _callAI(body, FUNCTION_NAME, CURRENT_USER_ID);
}

const FALLBACK_QUOTES = [
  {
    text: "Success is the sum of small efforts, repeated day in and day out.",
    author: "Robert Collier",
    text_hi: "सफलता रोज़ दोहराए गए छोटे प्रयासों का योग है।",
    author_hi: "रॉबर्ट कॉलियर",
  },
  {
    text: "The secret of getting ahead is getting started.",
    author: "Mark Twain",
    text_hi: "आगे बढ़ने का रहस्य है — शुरुआत करना।",
    author_hi: "मार्क ट्वेन",
  },
  {
    text: "Hard work beats talent when talent doesn't work hard.",
    author: "Tim Notke",
    text_hi: "जब प्रतिभा मेहनत नहीं करती, तब मेहनत प्रतिभा को हरा देती है।",
    author_hi: "टिम नोटके",
  },
  {
    text: "Discipline is the bridge between goals and accomplishment.",
    author: "Jim Rohn",
    text_hi: "अनुशासन लक्ष्यों और उपलब्धि के बीच का पुल है।",
    author_hi: "जिम रोहन",
  },
];

function getFallbackQuote(date: string) {
  const dayNumber = Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 86_400_000);
  return { ...FALLBACK_QUOTES[dayNumber % FALLBACK_QUOTES.length], quote_date: date };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const today = new Date().toISOString().split("T")[0];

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

    const aiResp = await callAI({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        {
          role: "system",
          content: "You generate ONE motivational quote for competitive-exam students, returned in BOTH English AND Hindi (the Hindi must be a faithful translation of the same quote — same meaning, same author). Return ONLY valid JSON: {\"text\":\"<english quote>\",\"author\":\"<author in english>\",\"text_hi\":\"<same quote in Hindi Devanagari>\",\"author_hi\":\"<author name in Hindi Devanagari>\"}. No markdown, no extra text. Each language field must be 100% in that script — NO mixing.",
        },
        {
          role: "user",
          content: `Generate a fresh motivational quote for ${today}. Make it inspiring for students studying hard for exams. Keep under 120 chars per language. Return both English and Hindi versions of the SAME quote.`,
        },
      ],
    });

    const aiData = await aiResp.json();
    let content = aiData.choices?.[0]?.message?.content || "";
    content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
    
    let quote: any;
    try {
      quote = JSON.parse(content);
    } catch {
      quote = { text: content, author: "Unknown" };
    }

    const { data: saved, error } = await supabase
      .from("daily_quotes")
      .insert({
        quote_date: today,
        text: quote.text || "Keep pushing forward!",
        author: quote.author || "Unknown",
        text_hi: quote.text_hi || null,
        author_hi: quote.author_hi || null,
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
    if (e instanceof AIProviderError) {
      console.warn("Daily quote AI unavailable; serving built-in fallback:", e.status);
      const today = new Date().toISOString().split("T")[0];
      return new Response(JSON.stringify(getFallbackQuote(today)), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
