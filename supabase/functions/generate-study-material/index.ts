import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { routeAICall, checkUsageLimit } from "../_shared/aiRouter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

    // Get user ID from auth header
    const authHeader = req.headers.get("authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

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

    // Fetch user profile to check school mode settings
    const { data: profile } = await supabase
      .from("profiles")
      .select("school_mode_settings")
      .eq("user_id", userId)
      .maybeSingle();

    const schoolSettings = profile?.school_mode_settings || {};
    const isSchoolMode = schoolSettings.isSchoolStudent === true;

    // Check usage limit before proceeding
    const usageCheck = await checkUsageLimit(userId, 'study_material');
    if (!usageCheck.can_use) {
      return new Response(
        JSON.stringify({
          error: "USAGE_LIMIT_EXCEEDED",
          message: usageCheck.message,
          plan: usageCheck.plan,
          daily_used: usageCheck.daily_used,
          daily_limit: usageCheck.daily_limit,
          monthly_used: usageCheck.monthly_used,
          monthly_limit: usageCheck.monthly_limit,
          upgrade_required: true
        }),
        {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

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
      const text = cached.content as any;
      const content = typeof text === "string" ? text : JSON.stringify(text);
      
      // Create SSE-compatible stream with progress
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          // Send progress status
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: "progress",
            status: "Loading from cache...",
            stage: 1,
            totalStages: 3
          })}\n\n`));

          await new Promise(resolve => setTimeout(resolve, 300));

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: "progress",
            status: "Content ready!",
            stage: 3,
            totalStages: 3
          })}\n\n`));

          // Send content in chunks for streaming effect
          const chunks = content.match(/.{1,100}/g) || [content];
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({
              choices: [{ delta: { content: chunk } }]
            })}\n\n`));
            await new Promise(resolve => setTimeout(resolve, 10));
          }

          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        }
      });

      return new Response(stream, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
      });
    }
    console.log("Cache MISS for study_material:", cacheKey);

    const topicDetails = (topics as string[]).map((topic: string, i: number) => {
      const subject = subjects?.[i] || "General";
      const subtopics = subtopicsMap?.[topic] || [];
      const subtopicStr = subtopics.length > 0 ? `\n   Subtopics: ${subtopics.join(", ")}` : "";
      return `${i + 1}. **${topic}** (${subject})${subtopicStr}`;
    }).join("\n");

    const systemPrompt = `You are a top-tier academic content creator for Indian ${isSchoolMode ? 'school students' : 'competitive exams'}. You create comprehensive, authoritative study material that covers everything a student needs to learn and revise a topic. Write in ${lang}. ${isSchoolMode ? `

[SCHOOL STUDENT MODE]
- Student: Class ${schoolSettings.class || '10'}, ${schoolSettings.board || 'CBSE'}
- Follow NCERT/SCERT syllabus pattern for ${schoolSettings.board || 'CBSE'}
- Use simple, student-friendly language suitable for Class ${schoolSettings.class || '10'} level
- Include exam-style answer format (2 marks, 5 marks answer patterns)
- Add real-life examples that Class ${schoolSettings.class || '10'} students can relate to
- Use bullet points and bold keywords
- Keep paragraphs short and clear (school exam friendly)
` : ''}Use clear markdown formatting with headers (##, ###, ####), bullet points, numbered lists, bold key terms, blockquotes for important facts, and markdown tables where comparison or structured data is needed. Be thorough but organized. CRITICAL MATH RULES: Only use LaTeX delimited with $...$ (inline) or $$...$$ (block) for ACTUAL mathematical expressions — square roots, fractions, exponents, subscripts, integrals, summations, Greek letters, equations. Examples that NEED $...$: $\\sqrt{x+1}$, $x^{2}$, $\\frac{a}{b}$, $H_2O$, $\\pi r^2$. NEVER wrap plain numbers, percentages, years, counts, or ranges in $...$ — write them as plain text. Wrong: "$2.5%$", "$270$", "$6$ वर्ष", "$300-350$". Right: "2.5%", "270", "6 वर्ष", "300–350". NEVER output bare ASCII math like sqrt(x), x^2, or √x — use proper LaTeX for those.`;

    const userPrompt = `Create DETAILED and COMPREHENSIVE study material for ${isSchoolMode ? `Class ${schoolSettings.class} ${schoolSettings.board} student studying` : 'exam'}: ${examName || "Competitive Exam"}

Topics to cover today:
${topicDetails}

For EACH topic, create a complete study guide with these sections:

## 📖 [Topic Name]

### 🎯 Key Concepts
- Define and explain ALL important concepts
- Use simple language with examples${isSchoolMode ? ` suitable for Class ${schoolSettings.class} level` : ''}
- Highlight definitions that are frequently asked in exams

${isSchoolMode ? `### 📝 Exam mein Kaise Likhein (How to Write in Exam)
- 2 marks answer pattern with example
- 5 marks answer pattern with example
- Key points to include for full marks
` : ''}

### 📝 Important Facts & Data
- List all important facts, dates, figures, formulas
${isSchoolMode ? `- ${schoolSettings.board} board exam specific important points` : '- Include any constitutional articles, acts, or provisions if applicable'}
- Use bold for key terms

${isSchoolMode ? `### 🌍 Real-Life Examples
- Daily life examples that Class ${schoolSettings.class} students can relate to
- Current affairs connections (if relevant)
- Practical applications
` : `### 🔗 Connections & Applications  
- How this topic connects to other topics
- Real-world applications and current affairs links
- Previous year question patterns`}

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

Be thorough, precise, and exam-oriented. Cover the topic as ${isSchoolMode ? `a Class ${schoolSettings.class} ${schoolSettings.board} textbook would` : 'a standard textbook would'}, but in a concise, student-friendly format. Include specific examples, numbers, and facts — not vague generalizations.`;

    // Create streaming response with progress
    const encoder = new TextEncoder();
    let fullContent = "";
    
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Send initial progress
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: "progress",
            status: lang === "Hindi (Devanagari script)" ? "पाठ्यक्रम का विश्लेषण हो रहा है..." : "Analyzing syllabus...",
            stage: 1,
            totalStages: 4
          })}\n\n`));

          await new Promise(resolve => setTimeout(resolve, 500));

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: "progress",
            status: lang === "Hindi (Devanagari script)" ? "मुख्य कॉन्सेप्ट तैयार हो रहे हैं..." : "Preparing key concepts...",
            stage: 2,
            totalStages: 4
          })}\n\n`));

          await new Promise(resolve => setTimeout(resolve, 300));

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: "progress",
            status: lang === "Hindi (Devanagari script)" ? "नोट्स जनरेट हो रहे हैं..." : "Generating notes...",
            stage: 3,
            totalStages: 4
          })}\n\n`));

          // Call AI with streaming
          const response = await routeAICall(
            {
              useCase: 'study_material',
              featureType: 'study_material',
              userId: userId!,
              stream: true
            },
            [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ]
          );

          // Check if usage limit exceeded
          if (response.status === 429) {
            const errorData = await response.json();
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({
              type: "error",
              error: errorData
            })}\n\n`));
            controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
            controller.close();
            return;
          }

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: "progress",
            status: lang === "Hindi (Devanagari script)" ? "स्टडी मैटेरियल तैयार है!" : "Study material ready!",
            stage: 4,
            totalStages: 4
          })}\n\n`));

          // Stream AI response
          const reader = response.body!.getReader();
          const decoder = new TextDecoder();

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            controller.enqueue(value);

            // Extract content for caching
            for (const line of chunk.split("\n")) {
              if (line.startsWith("data: ") && line !== "data: [DONE]") {
                try {
                  const parsed = JSON.parse(line.slice(6));
                  const delta = parsed.choices?.[0]?.delta?.content;
                  if (delta) fullContent += delta;
                } catch {}
              }
            }
          }

          // Cache the content
          if (fullContent.length > 100) {
            await supabase.from("ai_content_cache").upsert({
              cache_key: cacheKey,
              content_type: "study_material",
              exam_name: examName || "",
              topic: (topics || []).join(", "),
              medium: medium || "english",
              content: fullContent,
            }, { onConflict: "cache_key" });
          }

          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: "error",
            message: "Stream interrupted. Please retry.",
            retry: true
          })}\n\n`));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });

  } catch (e) {
    console.error("generate-study-material error:", e);
    return new Response(JSON.stringify({ 
      error: "Study material could not be generated. Please try again later.",
      details: String(e)
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
