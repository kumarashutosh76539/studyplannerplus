import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

function makeCacheKey(exam: string, topics: string[], subtopicsMap: any, medium: string): string {
  const topicStr = (topics || []).map(s => (s || "").trim().toLowerCase()).sort().join(",");
  const subKeys = Object.keys(subtopicsMap || {}).sort().map(k => `${k.toLowerCase()}:${((subtopicsMap[k] || []) as string[]).sort().join("+")}`).join(";");
  return `study_material:${(exam || "").trim().toLowerCase()}|${topicStr}|${subKeys}|${(medium || "").trim().toLowerCase()}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { topics, subjects, subtopicsMap, medium, examName } = await req.json();
    const lang = medium === "hindi" ? "Hindi (Devanagari script)" : "English";

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // --- Cache check ---
    const cacheKey = makeCacheKey(examName, topics, subtopicsMap, medium);
    const { data: cached } = await supabase
      .from("ai_content_cache")
      .select("id, content")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (cached) {
      console.log("Cache HIT for study_material:", cacheKey);
      // Return cached content as a fake SSE stream so the client can parse it the same way
      const text = cached.content as any;
      const sseData = `data: ${JSON.stringify({ choices: [{ delta: { content: typeof text === "string" ? text : JSON.stringify(text) } }] })}\n\ndata: [DONE]\n\n`;
      return new Response(sseData, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }
    console.log("Cache MISS for study_material:", cacheKey);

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

    // For study material, we need to buffer the stream to cache it
    const response = await callAI({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    // Buffer the entire stream, cache it, then return as stream
    const reader = response.body!.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }

    const fullBody = new Uint8Array(chunks.reduce((acc, c) => acc + c.length, 0));
    let offset = 0;
    for (const chunk of chunks) {
      fullBody.set(chunk, offset);
      offset += chunk.length;
    }

    // Extract text content from SSE for caching
    const bodyText = new TextDecoder().decode(fullBody);
    let fullContent = "";
    for (const line of bodyText.split("\n")) {
      if (line.startsWith("data: ") && line !== "data: [DONE]") {
        try {
          const parsed = JSON.parse(line.slice(6));
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) fullContent += delta;
        } catch {}
      }
    }

    // Store in cache
    if (fullContent.length > 100) {
      const { error: cacheErr } = await supabase.from("ai_content_cache").upsert({
        cache_key: cacheKey,
        content_type: "study_material",
        exam_name: examName || "",
        topic: (topics || []).join(", "),
        medium: medium || "english",
        content: fullContent,
      }, { onConflict: "cache_key" });
      if (cacheErr) console.error("Cache store error:", cacheErr);
    }

    return new Response(fullBody, {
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
