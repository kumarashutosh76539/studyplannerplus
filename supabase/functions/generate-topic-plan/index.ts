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
    const { topic, subject, subtopics, medium } = await req.json();
    const lang = medium === "hindi" ? "Hindi" : "English";
    const subtopicList = subtopics?.length ? `\nSubtopics to cover:\n${subtopics.map((s: string) => `- ${s}`).join("\n")}` : "";

    const systemPrompt = `You are an expert study coach for Indian competitive exams. Be extremely concise and direct — no filler, no generic advice. Always respond in ${lang}. Use markdown with headers and bullet points. NEVER use markdown tables. Every point must be specific and actionable.`;

    const userPrompt = `Give a focused, concise study plan for:

**Topic:** ${topic}
**Subject:** ${subject || "General"}
${subtopicList}

Cover ONLY these sections (keep each section to 3-5 bullet points max):

## 📖 Key Concepts & Approach
- Most important concepts to master (be specific)
- Common mistakes students make

## 📚 Where to Study (Official Sources Only)
> **IMPORTANT**: List ONLY official, trusted, and well-known sources. Format each source inside a blockquote (>) so it stands out visually.

Recommend from these categories ONLY:
> - **NCERT Books**: Specific chapter and class number
> - **Official govt websites**: e.g. egyankosh.ac.in, swayam.gov.in
> - **Trusted authors**: Standard textbook authors for this subject (e.g. Laxmikanth for Polity, Spectrum for History)
> - **Free platforms**: Khan Academy, DIKSHA app, NPTEL
> - **YouTube**: Only verified/official channels with 100K+ subscribers

Do NOT recommend random blogs, unknown websites, or paid courses.

## ✍️ Practice Strategy
- Specific question types to practice
- Previous year question tips

## 🔄 Quick Revision Method
- Flashcard/mnemonic tips specific to this topic
- Spaced repetition: when to revise

## ⏱️ Time Allocation
- How to split study time across subtopics (use bullet points, no tables)

## 💡 Exam Tips
- Memory tricks and mnemonics specific to this topic
- Common traps in exams

Be sharp and specific. No generic motivational advice. No "consistency is key" type filler.`;

    const response = await callAI({
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("generate-topic-plan error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
