import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

import { callAI as _callAI } from "../_shared/ai.ts";

const FUNCTION_NAME = "doubt-solver";
let CURRENT_USER_ID: string | null = null;
async function callAI(body: any): Promise<Response> {
  return _callAI(body, FUNCTION_NAME, CURRENT_USER_ID);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, examName, medium } = await req.json();

    // Get user ID and fetch school settings
    const authHeader = req.headers.get("authorization");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let userId = null;
    let schoolSettings: any = {};
    let isSchoolMode = false;

    if (authHeader) {
      const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
      userId = user?.id || null;

      if (userId) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("school_mode_settings")
          .eq("user_id", userId)
          .maybeSingle();

        schoolSettings = profile?.school_mode_settings || {};
        isSchoolMode = schoolSettings.isSchoolStudent === true;
      }
    }

    const langInstruction = medium === "hindi"
      ? "Respond in Hindi (Devanagari script). Use simple language."
      : "Respond in English. Use simple, clear language.";

    const schoolContext = isSchoolMode ? `

[SCHOOL STUDENT MODE]
- Student: Class ${schoolSettings.class || '10'}, ${schoolSettings.board || 'CBSE'}
- Follow NCERT/SCERT syllabus pattern for ${schoolSettings.board || 'CBSE'}
- Use simple, Class ${schoolSettings.class || '10'}-level language
- Include exam-style answer format when relevant (2 marks, 5 marks patterns)
- Add real-life examples suitable for school students
- Use bullet points and clear explanations
` : '';

    const response = await callAI({
      model: "google/gemini-3-flash-preview",
      messages: [
        {
          role: "system",
          content: `You are an expert tutor for Indian ${isSchoolMode ? 'school students' : 'competitive exams'}${isSchoolMode ? '' : ' like UPSC, SSC, Banking, Railways, State PSC etc'}. ${isSchoolMode ? `Student is in Class ${schoolSettings.class}, ${schoolSettings.board} board.` : `The student is preparing for ${examName || "a competitive exam"}.`}
${schoolContext}
Your role:
- Answer doubts clearly and concisely
- Use examples, analogies, and mnemonics to explain concepts
- If asked about a topic, give a structured explanation with key points
- For factual questions, provide accurate, exam-relevant answers
- Keep responses focused and exam-oriented
- Use bullet points and formatting for clarity
- For ALL mathematical content (equations, fractions, roots, exponents, integrals, summations, Greek letters, etc.) ALWAYS use LaTeX delimited with $...$ for inline and $$...$$ for block math. Examples: $\\sqrt{x+1}$, $x^{2}+2x+1$, $\\frac{a}{b}$, $\\int_0^1 x\\,dx$. NEVER write math as plain text like sqrt(x) or x^2 or √x.
${langInstruction}`
        },
        ...messages,
      ],
      stream: true,
    });

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
