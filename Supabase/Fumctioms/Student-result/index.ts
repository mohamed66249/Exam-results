import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const { student_id } = await req.json();
    const studentNo = String(student_id || "").trim();
    if (!studentNo || studentNo.length > 40) return json({ error: "Enter a valid Student ID." }, 400);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: student } = await db.from("students")
      .select("id,student_no,full_name,class_id,classes(name)")
      .eq("student_no", studentNo).maybeSingle();
    if (!student) return json({ error: "No student was found with that ID." }, 404);

    const { data: publications } = await db.from("exam_publications")
      .select("stage,is_published").eq("class_id", student.class_id).eq("is_published", true);
    const published = new Set((publications || []).map(p => p.stage));
    const { data: marks, error } = await db.from("mark_entries")
      .select("stage,mark,subjects(name)").eq("student_id", student.id);
    if (error) throw error;

    const stages = ["first_monthly","midterm_exam","second_monthly","final_exam"];
    const results: Record<string, unknown[]> = {};
    for (const stage of stages) {
      if (!published.has(stage)) continue;
      results[stage] = (marks || []).filter(m => m.stage === stage).map(m => ({
        subject: (m.subjects as any)?.name, mark: Number(m.mark)
      }));
    }

    let summary: any = null;
    if (stages.every(stage => published.has(stage))) {
      const subjectNames = ["English","Somali","Arabic","Islamic","History","Geography","Chemistry","Biology","Physics","Math","ICT"];
      const bySubject = new Map<string, Record<string, number>>();
      for (const m of marks || []) {
        const name = (m.subjects as any)?.name;
        if (!name) continue;
        const row = bySubject.get(name) || {};
        row[m.stage] = Number(m.mark);
        bySubject.set(name, row);
      }
      const complete = subjectNames.every(name => {
        const row = bySubject.get(name);
        return row && stages.every(stage => Number.isFinite(row[stage]));
      });
      if (complete) {
        const subjects = subjectNames.map(subject => {
          const r = bySubject.get(subject)!;
          const midterm_total = r.first_monthly + r.midterm_exam;
          const final_total = r.second_monthly + r.final_exam;
          const final_result = (midterm_total + final_total) / 2;
          return {
            subject,
            midterm_total: Number(midterm_total.toFixed(2)),
            final_total: Number(final_total.toFixed(2)),
            final_result: Number(final_result.toFixed(2)),
            status: final_result >= 50 ? "PASS" : "FAIL"
          };
        });
        const midterm_average = subjects.reduce((sum,s) => sum+s.midterm_total,0)/subjects.length;
        const final_average = subjects.reduce((sum,s) => sum+s.final_total,0)/subjects.length;
        const overall_average = (midterm_average+final_average)/2;
        summary = {
          subjects,
          midterm_average: Number(midterm_average.toFixed(2)),
          final_average: Number(final_average.toFixed(2)),
          overall_average: Number(overall_average.toFixed(2)),
          overall_status: overall_average >= 50 ? "PASS" : "FAIL"
        };
      }
    }
    return json({
      student: { student_no: student.student_no, full_name: student.full_name, class_name: (student.classes as any)?.name },
      results,
      summary
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Unable to retrieve results." }, 400);
  }
});
