import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

import { callAI as _callAI } from "../_shared/ai.ts";

const FUNCTION_NAME = "generate-quiz";
let CURRENT_USER_ID: string | null = null;
async function callAI(body: any): Promise<Response> {
  return _callAI(body, FUNCTION_NAME, CURRENT_USER_ID);
}

function makeCacheKey(exam: string, topic: string, subtopics: string[], medium: string): string {
  const parts = [exam, topic, ...(subtopics || []), medium].map(s => (s || "").trim().toLowerCase()).join("|");
  return `quiz:v2:${parts}`;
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
  const indices = q.options.map((_: any, i: number) => i);
  // Fisher-Yates
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const newOptions = indices.map((i: number) => q.options[i]);
  const newCorrect = indices.indexOf(q.correct);
  return { ...q, options: newOptions, correct: newCorrect };
}

function validateAndDeduplicateQuestions(questions: any[], expectedOptions = 4): any[] {
  if (!Array.isArray(questions)) return [];
  const validated: any[] = [];
  const tokenSets: Set<string>[] = [];
  for (const q of questions) {
    if (!q.question || !Array.isArray(q.options) || q.options.length !== expectedOptions) continue;
    if (typeof q.correct !== "number" || q.correct < 0 || q.correct >= q.options.length) continue;
    if (typeof q.explanation !== "string" || !q.explanation.trim()) continue;
    const optSet = new Set(q.options.map((o: string) => (o || "").trim().toLowerCase()));
    if (optSet.size < q.options.length) continue;
    if (q.options.some((o: string) => !o || !o.trim())) continue;
    // Near-duplicate detection (Jaccard > 0.6 on question tokens)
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
      ...(q.topic ? { topic: q.topic } : {}),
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
  return -1;
}

async function verifyAnswers(questions: any[], langInstruction: string): Promise<any[]> {
  if (!questions.length) return questions;
  const isHindi = langInstruction.includes("Hindi");
  const payload = questions.map((q, i) => ({
    id: i,
    question: q.question,
    options: q.options,
    proposed_correct_text: q.options[q.correct],
    proposed_explanation: q.explanation,
  }));
  try {
    const resp = await callAI({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: `You are a strict fact-checker for Indian competitive-exam MCQs. ${langInstruction} Independently solve EVERY question, then compare your result with the proposed answer and explanation. Return the SINGLE correct option as EXACT TEXT copied verbatim from the options array and write a corrected factual explanation that supports that exact option. The explanation must not mention option letters or positions. If the question is ambiguous, has multiple correct answers, has no correct option, or cannot be verified confidently, return correct_text="NONE" and an empty explanation. Return exactly one result for every supplied id.` },
        { role: "user", content: `Fact-check each complete MCQ, including whether its proposed answer and explanation agree:\n${JSON.stringify(payload)}` }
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
                    correct_text: { type: "string", description: "Verbatim text of the correct option, or 'NONE' if none correct" },
                      corrected_explanation: { type: "string", description: "A factual explanation supporting correct_text, or an empty string when correct_text is NONE" },
                  },
                    required: ["id", "correct_text", "corrected_explanation"],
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
    if (!toolCall) return [];
    const parsed = JSON.parse(toolCall.function.arguments);
    const map = new Map<number, { correctText: string; explanation: string }>();
    for (const a of parsed.answers || []) {
      if (!Number.isInteger(a.id) || typeof a.correct_text !== "string" || typeof a.corrected_explanation !== "string") continue;
      map.set(a.id, { correctText: a.correct_text, explanation: a.corrected_explanation.trim() });
    }
    const out: any[] = [];
    for (let i = 0; i < questions.length; i++) {
      const verified = map.get(i);
      if (!verified || !verified.correctText || verified.correctText.trim().toUpperCase() === "NONE" || !verified.explanation) continue;
      const idx = findOptionIndexByText(questions[i].options, verified.correctText);
      if (idx === -1) continue;
      const answerLead = isHindi
        ? `सही उत्तर: ${questions[i].options[idx]}।`
        : `Correct answer: ${questions[i].options[idx]}.`;
      out.push({ ...questions[i], correct: idx, explanation: `${answerLead} ${verified.explanation}`.trim() });
    }
    return out;
  } catch (e) {
    console.error("verifyAnswers error:", e);
    return [];
  }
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

    const TARGET = 15;
    const MAX_VERIFIED_ROUNDS = 3;

    async function generateBatch(needed: number, exclude: string[]): Promise<any[]> {
      const exclusionBlock = exclude.length
        ? `\n\nDO NOT repeat or paraphrase any of these already-generated questions:\n${exclude.slice(0, 30).map((q, i) => `${i + 1}. ${q}`).join("\n")}`
        : "";
      const response = await callAI({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert question paper setter for Indian competitive exams like UPSC, SSC, Banking, Railways, State PSC etc. You create questions that match the EXACT pattern, difficulty, and style of the actual ${examName} exam. ${langInstruction}

ABSOLUTE RULES — VIOLATIONS ARE UNACCEPTABLE:
1. Every question MUST have EXACTLY ONE factually correct answer — triple-check before outputting
2. The "correct" field must be the 0-based index of the ACTUALLY correct option
3. NEVER mark a wrong answer as correct — verify factual accuracy
4. All 4 options must be UNIQUE and DIFFERENT from each other
5. No two questions should test the same fact, concept, or be paraphrases of each other
6. The explanation must clearly justify why the marked answer is correct
7. If unsure about a fact, use a well-established, universally accepted fact instead
8. Return EXACTLY the requested number of questions — count them before responding
9. DIFFICULTY: HARD level — match the toughest questions seen in the actual ${examName} exam. Use multi-step reasoning, tricky distractors, application-based and analytical questions. NO trivial/textbook-definition questions.
10. DISTRIBUTION: Randomly distribute correct answers across ALL option positions (A/B/C/D) — do NOT bias toward option A. Aim for roughly equal distribution.
11. EXPLANATION RULE: In the explanation, refer to the correct answer by its CONTENT/VALUE only (e.g. "The correct answer is 1947 because..."). NEVER use position letters like "Option A is correct" or "(A) is right" — positions may change when options are shuffled.
12. TABLES: If a question naturally needs tabular data (comparison, matching, time-distance, dates-events, data sets, statement-reason pairs, etc.), INCLUDE a clean GitHub-Flavored Markdown table directly inside the question text. Use proper | column | column | syntax with a header separator row. Tables must be small (max 5 columns, 6 rows) and render cleanly on mobile.
13. MATH NOTATION: For ALL math/scientific symbols (square roots, fractions, exponents, subscripts, integrals, summations, Greek letters, equations) ALWAYS use LaTeX delimited with $...$ for inline and $$...$$ for block. Examples: $\\sqrt{2}$, $x^{2}+1$, $\\frac{p}{q}$, $H_2SO_4$, $\\pi r^2$. NEVER output bare ASCII like sqrt(x), x^2, √x, or x_1 — they render as code-like text on the student's screen.`
          },
          {
            role: "user",
            content: `Generate EXACTLY ${needed} UNIQUE MCQ questions for:
**Exam:** ${examName}
**Subject:** ${subject || "General"}
**Topic:** ${topic}
${subtopicContext}

CRITICAL REQUIREMENTS:
1. Return EXACTLY ${needed} questions — count them before responding
2. Each question must test a DIFFERENT concept — NO repeated or rephrased questions
3. All 4 options must be plausible and UNIQUE
4. The "correct" index MUST point to the actually correct answer — verify each one
5. Each question MUST have a detailed explanation (2-3 sentences)${exclusionBlock}

${langInstruction}`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "return_questions",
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
                      options: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 4 },
                      correct: { type: "number" },
                      explanation: { type: "string" }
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
    for (let round = 0; round < MAX_VERIFIED_ROUNDS && collected.length < TARGET; round++) {
      const need = TARGET - collected.length;
      const raw = await generateBatch(need + 3, collected.map((q: any) => q.question));
      const candidates = validateAndDeduplicateQuestions(raw, 4);
      const verified = await verifyAnswers(candidates, langInstruction);
      collected = validateAndDeduplicateQuestions([...collected, ...verified], 4).slice(0, TARGET);
    }

    if (collected.length < TARGET) {
      console.error(`Verified quiz incomplete: ${collected.length}/${TARGET}`);
      return new Response(JSON.stringify({
        error: "A complete verified quiz could not be prepared. Please try again.",
        retryable: true,
        questions: [],
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Shuffle options so correct answer isn't biased toward index 0/A
    collected = collected.map(shuffleOptions);

    const quizData = { questions: collected };

    if (quizData.questions.length >= TARGET) {
      const { error: cacheErr } = await supabase.from("ai_content_cache").upsert({
        cache_key: cacheKey,
        content_type: "quiz",
        exam_name: examName || "",
        topic: topic || "",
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
