import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { topics, subjects, subtopicsMap, medium, examName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const lang = medium === "hindi" ? "Hindi (Devanagari script)" : "English";

    const topicDetails = (topics as string[]).map((topic: string, i: number) => {
      const subject = subjects?.[i] || "General";
      const subtopics = subtopicsMap?.[topic] || [];
      const subtopicStr = subtopics.length > 0 ? `\n   Subtopics: ${subtopics.join(", ")}` : "";
      return `${i + 1}. **${topic}** (${subject})${subtopicStr}`;
    }).join("\n");

    const systemPrompt = `You are a top-tier academic content creator for Indian competitive exams. You create comprehensive, authoritative study material that covers everything a student needs to learn and revise a topic. Write in ${lang}. Use clear markdown formatting with headers (##, ###, ####), bullet points, numbered lists, bold key terms, blockquotes for important facts, and markdown tables where comparison or structured data is needed. Be thorough but organized.`;

    const userPrompt = `Create DETAILED and COMPREHENSIVE study material for exam: ${examName || "Competitive Exam"}

Topics to cover today:
${topicDetails}

For EACH topic, create a complete study guide with these sections:

## 📖 [Topic Name]

### 🎯 Key Concepts
- Define and explain ALL important concepts
- Use simple language with examples
- Highlight definitions that are frequently asked in exams

### 📝 Important Facts & Data
- List all important facts, dates, figures, formulas
- Include any constitutional articles, acts, or provisions if applicable
- Use bold for key terms

### 🔗 Connections & Applications  
- How this topic connects to other topics
- Real-world applications and current affairs links
- Previous year question patterns

### 💡 Memory Tricks & Mnemonics
- Create specific mnemonics for this topic
- Shortcut formulas or tricks
- Easy ways to remember complex information

### ⚠️ Common Mistakes & Traps
- Frequently confused concepts
- Common errors students make in exams
- Tricky question patterns to watch out for

### ✅ Quick Revision Points
- Bullet-point summary of the most important facts
- One-liners for last-minute revision

---

Be thorough, precise, and exam-oriented. Cover the topic as deeply as a standard textbook would, but in a concise, student-friendly format. Include specific examples, numbers, and facts — not vague generalizations.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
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
      return new Response(JSON.stringify({ error: "Failed to generate study material" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("generate-study-material error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
