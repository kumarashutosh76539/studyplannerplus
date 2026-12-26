import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { routeAICall, checkUsageLimit } from "../_shared/aiRouter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function makeCacheKey(exam: string, topic: string, subtopics: string[], medium: string, difficulty: string): string {
  const parts = [exam, topic, ...(subtopics || []), medium, difficulty].map(s => (s || "").trim().toLowerCase()).join("|");
  return `quiz:v3:${parts}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { examName, topic, subtopics = [], medium = "english", subject } = await req.json();
    const lang = medium === "hindi" ? "Hindi (Devanagari script)" : "English";

    // Auth
    const authHeader = req.headers.get("authorization");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let userId = null;
    if (authHeader) {
      const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
      userId = user?.id || null;
    }

    if (!userId) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Fetch school mode settings
    const { data: profile } = await supabase
      .from("profiles")
      .select("school_mode_settings")
      .eq("user_id", userId)
      .maybeSingle();

    const schoolSettings = profile?.school_mode_settings || {};
    const isSchoolMode = schoolSettings.isSchoolStudent === true;

    // Check usage limit
    const usageCheck = await checkUsageLimit(userId, 'quiz');
    if (!usageCheck.can_use) {
      return new Response(
        JSON.stringify({
          error: "USAGE_LIMIT_EXCEEDED",
          message: usageCheck.message,
          plan: usageCheck.plan,
          upgrade_required: true
        }),
        {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    // Generate adaptive quiz: 5 easy, 3 medium, 2 hard
    const difficulties = [
      ...Array(5).fill('easy'),
      ...Array(3).fill('medium'),
      ...Array(2).fill('hard')
    ];

    const allQuestions: any[] = [];

    for (const difficulty of difficulties) {
      const cacheKey = makeCacheKey(examName, topic, subtopics, medium, difficulty);
      
      // Check cache
      const { data: cached } = await supabase
        .from("ai_content_cache")
        .select("content")
        .eq("cache_key", cacheKey)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (cached && Array.isArray(cached.content) && cached.content.length > 0) {
        // Pick random question from cache
        const randomQ = cached.content[Math.floor(Math.random() * cached.content.length)];
        allQuestions.push({ ...randomQ, difficulty });
        continue;
      }

      // Generate new question
      const subtopicStr = subtopics.length > 0 ? `\nSubtopics: ${subtopics.join(", ")}` : "";
      
      const useCase = difficulty === 'easy' ? 'quiz_easy' : difficulty === 'medium' ? 'quiz_medium' : 'quiz_hard';
      const difficultyDesc = {
        easy: lang === "Hindi (Devanagari script)" 
          ? "आसान (बुनियादी परिभाषाएं, सीधे तथ्य, याद रखने योग्य)" 
          : "Easy (basic definitions, direct facts, recall-based)",
        medium: lang === "Hindi (Devanagari script)"
          ? "मध्यम (अवधारणाओं का प्रयोग, विश्लेषण, तुलना)"
          : "Medium (concept application, analysis, comparison)",
        hard: lang === "Hindi (Devanagari script)"
          ? "कठिन (गहरी समझ, समस्या-समाधान, बहु-चरणीय तर्क)"
          : "Hard (deep understanding, problem-solving, multi-step reasoning)"
      }[difficulty];

      const response = await routeAICall(
        {
          useCase,
          featureType: 'quiz',
          userId: userId!
        },
        [
          {
            role: "system",
            content: `You are creating 1 MCQ for ${isSchoolMode ? `Class ${schoolSettings.class} ${schoolSettings.board} student studying` : ''} ${examName || "competitive exam"}. Write in ${lang}. ${isSchoolMode ? `Follow ${schoolSettings.board} board exam pattern. Use Class ${schoolSettings.class} level language and concepts.` : ''} Difficulty: ${difficultyDesc}. Return exactly 1 question with 4 options. For math, use LaTeX: $x^2$, $\\frac{a}{b}$, $\\sqrt{x}$. Never use plain ASCII like x^2 or sqrt(x).`
          },
          {
            role: "user",
            content: `Create 1 ${difficulty} MCQ on:
Topic: ${topic} (${subject || "General"})${subtopicStr}
${isSchoolMode ? `\nNote: Question should be suitable for Class ${schoolSettings.class} ${schoolSettings.board} board exam pattern.` : ''}

Return 1 question with 4 options, correct answer index (0-3), and explanation.`
          }
        ],
        [{
          type: "function",
          function: {
            name: "return_quiz_question",
            parameters: {
              type: "object",
              properties: {
                question: { type: "string" },
                options: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 4 },
                correct: { type: "number", minimum: 0, maximum: 3 },
                explanation: { type: "string" },
                hint: { type: "string", description: "A helpful hint for students who get it wrong" }
              },
              required: ["question", "options", "correct", "explanation", "hint"]
            }
          }
        }],
        { type: "function", function: { name: "return_quiz_question" } }
      );

      if (response.status === 429) {
        return response; // Propagate usage limit error
      }

      const data = await response.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (!toolCall) continue;

      const parsed = JSON.parse(toolCall.function.arguments);
      if (parsed.question && Array.isArray(parsed.options) && parsed.options.length === 4) {
        allQuestions.push({
          ...parsed,
          difficulty,
          topic
        });

        // Cache this question
        await supabase.from("ai_content_cache").upsert({
          cache_key: cacheKey,
          content_type: "quiz",
          exam_name: examName || "",
          topic,
          medium,
          content: [parsed],
        }, { onConflict: "cache_key" });
      }
    }

    if (allQuestions.length === 0) {
      return new Response(JSON.stringify({ error: "Failed to generate quiz questions" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    return new Response(JSON.stringify({ 
      questions: allQuestions,
      totalQuestions: allQuestions.length,
      passingScore: 60
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (e) {
    console.error("generate-quiz error:", e);
    return new Response(JSON.stringify({ 
      error: "Quiz generation failed",
      details: String(e)
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
