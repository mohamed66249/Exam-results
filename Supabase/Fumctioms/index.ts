import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function hashToken(token: string) {
  const data = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = createClient(url, serviceKey);
  try {
    const body = await req.json();
    const token = String(body.token || "");
    if (token.length < 48) return json({ error: "Invalid teacher link." }, 401);

    const token_hash = await hashToken(token);
    const { data: link } = await db.from("teacher_links").select("teacher_id,active").eq("token_hash", token_hash).maybeSingle();
    if (!link || !link.active) return json({ error: "This teacher link is invalid or has been revoked." }, 401);
    const { data: teacher } = await db.from("teachers").select("id,full_name,active").eq("id", link.teacher_id).single();
    if (!teacher?.active) return json({ error: "Teacher access has been deactivated." }, 403);

    const { data: assignments, error: ae } = await db.from("teacher_assignments")
      .select("id,class_id,subject_id,classes(name),subjects(name)")
      .eq("teacher_id", teacher.id);
    if (ae) throw ae;

    if (body.action === "get-data") {
      const classIds = [...new Set((assignments || []).map(a => a.class_id))];
      const { data: students, error: se } = classIds.length
        ? await db.from("students").select("id,student_no,full_name,class_id").in("class_id", classIds).order("full_name")
        : { data: [], error: null };
      if (se) throw se;
      const { data: existingMarks } = await db.from("mark_entries").select("student_id,subject_id,stage,mark")
        .in("subject_id", (assignments || []).map(a => a.subject_id));
      return json({
        teacher,
        assignments: (assignments || []).map(a => ({
          id: a.id, class_id: a.class_id, subject_id: a.subject_id,
          class_name: (a.classes as any)?.name, subject_name: (a.subjects as any)?.name
        })),
        students: students || [],
        marks: existingMarks || []
      });
    }

    if (body.action === "save-marks") {
      if (!Array.isArray(body.entries) || body.entries.length === 0) return json({ error: "No marks supplied." }, 400);
      const allowedStages: Record<string, number> = {
        first_monthly: 20, midterm_exam: 80, second_monthly: 20, final_exam: 80
      };
      const allowed = new Set((assignments || []).map(a => `${a.class_id}:${a.subject_id}`));
      const studentIds = [...new Set(body.entries.map((e: any) => String(e.student_id)))];
      const { data: students, error: studentError } = await db.from("students").select("id,class_id").in("id", studentIds);
      if (studentError) throw studentError;
      const classByStudent = new Map((students || []).map(s => [s.id, s.class_id]));
      const rows = body.entries.map((entry: any) => {
        const stage = String(entry.stage || body.stage || "");
        const mark = Number(entry.mark);
        const student_id = String(entry.student_id || "");
        const subject_id = String(entry.subject_id || "");
        if (!(stage in allowedStages) || !Number.isFinite(mark) || mark < 0 || mark > allowedStages[stage]) {
          throw new Error("A mark is outside the allowed range.");
        }
        if (!classByStudent.has(student_id) || !allowed.has(`${classByStudent.get(student_id)}:${subject_id}`)) {
          throw new Error("You are not assigned to this student's class and subject.");
        }
        return { student_id, subject_id, stage, mark, submitted_by: teacher.id, updated_at: new Date().toISOString() };
      });
      const { error } = await db.from("mark_entries").upsert(rows, { onConflict: "student_id,subject_id,stage" });
      if (error) throw error;
      return json({ success: true, saved: rows.length });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Unexpected error." }, 400);
  }
});
