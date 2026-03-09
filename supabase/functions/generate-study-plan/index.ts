import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface Topic {
  subject: string;
  topic: string;
}

function getStudyDates(startDate: string, endDate: string, daysPerWeek: number, restDays: string[]): string[] {
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dates: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dayName = dayNames[d.getDay()];
    if (!restDays.includes(dayName)) {
      dates.push(d.toISOString().split("T")[0]);
    }
  }

  return dates;
}

function extractTopics(syllabus: any): Topic[] {
  const topics: Topic[] = [];
  if (!syllabus?.subjects) return topics;

  for (const subject of syllabus.subjects) {
    for (const topic of subject.topics || []) {
      if (topic.subtopics && topic.subtopics.length > 3) {
        // Split large topics into chunks of subtopics
        for (let i = 0; i < topic.subtopics.length; i += 3) {
          const chunk = topic.subtopics.slice(i, i + 3);
          topics.push({
            subject: subject.name,
            topic: `${topic.name}: ${chunk.join(", ")}`,
          });
        }
      } else {
        const subtopicStr = topic.subtopics?.length ? `: ${topic.subtopics.join(", ")}` : "";
        topics.push({
          subject: subject.name,
          topic: `${topic.name}${subtopicStr}`,
        });
      }
    }
  }
  return topics;
}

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
    const studyDates = getStudyDates(today, examDate, daysPerWeek, restDays);
    
    if (studyDates.length === 0) throw new Error("No study days available");

    const allTopics = extractTopics(exam.syllabus);
    if (allTopics.length === 0) throw new Error("No topics found in syllabus");

    console.log(`Generating plan: ${allTopics.length} topics across ${studyDates.length} study days`);

    // Reserve last 10% of days (min 2, max 7) for revision
    const revisionDays = Math.min(7, Math.max(2, Math.floor(studyDates.length * 0.1)));
    const studyDaysCount = studyDates.length - revisionDays;
    const studyDatesForTopics = studyDates.slice(0, studyDaysCount);
    const revisionDates = studyDates.slice(studyDaysCount);

    // Distribute topics across study days
    const tasks: { date: string; topic: string; subject: string }[] = [];

    if (allTopics.length <= studyDaysCount) {
      // More days than topics: spread topics and add revision days in between
      const gap = studyDaysCount / allTopics.length;
      for (let i = 0; i < allTopics.length; i++) {
        const dateIndex = Math.floor(i * gap);
        tasks.push({
          date: studyDatesForTopics[dateIndex],
          topic: allTopics[i].topic,
          subject: allTopics[i].subject,
        });
      }
      // Fill remaining study days with revision
      const usedDates = new Set(tasks.map(t => t.date));
      const subjects = [...new Set(allTopics.map(t => t.subject))];
      let subIdx = 0;
      for (const date of studyDatesForTopics) {
        if (!usedDates.has(date)) {
          tasks.push({
            date,
            topic: `Revision: ${subjects[subIdx % subjects.length]}`,
            subject: subjects[subIdx % subjects.length],
          });
          subIdx++;
        }
      }
    } else {
      // More topics than days: combine multiple topics per day
      const topicsPerDay = Math.ceil(allTopics.length / studyDaysCount);
      for (let i = 0; i < allTopics.length; i++) {
        const dateIndex = Math.min(Math.floor(i / topicsPerDay), studyDatesForTopics.length - 1);
        tasks.push({
          date: studyDatesForTopics[dateIndex],
          topic: allTopics[i].topic,
          subject: allTopics[i].subject,
        });
      }
    }

    // Add revision/mock test days
    const subjects = [...new Set(allTopics.map(t => t.subject))];
    for (let i = 0; i < revisionDates.length; i++) {
      if (i === revisionDates.length - 1) {
        tasks.push({
          date: revisionDates[i],
          topic: "Final Revision & Mock Test",
          subject: "All Subjects",
        });
      } else {
        tasks.push({
          date: revisionDates[i],
          topic: `Revision: ${subjects[i % subjects.length]}`,
          subject: subjects[i % subjects.length],
        });
      }
    }

    // Sort by date
    tasks.sort((a, b) => a.date.localeCompare(b.date));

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

    const planData = { tasks };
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
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
