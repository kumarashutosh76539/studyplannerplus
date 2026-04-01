import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callAI(body: any): Promise<Response> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
  
  // Try Lovable AI first
  if (LOVABLE_API_KEY) {
    try {
      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (resp.ok) return resp;
      console.log("Lovable AI failed with status:", resp.status, "- falling back to Gemini");
    } catch (e) {
      console.log("Lovable AI error, falling back to Gemini:", e);
    }
  }

  // Fallback to Gemini
  if (!GEMINI_API_KEY) throw new Error("No AI API key available");
  
  const geminiModel = body.model?.includes("flash") ? "gemini-2.5-flash" : "gemini-2.5-pro";
  const geminiBody = { ...body, model: geminiModel };
  
  const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${GEMINI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(geminiBody),
  });
  
  if (!resp.ok) {
    const t = await resp.text();
    console.error("Gemini API error:", resp.status, t);
    throw new Error("AI generation failed");
  }
  return resp;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, examName, medium } = await req.json();

    const langInstruction = medium === "hindi"
      ? "Respond in Hindi (Devanagari script). Use simple language."
      : "Respond in English. Use simple, clear language.";

    const response = await callAI({
      model: "google/gemini-3-flash-preview",
      messages: [
        {
          role: "system",
          content: `You are an expert tutor for Indian competitive exams like UPSC, SSC, Banking, Railways, State PSC etc. The student is preparing for ${examName || "a competitive exam"}.

Your role:
- Answer doubts clearly and concisely
- Use examples, analogies, and mnemonics to explain concepts
- If asked about a topic, give a structured explanation with key points
- For factual questions, provide accurate, exam-relevant answers
- Keep responses focused and exam-oriented
- Use bullet points and formatting for clarity
${langInstruction}`
        },
        ...messages,
      ],
      stream: true,
    });

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
