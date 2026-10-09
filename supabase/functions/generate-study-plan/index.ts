import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildStudySchedule, SCHEDULE_VERSION } from "../_shared/studySchedule.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { examId, examName, examDate, hoursPerDay, daysPerWeek, medium = "english", restDays = [], variant } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: exam } = await supabase.from("exams").select("syllabus, user_id").eq("id", examId).single();
    if (!exam?.syllabus) throw new Error("Syllabus not found");

    const today = new Date().toISOString().split("T")[0];
    const tasks = buildStudySchedule({ syllabus: exam.syllabus, startDate: today, examDate,
      daysPerWeek, restDays, hoursPerDay, medium });
    if (!tasks.length) throw new Error("No study days available");

    // Insert daily_tasks
    const dailyTasks = tasks.map((t) => ({
      exam_id: examId,
      user_id: exam.user_id,
      task_date: t.date,
      topic: t.topic,
      subject: t.subject,
      status: "pending",
    }));

    let insertedCount = 0;
    for (let i = 0; i < dailyTasks.length; i += 50) {
      const batch = dailyTasks.slice(i, i + 50);
      const { error: insertError, data: insertedData } = await supabase
        .from("daily_tasks")
        .insert(batch)
        .select("id");
      if (insertError) {
        console.error("Insert error batch", i, ":", JSON.stringify(insertError));
      } else {
        insertedCount += (insertedData?.length || 0);
      }
    }

    console.log("Inserted", insertedCount, "of", dailyTasks.length, "tasks");

    const planData = { schedule_version: SCHEDULE_VERSION, rest_days: restDays, tasks };
    await supabase.from("exams").update({
      study_plan: planData,
      status: "active",
    }).eq("id", examId);

    return new Response(JSON.stringify({ success: true, taskCount: insertedCount }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
