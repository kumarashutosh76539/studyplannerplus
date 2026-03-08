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

    const systemPrompt = `You are an expert study coach for Indian competitive exams. You create detailed, actionable study plans for specific topics. Always respond in ${lang}. Use markdown formatting with headers, bullet points, and numbered lists. IMPORTANT: Never use markdown tables. For time allocation, schedules, or any structured data, always use bullet points or numbered lists instead of tables.`;

    const userPrompt = `Create a comprehensive study plan for the following topic:

**Topic:** ${topic}
**Subject:** ${subject || "General"}
${subtopicList}

Please provide a detailed plan covering:

## 📖 How to Study This Topic
- Step-by-step approach to understanding the topic
- Key concepts to focus on
- Common mistakes to avoid

## 📚 Best Resources to Learn From
- Recommended books (specific to Indian exams)
- Free YouTube channels/videos
- Websites and online resources
- Apps that can help

## ✍️ How to Practice
- Types of questions to expect
- Practice strategies
- Sample question patterns
- Previous year question tips

## 🔄 How to Revise Effectively
- Quick revision techniques
- Flashcard/note-making tips
- Spaced repetition schedule
- Last-minute revision strategy

## ⏱️ Suggested Time Allocation
- How much time to spend on each section
- Priority order of subtopics

## 💡 Pro Tips
- Exam-specific strategies
- Memory tricks and mnemonics
- Common traps in exams

Keep the plan practical, specific, and actionable. Focus on what works for competitive exam preparation.`;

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
