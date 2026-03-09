import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { examId, examName, examDate, hoursPerDay, daysPerWeek, medium = "english", restDays = [], variant } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: exam } = await supabase.from("exams").select("syllabus, user_id").eq("id", examId).single();
    if (!exam?.syllabus) throw new Error("Syllabus not found");

    const syllabus = exam.syllabus as any;
    const today = new Date().toISOString().split("T")[0];

    // Calculate total available days
    const startDate = new Date(today);
    const endDate = new Date(examDate);
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    const langInstruction = medium === "hindi"
      ? "Topic names should be in Hindi (Devanagari script)."
      : "Topic names should be in English.";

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
            content: `You are an expert study planner. Create day-by-day study schedules that are realistic and optimized. ${langInstruction}`
          },
          {
            role: "user",
            content: `Create a COMPLETE day-by-day study plan for ${examName} exam${variant ? ` (${variant})` : ""} that covers the ENTIRE syllabus.

IMPORTANT DATES:
- TODAY / START DATE: ${today} (you MUST start from this date, NOT any other date)
- EXAM DATE: ${examDate}
- TOTAL DAYS AVAILABLE: ${totalDays} days
- Hours per day: ${hoursPerDay}
- Study days per week: ${daysPerWeek}
${restDays.length > 0 ? `Rest days (DO NOT schedule any tasks on these weekdays): ${restDays.join(", ")}` : "Student studies every day."}

Syllabus: ${JSON.stringify(syllabus)}

CRITICAL INSTRUCTIONS:
1. The FIRST task date MUST be ${today}. Do NOT start from any later date.
2. You MUST cover EVERY SINGLE topic and subtopic from the syllabus. Do not skip any.
3. Distribute ALL topics evenly across ALL ${totalDays} available days from ${today} to ${examDate}.
4. Create tasks for ALL days from ${today} to exam date (respecting rest days and days_per_week).
5. If there are more topics than days, combine related subtopics into a single day's task.
6. If there are more days than topics, allocate revision days for harder subjects.
7. Each task should have a clear, specific topic name.
8. The last few days before exam should be revision/mock test days.

${langInstruction}
Skip rest days based on days_per_week setting.`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "return_study_plan",
            description: "Return the complete study plan as daily tasks",
            parameters: {
              type: "object",
              properties: {
                tasks: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      date: { type: "string" },
                      topic: { type: "string" },
                      subject: { type: "string" }
                    },
                    required: ["date", "topic", "subject"],
                    additionalProperties: false
                  }
                }
              },
              required: ["tasks"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "return_study_plan" } }
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    let planData;
    if (toolCall) {
      planData = JSON.parse(toolCall.function.arguments);
    } else {
      const content = aiData.choices?.[0]?.message?.content || "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      planData = jsonMatch ? JSON.parse(jsonMatch[0]) : { tasks: [] };
    }

    // Filter out any tasks before today (AI safety net)
    const validTasks = (planData.tasks || []).filter((t: any) => t.date >= today && t.date <= examDate);
    
    // If AI started too late, log a warning
    if (validTasks.length > 0) {
      const firstDate = validTasks[0].date;
      if (firstDate > today) {
        console.warn(`AI started plan from ${firstDate} instead of ${today}. Total tasks: ${validTasks.length}`);
      }
    }

    const dailyTasks = validTasks.map((t: any) => ({
      exam_id: examId,
      user_id: exam.user_id,
      task_date: t.date,
      topic: t.topic,
      subject: t.subject,
      status: "pending",
    }));

    let insertedCount = 0;
    if (dailyTasks.length > 0) {
      for (let i = 0; i < dailyTasks.length; i += 50) {
        const batch = dailyTasks.slice(i, i + 50);
        const { error: insertError, data: insertedData } = await supabase
          .from("daily_tasks")
          .insert(batch)
          .select("id");
        if (insertError) {
          console.error("daily_tasks insert error (batch", i, "):", JSON.stringify(insertError));
        } else {
          insertedCount += (insertedData?.length || 0);
          console.log("Inserted batch", i, ":", insertedData?.length, "tasks");
        }
      }
    }
    console.log("Total tasks inserted:", insertedCount, "out of", dailyTasks.length);

    await supabase.from("exams").update({
      study_plan: planData,
      status: "active",
    }).eq("id", examId);

    return new Response(JSON.stringify({ success: true, taskCount: dailyTasks.length }), {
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
