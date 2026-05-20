import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

import { callAI as _callAI } from "../_shared/ai.ts";

const FUNCTION_NAME = "doubt-solver";
let CURRENT_USER_ID: string | null = null;
async function callAI(body: any): Promise<Response> {
  return _callAI(body, FUNCTION_NAME, CURRENT_USER_ID);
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
- For ALL mathematical content (equations, fractions, roots, exponents, integrals, summations, Greek letters, etc.) ALWAYS use LaTeX delimited with $...$ for inline and $$...$$ for block math. Examples: $\\sqrt{x+1}$, $x^{2}+2x+1$, $\\frac{a}{b}$, $\\int_0^1 x\\,dx$. NEVER write math as plain text like sqrt(x) or x^2 or √x.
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
