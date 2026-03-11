import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { topics, subjects, examName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: examData } = await supabase
      .from("exams")
      .select("medium")
      .eq("exam_name", examName)
      .limit(1)
      .single();

    const medium = examData?.medium || "english";
    const langInstruction = medium === "hindi"
      ? "Generate ALL questions, options, AND explanations in Hindi (Devanagari script)."
      : "Generate ALL questions, options, AND explanations in English.";

    const topicList = topics.map((t: string, i: number) => `${i + 1}. ${t} (${subjects[i] || "General"})`).join("\n");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are an expert question paper setter for Indian competitive exams — specifically SSC CGL, SSC CHSL, Railway RRB NTPC, RRB Group D, and similar government exams. You create questions that EXACTLY replicate the real exam paper format, style, difficulty, and option structure. ${langInstruction}

EXAM PAPER FORMAT RULES (SSC/Railway style):
- Questions must be STATEMENT-based, not conversational
- Use formal exam language: "Which of the following...", "Consider the following statements...", "Select the correct answer..."
- Options must be formally structured with plausible distractors
- The 5th option MUST ALWAYS be "None of the above" / "उपरोक्त में से कोई नहीं"
- Include questions with Roman numeral statements (I, II, III) where applicable
- Mix: factual, analytical, match-the-following, assertion-reason, and statement-based formats

CRITICAL RULES — DO NOT VIOLATE:
1. NEVER include hints, clues, or giveaways in the question text that reveal the answer
2. NEVER use phrases like "as we know", "it is well known that", "obviously" in questions
3. ALL options must be equally plausible — no obviously wrong or silly options
4. The question should test knowledge, NOT reading comprehension of hints
5. Do NOT make the correct answer always the longest or most detailed option
6. Distribute correct answers randomly across A, B, C, D, E positions
7. NEVER provide explanations that contradict the correct answer
8. Each question must have ONE and ONLY ONE correct answer
9. Double-check that the marked correct answer is actually correct
10. For numerical questions, verify calculations before setting the answer`
          },
          {
            role: "user",
            content: `Generate a MOCK TEST PAPER with exactly 30 MCQ questions.

**Exam Pattern:** ${examName} (SSC/Railway style)
**Today's Topics:**
${topicList}

REQUIREMENTS:
1. EXACTLY 30 questions distributed across all topics listed above
2. Each question MUST have exactly 5 options — the 5th option MUST be "None of the above" (or Hindi equivalent)
3. Questions MUST look identical to real SSC/Railway previous year papers
4. Difficulty: 10 easy + 12 medium + 8 hard
5. Include variety: direct factual, statement-based (I, II, III), match-the-following, assertion-reason
6. Each question MUST have a detailed explanation (2-3 sentences)
7. Make sure "None of the above" is the correct answer for at least 3-4 questions
8. Options should be very close/plausible — no obviously wrong options
9. NEVER include any hint or clue in the question that gives away the answer
10. Verify each answer is factually correct before including

${langInstruction}`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "return_mock_test",
            description: "Return 30 MCQ questions for the mock test",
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
                      correct: { type: "number", description: "0-indexed correct option (0-4)" },
                      explanation: { type: "string" },
                      topic: { type: "string", description: "Which topic this question belongs to" }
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
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("AI gateway error");
    }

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
