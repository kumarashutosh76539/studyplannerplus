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

function makeCacheKey(exam: string, topics: string[], subjects: string[], medium: string): string {
  const topicStr = (topics || []).map(s => (s || "").trim().toLowerCase()).sort().join(",");
  const subStr = (subjects || []).map(s => (s || "").trim().toLowerCase()).sort().join(",");
  return `mock_test:${(exam || "").trim().toLowerCase()}|${subStr}|${topicStr}|${(medium || "").trim().toLowerCase()}`;
}

function tokenize(s: string): Set<string> {
  return new Set(
    (s || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(w => w.length > 2)
  );
}
function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

function shuffleOptions(q: any): any {
  if (!q || !Array.isArray(q.options)) return q;
  // Keep "None of the above" pinned at last position if present
  const lastOpt = (q.options[q.options.length - 1] || "").toLowerCase();
  const pinLast = lastOpt.includes("none of the above") || lastOpt.includes("इनमें से कोई नहीं");
  const movableCount = pinLast ? q.options.length - 1 : q.options.length;
  const indices = Array.from({ length: movableCount }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  if (pinLast) indices.push(q.options.length - 1);
  const newOptions = indices.map((i) => q.options[i]);
  const newCorrect = indices.indexOf(q.correct);
  if (newCorrect === -1) return q;
  return { ...q, options: newOptions, correct: newCorrect };
}

function validateAndDeduplicateQuestions(questions: any[], expectedOptions = 5): any[] {
  if (!Array.isArray(questions)) return [];
  const validated: any[] = [];
  const tokenSets: Set<string>[] = [];
  for (const q of questions) {
    if (!q.question || !Array.isArray(q.options) || q.options.length !== expectedOptions) continue;
    if (typeof q.correct !== "number" || q.correct < 0 || q.correct >= q.options.length) continue;
    if (q.options.some((o: string) => !o || !o.trim())) continue;
    const optSet = new Set(q.options.map((o: string) => o.trim().toLowerCase()));
    if (optSet.size < q.options.length) continue;
    const tks = tokenize(q.question);
    let dup = false;
    for (const prev of tokenSets) {
      if (jaccard(tks, prev) > 0.6) { dup = true; break; }
    }
    if (dup) continue;
    tokenSets.push(tks);
    validated.push({
      question: q.question.trim(),
      options: q.options.map((o: string) => o.trim()),
      correct: q.correct,
      explanation: (q.explanation || "").trim(),
      topic: q.topic || "",
    });
  }
  return validated;
}

function normalizeText(s: string): string {
  return (s || "").toLowerCase().replace(/\s+/g, " ").replace(/[^\p{L}\p{N}\s]/gu, "").trim();
}

function findOptionIndexByText(options: string[], text: string): number {
  const target = normalizeText(text);
  if (!target) return -1;
  for (let i = 0; i < options.length; i++) {
    if (normalizeText(options[i]) === target) return i;
  }
  for (let i = 0; i < options.length; i++) {
    const opt = normalizeText(options[i]);
    if (opt && (opt.includes(target) || target.includes(opt))) return i;
  }
  return -1;
}

async function verifyAnswers(questions: any[], langInstruction: string): Promise<any[]> {
  if (!questions.length) return questions;
  const payload = questions.map((q, i) => ({ id: i, question: q.question, options: q.options }));
  try {
    const resp = await callAI({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: `You are a strict fact-checker for MCQ exam questions. ${langInstruction} For EACH question, identify the SINGLE factually correct option and return its EXACT TEXT (copy verbatim from the options array, including "None of the above" if that is the correct one). If NO option is correct, return correct_text="NONE". NEVER return position letters like A/B/C/D.` },
        { role: "user", content: `Verify the correct answer for each MCQ:\n${JSON.stringify(payload)}` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "return_verified_answers",
          description: "Return verified correct option text per question",
          parameters: {
            type: "object",
            properties: {
              answers: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "number" },
                    correct_text: { type: "string", description: "Verbatim text of the correct option, or 'NONE'" },
                  },
                  required: ["id", "correct_text"],
                  additionalProperties: false,
                },
              },
            },
            required: ["answers"],
            additionalProperties: false,
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "return_verified_answers" } },
    });
    const data = await resp.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) return questions;
    const parsed = JSON.parse(toolCall.function.arguments);
    const map = new Map<number, string>();
    for (const a of parsed.answers || []) map.set(a.id, a.correct_text);
    const out: any[] = [];
    for (let i = 0; i < questions.length; i++) {
      const txt = map.get(i);
      if (txt === undefined) { out.push(questions[i]); continue; }
      if (!txt || txt.trim().toUpperCase() === "NONE") continue;
      const idx = findOptionIndexByText(questions[i].options, txt);
      if (idx === -1) { out.push(questions[i]); continue; }
      out.push({ ...questions[i], correct: idx });
    }
    return out;
  } catch (e) {
    console.error("verifyAnswers error:", e);
    return questions;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { topics, subjects, examName } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: examData } = await supabase
      .from("exams").select("medium").eq("exam_name", examName).limit(1).single();
    const medium = examData?.medium || "english";

    // --- Cache check ---
    const cacheKey = makeCacheKey(examName, topics, subjects, medium);
    const { data: cached } = await supabase
      .from("ai_content_cache")
      .select("id, content")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (cached) {
      console.log("Cache HIT for mock_test:", cacheKey);
      return new Response(JSON.stringify(cached.content), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.log("Cache MISS for mock_test:", cacheKey);

    const langInstruction = medium === "hindi"
      ? "Generate ALL questions, options, AND explanations in Hindi (Devanagari script)."
      : "Generate ALL questions, options, AND explanations in English.";

    const topicList = topics.map((t: string, i: number) => `${i + 1}. ${t} (${subjects[i] || "General"})`).join("\n");

    const TARGET = 30;
    const MAX_ROUNDS = 3;

    async function generateBatch(needed: number, exclude: string[]): Promise<any[]> {
      const exclusionBlock = exclude.length
        ? `\n\nDO NOT repeat or paraphrase any of these already-generated questions:\n${exclude.slice(0, 40).map((q, i) => `${i + 1}. ${q}`).join("\n")}`
        : "";
      const response = await callAI({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert question paper setter for Indian competitive exams — specifically SSC CGL, SSC CHSL, Railway RRB NTPC, RRB Group D, and similar government exams. ${langInstruction}

ABSOLUTE RULES — VIOLATIONS ARE UNACCEPTABLE:
1. Every question MUST have EXACTLY ONE factually correct answer — triple-check
2. The "correct" field must be the 0-based index of the ACTUALLY correct option
3. NEVER mark a wrong answer as correct — if unsure, use well-established facts only
4. All 5 options must be UNIQUE and DIFFERENT from each other
5. No two questions should test the same fact, concept, or be paraphrases of each other
6. The 5th option should be "None of the above"
7. Distribute correct answers randomly across indices
8. Return EXACTLY the requested number of questions — count them before responding
9. DIFFICULTY: HARD level — match the actual difficulty of ${examName}. Include multi-step reasoning, tricky calculations, conceptual application, and confusing distractors. AVOID easy textbook-definition questions.
10. ANSWER DISTRIBUTION: Spread correct answers RANDOMLY across positions A/B/C/D — never bias toward option A. Aim for roughly even distribution.
11. EXPLANATION RULE: In the explanation, refer to the correct answer by its CONTENT/VALUE only (e.g. "The correct answer is 1947 because..."). NEVER use position letters like "Option A" or "(A)" — positions change after shuffling.
12. TABLES: When a question naturally needs tabular data (comparison, matching, dates, data sets, statement-reason, time-distance, etc.), INCLUDE a clean GitHub-Flavored Markdown table inside the question text. Use | column | column | syntax with a header separator row. Keep tables compact (max 5 columns, 6 rows) to render cleanly on mobile.`
          },
          {
            role: "user",
            content: `Generate EXACTLY ${needed} UNIQUE MCQ questions for a MOCK TEST.

**Exam Pattern:** ${examName}
**Today's Topics:**
${topicList}

REQUIREMENTS:
1. Return EXACTLY ${needed} questions — count them before responding
2. Each question MUST have exactly 5 options, 5th being "None of the above"
3. Mix difficulty: easy/medium/hard
4. Each question MUST have a detailed explanation (2-3 sentences)
5. Each question must test a DIFFERENT concept — NO similar/repeated/paraphrased questions
6. EVERY "correct" index MUST point to the actually correct answer — verify each${exclusionBlock}

${langInstruction}`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "return_mock_test",
            description: `Return exactly ${needed} unique MCQ questions with verified correct answers`,
            parameters: {
              type: "object",
              properties: {
                questions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      question: { type: "string" },
                      options: { type: "array", items: { type: "string" }, minItems: 5, maxItems: 5 },
                      correct: { type: "number" },
                      explanation: { type: "string" },
                      topic: { type: "string" }
                    },
                    required: ["question", "options", "correct", "explanation", "topic"],
                    additionalProperties: false
                  }
                }
              },
              required: ["questions"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "return_mock_test" } }
      });

      const aiData = await response.json();
      const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
      let parsed: any;
      if (toolCall) parsed = JSON.parse(toolCall.function.arguments);
      else {
        const content = aiData.choices?.[0]?.message?.content || "{}";
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { questions: [] };
      }
      return parsed.questions || [];
    }

    let collected: any[] = [];
    for (let round = 0; round < MAX_ROUNDS && collected.length < TARGET; round++) {
      const need = TARGET - collected.length;
      const raw = await generateBatch(need + 5, collected.map((q: any) => q.question));
      const merged = validateAndDeduplicateQuestions([...collected, ...raw], 5);
      collected = merged.slice(0, TARGET);
    }

    collected = await verifyAnswers(collected, langInstruction);
    collected = collected.slice(0, TARGET);
    // Shuffle options to remove bias toward option A (keeps "None of the above" last)
    collected = collected.map(shuffleOptions);

    const quizData = { questions: collected };

    if (quizData.questions.length >= TARGET) {
      const { error: cacheErr } = await supabase.from("ai_content_cache").upsert({
        cache_key: cacheKey,
        content_type: "mock_test",
        exam_name: examName || "",
        topic: (topics || []).join(", "),
        medium,
        content: quizData,
      }, { onConflict: "cache_key" });
      if (cacheErr) console.error("Cache store error:", cacheErr);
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
