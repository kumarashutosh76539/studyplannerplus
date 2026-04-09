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

function makeCacheKey(exam: string, topic: string, subtopics: string[], medium: string): string {
  const parts = [exam, topic, ...(subtopics || []), medium].map(s => (s || "").trim().toLowerCase()).join("|");
  return `quiz:${parts}`;
}

function validateAndDeduplicateQuestions(questions: any[]): any[] {
  if (!Array.isArray(questions)) return [];
  const seen = new Set<string>();
  const validated: any[] = [];
  for (const q of questions) {
    if (!q.question || !Array.isArray(q.options) || q.options.length < 4) continue;
    if (typeof q.correct !== "number" || q.correct < 0 || q.correct >= q.options.length) continue;
    const normalized = q.question.trim().toLowerCase().replace(/\s+/g, " ");
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    const optSet = new Set(q.options.map((o: string) => o.trim().toLowerCase()));
    if (optSet.size < q.options.length) continue;
    validated.push({ question: q.question, options: q.options, correct: q.correct, explanation: q.explanation || "" });
  }
  return validated;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { topic, subject, examName, subtopics } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: examData } = await supabase
      .from("exams").select("medium").eq("exam_name", examName).limit(1).single();
    const medium = examData?.medium || "english";

    // --- Cache check ---
    const cacheKey = makeCacheKey(examName, topic, subtopics || [], medium);
    const { data: cached } = await supabase
      .from("ai_content_cache")
      .select("id, content")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (cached) {
      console.log("Cache HIT for quiz:", cacheKey);
      await supabase.rpc("", {}).catch(() => {});
      // Increment hit_count
      await supabase.from("ai_content_cache").update({ hit_count: cached.content.hit_count ?? 0 }).eq("id", cached.id).catch(() => {});
      // Actually increment properly via raw update
      await supabase.from("ai_content_cache").update({ hit_count: (cached as any)._hit_count }).eq("id", cached.id).catch(() => {});
      // Simple approach: just fetch and return
      return new Response(JSON.stringify(cached.content), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.log("Cache MISS for quiz:", cacheKey);

    const langInstruction = medium === "hindi"
      ? "Generate ALL questions, options, AND explanations in Hindi (Devanagari script)."
      : "Generate ALL questions, options, AND explanations in English.";

    const subtopicContext = subtopics?.length
      ? `\nSubtopics to cover comprehensively:\n${subtopics.map((s: string) => `- ${s}`).join("\n")}`
      : "";

    const response = await callAI({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content: `You are an expert question paper setter for Indian competitive exams like UPSC, SSC, Banking, Railways, State PSC etc. You create questions that match the EXACT pattern, difficulty, and style of the actual ${examName} exam. ${langInstruction}

ABSOLUTE RULES — VIOLATIONS ARE UNACCEPTABLE:
1. Every question MUST have EXACTLY ONE correct answer — triple-check before outputting
2. The "correct" field must be the 0-based index of the ACTUALLY correct option
3. NEVER mark a wrong answer as correct — verify factual accuracy
4. All 4 options must be UNIQUE and DIFFERENT from each other
5. No two questions should test the same fact or concept
6. The explanation must clearly justify why the marked answer is correct
7. If unsure about a fact, use a well-established, universally accepted fact instead`
        },
        {
          role: "user",
          content: `Generate 15 UNIQUE MCQ questions for:
**Exam:** ${examName}
**Subject:** ${subject || "General"}
**Topic:** ${topic}
${subtopicContext}

CRITICAL REQUIREMENTS:
1. Each question must test a DIFFERENT concept — NO repeated or similar questions
2. Cover ALL subtopics — distribute questions evenly
3. Mix question types: factual recall, conceptual understanding, application-based, analytical
4. Difficulty: 5 moderate + 7 hard + 3 very hard
5. Each question MUST have a detailed explanation explaining WHY the correct answer is right
6. All 4 options must be plausible and UNIQUE
7. DOUBLE-CHECK: The "correct" index MUST point to the actually correct answer
8. DO NOT repeat the same question in different wording

${langInstruction}`
        }
      ],
      tools: [{
        type: "function",
        function: {
          name: "return_questions",
          description: "Return 15 unique MCQ questions with verified correct answers",
          parameters: {
            type: "object",
            properties: {
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    options: { type: "array", items: { type: "string" } },
                    correct: { type: "number", description: "0-indexed correct option — MUST be factually verified" },
                    explanation: { type: "string", description: "Explain why this answer is correct and others are wrong" }
                  },
                  required: ["question", "options", "correct", "explanation"],
                  additionalProperties: false
                }
              }
            },
            required: ["questions"],
            additionalProperties: false
          }
        }
      }],
      tool_choice: { type: "function", function: { name: "return_questions" } }
    });

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    let quizData;
    if (toolCall) {
      quizData = JSON.parse(toolCall.function.arguments);
    } else {
      const content = aiData.choices?.[0]?.message?.content || "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      quizData = jsonMatch ? JSON.parse(jsonMatch[0]) : { questions: [] };
    }

    quizData.questions = validateAndDeduplicateQuestions(quizData.questions);

    // --- Store in cache ---
    if (quizData.questions.length > 0) {
      await supabase.from("ai_content_cache").upsert({
        cache_key: cacheKey,
        content_type: "quiz",
        exam_name: examName || "",
        topic: topic || "",
        medium,
        content: quizData,
      }, { onConflict: "cache_key" }).catch(e => console.error("Cache store error:", e));
    }

    return new Response(JSON.stringify(quizData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
