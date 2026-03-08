import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { topic, subject, subtopics, medium } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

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

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Failed to generate study plan" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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
