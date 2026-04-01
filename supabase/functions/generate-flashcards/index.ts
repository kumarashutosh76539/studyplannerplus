import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callAI(body: any): Promise<Response> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
  if (LOVABLE_API_KEY) {
    try {
      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (resp.ok) return resp;
      console.log("Lovable AI failed:", resp.status, "- falling back to Gemini");
    } catch (e) { console.log("Lovable AI error, fallback:", e); }
  }
  if (!GEMINI_API_KEY) throw new Error("No AI API key available");
  const geminiModel = body.model?.includes("flash") ? "gemini-2.5-flash" : "gemini-2.5-pro";
  const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${GEMINI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, model: geminiModel }),
  });
  if (!resp.ok) { const t = await resp.text(); console.error("Gemini error:", resp.status, t); throw new Error("AI failed"); }
  return resp;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { topic, subject, examName, medium } = await req.json();

    const langInstruction = medium === "hindi"
      ? "Generate ALL flashcards in Hindi (Devanagari script)."
      : "Generate ALL flashcards in English.";

    const response = await callAI({
      model: "google/gemini-3-flash-preview",
      messages: [
        {
          role: "system",
          content: `You are an expert study material creator for Indian competitive exams. Create concise, memorable flashcards. ${langInstruction}`
        },
        {
          role: "user",
          content: `Generate 12 flashcards for:
**Exam:** ${examName}
**Subject:** ${subject || "General"}
**Topic:** ${topic}

Requirements:
1. Each card should have a clear, concise FRONT (question/term/concept) and BACK (answer/definition/explanation)
2. Cover key facts, definitions, comparisons, important dates/numbers, and tricks to remember
3. Mix types: definition cards, fact cards, comparison cards, mnemonic cards
4. Keep answers concise (1-3 sentences max)
5. Include memory aids or mnemonics where helpful
${langInstruction}`
        }
      ],
      tools: [{
        type: "function",
        function: {
          name: "return_flashcards",
          description: "Return 12 flashcards",
          parameters: {
            type: "object",
            properties: {
              flashcards: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    front: { type: "string", description: "Question or concept on front of card" },
                    back: { type: "string", description: "Answer or explanation on back of card" },
                    category: { type: "string", enum: ["definition", "fact", "comparison", "mnemonic", "application"] }
                  },
                  required: ["front", "back", "category"],
                  additionalProperties: false
                }
              }
            },
            required: ["flashcards"],
            additionalProperties: false
          }
        }
      }],
      tool_choice: { type: "function", function: { name: "return_flashcards" } }
    });

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    let data;
    if (toolCall) {
      data = JSON.parse(toolCall.function.arguments);
    } else {
      const content = aiData.choices?.[0]?.message?.content || "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      data = jsonMatch ? JSON.parse(jsonMatch[0]) : { flashcards: [] };
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
