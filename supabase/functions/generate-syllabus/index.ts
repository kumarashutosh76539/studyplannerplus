import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { examName, examId, medium = "english", variant, baseExamName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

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

    // Fallback to AI generation
    console.log("No official syllabus found, generating via AI for:", examName);

    const langInstruction = medium === "hindi"
      ? "Generate the syllabus in Hindi (Devanagari script). Topic and subtopic names should be in Hindi."
      : "Generate the syllabus in English.";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert on Indian competitive exam syllabi. You have up-to-date knowledge of the LATEST official syllabus for all Indian government exams as of 2025-2026.
IMPORTANT: Generate the COMPLETE and LATEST official syllabus. Do NOT skip any subject. For exams like UP Lekhpal, UPSC, SSC, Banking etc., include ALL subjects such as:
- Mathematics/Quantitative Aptitude/गणित
- General Knowledge/सामान्य ज्ञान
- Hindi/हिंदी
- Reasoning/तर्कशक्ति
- General Science/सामान्य विज्ञान
- Computer Knowledge (if applicable)
- Revenue/Village related knowledge (if applicable for Lekhpal/Patwari)
- Any other subject that is part of the official exam pattern.
${langInstruction}`
          },
          {
            role: "user",
            content: `Generate the COMPLETE and UP-TO-DATE syllabus for the "${examName}" exam as per the LATEST notification/pattern (2025-2026). ${langInstruction}

CRITICAL: Include ALL subjects. Do not miss Mathematics/Quantitative Aptitude or any other subject. Cover every subject mentioned in the official exam pattern.

Return ONLY a valid JSON object with this structure:
{
  "subjects": [
    {
      "name": "Subject Name",
      "topics": [
        {
          "name": "Topic Name",
          "subtopics": ["Subtopic 1", "Subtopic 2"]
        }
      ]
    }
  ]
}
Include ALL subjects and topics that are part of the official ${examName} syllabus. Be comprehensive and accurate.`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "return_syllabus",
            description: "Return the complete exam syllabus with ALL subjects including Mathematics",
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
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI gateway error");
    }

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
