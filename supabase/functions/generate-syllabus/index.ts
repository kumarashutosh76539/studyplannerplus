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

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { examName, examId, medium = "english", variant, baseExamName, subOptions } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check for admin-uploaded official syllabus first
    const { data: officialSyllabus } = await supabase
      .from("official_syllabi")
      .select("syllabus")
      .eq("exam_name", examName)
      .eq("medium", medium)
      .maybeSingle();

    if (officialSyllabus?.syllabus) {
      console.log("Using official syllabus for:", examName);
      await supabase.from("exams").update({ syllabus: officialSyllabus.syllabus }).eq("id", examId);
      return new Response(JSON.stringify({ syllabus: officialSyllabus.syllabus, source: "official" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- Global cache check for AI-generated syllabus ---
    const cacheKey = `syllabus:${(examName || "").trim().toLowerCase()}|${(medium || "english").trim().toLowerCase()}${variant ? `|${variant.trim().toLowerCase()}` : ""}`;
    const { data: cached } = await supabase
      .from("ai_content_cache")
      .select("id, content")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (cached) {
      console.log("Cache HIT for syllabus:", cacheKey);
      const syllabus = cached.content;
      await supabase.from("exams").update({ syllabus }).eq("id", examId);
      return new Response(JSON.stringify({ syllabus, source: "cache" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.log("Cache MISS for syllabus:", cacheKey);

    console.log("No official syllabus found, generating via AI for:", examName);

    const langInstruction = medium === "hindi"
      ? "Generate the syllabus in Hindi (Devanagari script). Topic and subtopic names should be in Hindi."
      : "Generate the syllabus in English.";

    const response = await callAI({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content: `You are an expert on Indian competitive exam syllabi with access to the LATEST official notifications from government exam conducting bodies (SSC, UPSC, Railway Recruitment Boards, CBSE, state PSCs, etc.) as of 2025-2026.

CRITICAL INSTRUCTIONS:
1. Generate the COMPLETE and LATEST official syllabus as per the most recent notification/pattern.
2. Do NOT skip any subject — include ALL subjects that appear in the official syllabus.
3. Break down each topic into SPECIFIC and GRANULAR subtopics. Each subtopic should be a single concept that can be studied in 1-2 hours.
4. For topics with many concepts (like Mathematics, Reasoning, GK), break them into 3-5 subtopics per topic.
5. Use the EXACT topic names as they appear in official notifications where possible.
6. Include numerical/quantitative topics with specific formulas and concepts as subtopics.
${variant ? `\nCRITICAL: The student is preparing ONLY for "${variant}" of the "${baseExamName || examName}" exam. Generate the syllabus ONLY for "${variant}". Do NOT include subjects/topics from other papers/stages/tiers.` : ""}
${subOptions ? `\nADDITIONAL EXAM DETAILS from student:\n${Object.entries(subOptions).map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("\n")}\nIncorporate these details into the syllabus.` : ""}
${langInstruction}`
        },
        {
          role: "user",
          content: `Generate the COMPLETE and UP-TO-DATE syllabus for the "${examName}" exam as per the LATEST notification/pattern (2025-2026). ${langInstruction}
${variant ? `\nIMPORTANT: This is specifically for "${variant}". Only include subjects and topics relevant to "${variant}".` : ""}

CRITICAL REQUIREMENTS:
1. Include ALL subjects relevant to this specific exam${variant ? ` (${variant})` : ""}.
2. Each topic MUST have 3-8 specific, granular subtopics that represent individual study sessions.
3. Subtopics should be specific enough to study in 1-2 hours.
4. Be comprehensive and accurate — use official notification terminology.

Return ONLY a valid JSON object with this structure:
{
  "subjects": [
    {
      "name": "Subject Name",
      "topics": [
        {
          "name": "Topic Name",
          "subtopics": ["Specific Subtopic 1", "Specific Subtopic 2", "Specific Subtopic 3"]
        }
      ]
    }
  ]
}`
        }
      ],
      tools: [{
        type: "function",
        function: {
          name: "return_syllabus",
          description: "Return the complete exam syllabus with ALL subjects and granular subtopics",
          parameters: {
            type: "object",
            properties: {
              subjects: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    topics: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          name: { type: "string" },
                          subtopics: { type: "array", items: { type: "string" } }
                        },
                        required: ["name", "subtopics"],
                        additionalProperties: false
                      }
                    }
                  },
                  required: ["name", "topics"],
                  additionalProperties: false
                }
              }
            },
            required: ["subjects"],
            additionalProperties: false
          }
        }
      }],
      tool_choice: { type: "function", function: { name: "return_syllabus" } }
    });

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    let syllabus;
    if (toolCall) {
      syllabus = JSON.parse(toolCall.function.arguments);
    } else {
      const content = aiData.choices?.[0]?.message?.content || "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      syllabus = jsonMatch ? JSON.parse(jsonMatch[0]) : { subjects: [] };
    }

    await supabase.from("exams").update({ syllabus }).eq("id", examId);

    // Store in global cache
    if (syllabus?.subjects?.length > 0) {
      const { error: cacheErr } = await supabase.from("ai_content_cache").upsert({
        cache_key: cacheKey,
        content_type: "syllabus",
        exam_name: examName || "",
        topic: variant || examName || "",
        medium: medium || "english",
        content: syllabus,
      }, { onConflict: "cache_key" });
      if (cacheErr) console.error("Cache store error:", cacheErr);
    }

    return new Response(JSON.stringify({ syllabus, source: "ai" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
