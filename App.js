import React, { useEffect, useMemo, useState } from "react";
import { supabase, EDGE_BASE } from "./supabaseClient";
import {
  GraduationCap, LayoutDashboard, Users, BookOpen, ClipboardList,
  LogOut, Menu, X, Plus, Copy, Link2, ShieldCheck, RefreshCw,
  Search, Send, CheckCircle2, AlertCircle, LockKeyhole, UserRound,
  FileSpreadsheet, Eye, EyeOff
} from "lucide-react";

const SCHOOL = "ABDALLA IBRAHIM SECONDARY UFEYN";
const CLASSES = ["F1", "F2", "F3", "F4"];
const SUBJECTS = ["English", "Somali", "Arabic", "Islamic", "History", "Geography", "Chemistry", "Biology", "Physics", "Math", "ICT"];
const STAGES = [
  { id: "first_monthly", label: "First Monthly", max: 20 },
  { id: "midterm_exam", label: "Midterm Exam", max: 80 },
  { id: "second_monthly", label: "Second Monthly", max: 20 },
  { id: "final_exam", label: "Final Exam", max: 80 }
];

function Notice({ message, type = "info", onClose }) {
  if (!message) return null;
  return <div className={`notice ${type}`} role="status">
    {type === "error" ? <AlertCircle size={18}/> : <CheckCircle2 size={18}/>}
    <span>{message}</span>
    {onClose && <button className="icon-btn" onClick={onClose}><X size={16}/></button>}
  </div>;
}

function Field({ label, ...props }) {
  return <label className="field"><span>{label}</span><input {...props}/></label>;
}

function SelectField({ label, children, ...props }) {
  return <label className="field"><span>{label}</span><select {...props}>{children}</select></label>;
}

function App() {
  const [page, setPage] = useState("home");
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [teacherToken, setTeacherToken] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentResult, setStudentResult] = useState(null);

  const flash = (message, type = "info") => {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 6000);
  };

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("teacher");
    if (token) {
      setTeacherToken(token);
      setPage("teacher");
      return;
    }
    const pathMatch = window.location.pathname.match(/\/t\/([^/]+)/);
    if (pathMatch) {
      setTeacherToken(pathMatch[1]);
      setPage("teacher");
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) { setProfile(null); return; }
      const { data, error } = await supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
      if (error) flash(error.message, "error");
      setProfile(data);
    }
    loadProfile();
  }, [session]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setPage("home");
    setProfile(null);
  };

  if (page === "teacher") {
    return <TeacherPortal token={teacherToken} flash={flash} notice={notice} />;
  }

  if (page === "student") {
    return <StudentPortal studentId={studentId} setStudentId={setStudentId}
      result={studentResult} setResult={setStudentResult} flash={flash} notice={notice}
      onBack={() => setPage("home")} />;
  }

  if (page === "admin-login" && !session) {
    return <Login onBack={() => setPage("home")} flash={flash} notice={notice}/>;
  }

  if (session && profile?.role === "admin") {
    return <AdminDashboard session={session} profile={profile} signOut={signOut} flash={flash} notice={notice}/>;
  }

  return <main className="landing">
    <div className="landing-top"><div className="brand"><div className="brand-mark"><GraduationCap/></div><div><strong>{SCHOOL}</strong><small>Examination Results Portal</small></div></div><span className="secure-tag"><ShieldCheck size={15}/> Official school portal</span></div>
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">STUDENT • TEACHER • ADMINISTRATION</span>
        <h1>Learning results,<br/><em>made simple.</em></h1>
        <p>A secure place for teachers to submit marks, administrators to publish examinations, and students to view their results.</p>
        <div className="hero-actions">
          <button className="btn primary large" onClick={() => setPage("student")}>Check student results <ClipboardList size={18}/></button>
          <button className="btn ghost large" onClick={() => setPage("admin-login")}>Administrator login <LockKeyhole size={17}/></button>
        </div>
        <div className="hero-note"><ShieldCheck size={16}/> Results appear to students only after the administrator publishes them.</div>
      </div>
      <div className="hero-art">
        <div className="report-card">
          <div className="report-head"><div className="mini-logo"><GraduationCap/></div><div><b>EXAMINATION REPORT</b><small>Student performance</small></div><span className="report-dot"/></div>
          <div className="report-line wide"/><div className="report-line"/>
          <div className="report-subjects">{["English","Mathematics","Physics","Biology"].map((s,i)=><div key={s}><span>{s}</span><b>{["86","78","91","83"][i]}</b></div>)}</div>
          <div className="report-total"><span>Overall average</span><strong>84.5</strong></div>
          <div className="report-pass"><CheckCircle2 size={16}/> PASS</div>
        </div>
        <div className="floating-chip"><CheckCircle2 size={16}/> Results published</div>
      </div>
    </section>
    <section className="portal-cards">
      <button className="portal-card" onClick={() => setPage("student")}><div className="portal-icon blue"><UserRound/></div><b>Student portal</b><span>View published examination results using your Student ID.</span><strong>Open portal <span>↗</span></strong></button>
      <button className="portal-card" onClick={() => flash("Teachers should open the personal access link sent to them by the administrator.")}><div className="portal-icon green"><BookOpen/></div><b>Teacher portal</b><span>Open the personal link provided by the school administrator.</span><strong>Use teacher link <span>↗</span></strong></button>
      <button className="portal-card" onClick={() => setPage("admin-login")}><div className="portal-icon amber"><LayoutDashboard/></div><b>Admin portal</b><span>Manage students, teachers, marks and examination publication.</span><strong>Administrator login <span>↗</span></strong></button>
    </section>
    <footer className="footer"><span>© {new Date().getFullYear()} {SCHOOL}</span><span>Built for mobile and desktop</span></footer>
    {notice && <div className="toast-wrap"><Notice {...notice} onClose={() => setNotice(null)}/></div>}
  </main>;
}

function Login({ onBack, flash, notice }) {
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) flash(error.message, "error");
  }
  return <main className="auth-page">
    <button className="back-link" onClick={onBack}>← Back to home</button>
    <form className="auth-card" onSubmit={submit}>
      <div className="auth-logo"><LockKeyhole/></div><span className="eyebrow">ADMINISTRATION</span><h1>Welcome back</h1><p>Sign in to manage the school results portal.</p>
      <Field label="Administrator email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@school.com"/>
      <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/>
      <button className="btn primary full" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <LockKeyhole size={17}/></button>
      <small className="muted center">Admin accounts are created in Supabase Authentication.</small>
    </form>
    {notice && <div className="toast-wrap"><Notice {...notice}/></div>}
  </main>;
}

function AdminDashboard({ session, profile, signOut, flash, notice }) {
  const [tab,setTab] = useState("overview");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [students,setStudents] = useState([]);
  const [teachers,setTeachers] = useState([]);
  const [classes,setClasses] = useState([]);
  const [assignments,setAssignments] = useState([]);
  const [loading,setLoading] = useState(false);
  const [studentForm,setStudentForm] = useState({ student_no:"", full_name:"", class_name:"F1" });
  const [teacherForm,setTeacherForm] = useState({ full_name:"", subject_id:"", class_id:"" });
  const [assignmentForm,setAssignmentForm] = useState({ teacher_id:"", subject_id:"", class_id:"" });
  const [linkResult,setLinkResult] = useState("");
  const [selectedClass,setSelectedClass] = useState("F1");
  const [selectedStage,setSelectedStage] = useState("first_monthly");
  const [publishState,setPublishState] = useState([]);
  const [subjectRows,setSubjectRows] = useState([]);
  const [search,setSearch] = useState("");

  const refresh = async () => {
    setLoading(true);
    const [s,t,c,a,p,sub] = await Promise.all([
      supabase.from("students").select("*, classes(name)").order("full_name"),
      supabase.from("teachers").select("*").order("full_name"),
      supabase.from("classes").select("*").order("name"),
      supabase.from("teacher_assignments").select("*, teachers(full_name), classes(name), subjects(name)"),
      supabase.from("exam_publications").select("*, classes(name)"),
      supabase.from("subjects").select("*").order("sort_order")
    ]);
    if (s.error || t.error || c.error || a.error || p.error || sub.error) {
      flash([s.error,t.error,c.error,a.error,p.error,sub.error].filter(Boolean).map(x=>x.message).join(" • "), "error");
    }
    setStudents(s.data||[]); setTeachers(t.data||[]); setClasses(c.data||[]);
    setAssignments(a.data||[]); setPublishState(p.data||[]); setSubjectRows(sub.data||[]);
    setLoading(false);
  };
  useEffect(()=>{refresh();},[]);

  async function addStudent(e) {
    e.preventDefault();
    const cls = classes.find(c=>c.name===studentForm.class_name);
    if (!cls) return flash("Class list is missing. Run the database setup SQL first.", "error");
    const {error}=await supabase.from("students").insert({student_no:studentForm.student_no.trim(),full_name:studentForm.full_name.trim(),class_id:cls.id});
    if(error) return flash(error.message,"error");
    setStudentForm({student_no:"",full_name:"",class_name:"F1"}); flash("Student added."); refresh();
  }

  async function addTeacher(e) {
    e.preventDefault();
    const cls=classes.find(c=>c.name===teacherForm.class_id);
    if(!cls) return flash("Please choose a class.","error");
    const raw = new Uint8Array(32); crypto.getRandomValues(raw);
    const token = Array.from(raw,b=>b.toString(16).padStart(2,"0")).join("");
    const tokenHash = await sha256(token);
    const {data:teacher,error}=await supabase.from("teachers").insert({full_name:teacherForm.full_name.trim(),active:true}).select().single();
    if(error) return flash(error.message,"error");
    const {error:assignError}=await supabase.from("teacher_assignments").insert({teacher_id:teacher.id,class_id:cls.id,subject_id:teacherForm.subject_id});
    if(assignError) { await supabase.from("teachers").delete().eq("id",teacher.id); return flash(assignError.message,"error"); }
    const {error:linkError}=await supabase.from("teacher_links").insert({teacher_id:teacher.id,token_hash:tokenHash,active:true});
    if(linkError) return flash(linkError.message,"error");
    const link = `${window.location.origin}/?teacher=${token}`;
    setLinkResult(link);
    setTeacherForm({full_name:"",subject_id:"",class_id:""});
    flash("Teacher created. Copy and send the personal link securely.");
    refresh();
  }

  async function revokeTeacher(id) {
    const {error}=await supabase.from("teachers").update({active:false}).eq("id",id);
    if(error) return flash(error.message,"error");
    await supabase.from("teacher_links").update({active:false}).eq("teacher_id",id);
    flash("Teacher access deactivated."); refresh();
  }

  async function addAssignment(e) {
    e.preventDefault();
    const cls=classes.find(c=>c.name===assignmentForm.class_id);
    if(!assignmentForm.teacher_id || !cls || !assignmentForm.subject_id) return flash("Choose a teacher, subject and class.","error");
    const {error}=await supabase.from("teacher_assignments").insert({
      teacher_id:assignmentForm.teacher_id,class_id:cls.id,subject_id:assignmentForm.subject_id
    });
    if(error) return flash(error.message,"error");
    setAssignmentForm({teacher_id:"",subject_id:"",class_id:""});
    flash("Additional class/subject assignment added."); refresh();
  }

  async function publishStage() {
    const cls=classes.find(c=>c.name===selectedClass);
    if(!cls) return flash("Class not found.","error");
    const expectedSubjects = subjectRows.length || SUBJECTS.length;
    const {data:studentsInClass,error:se}=await supabase.from("students").select("id").eq("class_id",cls.id);
    if(se) return flash(se.message,"error");
    if(!studentsInClass?.length) return flash("There are no students registered in this class.","error");
    const {data:marks,error:me}=await supabase.from("mark_entries").select("student_id,subject_id").eq("stage",selectedStage).in("student_id",studentsInClass.map(x=>x.id));
    if(me) return flash(me.message,"error");
    const required = studentsInClass.length * expectedSubjects;
    const unique = new Set((marks||[]).map(m=>`${m.student_id}:${m.subject_id}`)).size;
    if(unique < required) return flash(`Cannot publish yet: ${unique} of ${required} student-subject marks are saved for this stage.`,"error");
    const {error}=await supabase.from("exam_publications").upsert({class_id:cls.id,stage:selectedStage,is_published:true,published_at:new Date().toISOString(),published_by:session.user.id},{onConflict:"class_id,stage"});
    if(error) return flash(error.message,"error");
    flash(`${STAGES.find(x=>x.id===selectedStage)?.label} published for ${selectedClass}.`);
    refresh();
  }

  async function unpublishStage() {
    const cls=classes.find(c=>c.name===selectedClass);
    if(!cls) return;
    const {error}=await supabase.from("exam_publications").update({is_published:false,published_at:null}).eq("class_id",cls.id).eq("stage",selectedStage);
    if(error) return flash(error.message,"error");
    flash("Publication withdrawn."); refresh();
  }

  const nav=[["overview","Overview",LayoutDashboard],["students","Students",Users],["teachers","Teachers",UserRound],["publication","Publish results",Send]];
  const currentPublication=publishState.find(p=>p.classes?.name===selectedClass && p.stage===selectedStage);
  const filteredStudents=students.filter(s=>(s.full_name+" "+s.student_no+" "+(s.classes?.name||"")).toLowerCase().includes(search.toLowerCase()));

  return <div className="admin-shell">
    <aside className={`sidebar ${mobileOpen?"open":""}`}>
      <div className="side-brand"><div className="brand-mark"><GraduationCap/></div><div><b>School Portal</b><small>Administrator</small></div><button className="icon-btn side-close" onClick={()=>setMobileOpen(false)}><X/></button></div>
      <div className="side-label">WORKSPACE</div>
      {nav.map(([id,label,Icon])=><button key={id} className={`nav-item ${tab===id?"active":""}`} onClick={()=>{setTab(id);setMobileOpen(false);}}><Icon size={18}/>{label}</button>)}
      <div className="side-bottom"><div className="admin-user"><div className="avatar">{(profile?.full_name||session.user.email||"A")[0].toUpperCase()}</div><div><b>{profile?.full_name||"Administrator"}</b><small>{session.user.email}</small></div></div><button className="nav-item logout" onClick={signOut}><LogOut size={18}/> Sign out</button></div>
    </aside>
    <main className="admin-main">
      <header className="admin-top"><button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button><div><small>ADMINISTRATION / {tab.toUpperCase()}</small><h1>{nav.find(x=>x[0]===tab)?.[1]||"Overview"}</h1></div><button className="btn soft" onClick={refresh}><RefreshCw size={16}/> Refresh</button></header>
      {notice&&<Notice {...notice} onClose={()=>{}}/>}
      {tab==="overview"&&<section className="content">
        <div className="welcome-panel"><div><span className="eyebrow">SCHOOL MANAGEMENT</span><h2>Welcome to your dashboard</h2><p>Manage your school's students, teachers and examination results.</p></div><div className="welcome-icon"><GraduationCap/></div></div>
        <div className="stats-grid"><Stat label="Registered students" value={students.length} icon={Users}/><Stat label="Teachers" value={teachers.length} icon={UserRound}/><Stat label="Classes" value={classes.length} icon={BookOpen}/><Stat label="Subjects" value={subjectRows.length} icon={ClipboardList}/></div>
        <div className="panel"><div className="panel-heading"><div><h3>Examination stages</h3><p>Each examination can be published separately for each class.</p></div></div><div className="stage-grid">{STAGES.map(s=><div className="stage-card" key={s.id}><span>{s.label}</span><b>/{s.max}</b><small>Marks component</small></div>)}</div></div>
      </section>}
      {tab==="students"&&<section className="content two-col">
        <div className="panel"><div className="panel-heading"><div><h3>Add a student</h3><p>Register each student once.</p></div></div>
          <form onSubmit={addStudent} className="form-stack"><Field label="Student ID" required value={studentForm.student_no} onChange={e=>setStudentForm({...studentForm,student_no:e.target.value})} placeholder="e.g. AB001"/><Field label="Full name" required value={studentForm.full_name} onChange={e=>setStudentForm({...studentForm,full_name:e.target.value})} placeholder="Student full name"/><SelectField label="Class" value={studentForm.class_name} onChange={e=>setStudentForm({...studentForm,class_name:e.target.value})}>{CLASSES.map(c=><option key={c}>{c}</option>)}</SelectField><button className="btn primary"><Plus size={17}/> Add student</button></form>
        </div>
        <div className="panel"><div className="panel-heading"><div><h3>Student directory</h3><p>{students.length} registered students</p></div></div><div className="search-box"><Search size={16}/><input placeholder="Search name or ID" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="table-wrap"><table><thead><tr><th>Student</th><th>ID</th><th>Class</th></tr></thead><tbody>{filteredStudents.map(s=><tr key={s.id}><td>{s.full_name}</td><td>{s.student_no}</td><td>{s.classes?.name}</td></tr>)}</tbody></table>{!filteredStudents.length&&<p className="empty">No students found.</p>}</div></div>
      </section>}
      {tab==="teachers"&&<section className="content two-col">
        <div className="panel"><div className="panel-heading"><div><h3>Create teacher access</h3><p>A private link is generated for each teacher.</p></div></div>
          <form onSubmit={addTeacher} className="form-stack"><Field label="Teacher full name" required value={teacherForm.full_name} onChange={e=>setTeacherForm({...teacherForm,full_name:e.target.value})} placeholder="Teacher name"/><SelectField label="Assigned subject" required value={teacherForm.subject_id} onChange={e=>setTeacherForm({...teacherForm,subject_id:e.target.value})}><option value="">Choose subject</option>{subjectRows.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</SelectField><SelectField label="Assigned class" required value={teacherForm.class_id} onChange={e=>setTeacherForm({...teacherForm,class_id:e.target.value})}><option value="">Choose class</option>{classes.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</SelectField><button className="btn primary"><Link2 size={17}/> Create teacher & link</button></form>
          {linkResult&&<div className="link-result"><b>Copy this link and send it privately:</b><code>{linkResult}</code><button className="btn soft full" onClick={()=>{navigator.clipboard.writeText(linkResult);flash("Teacher link copied.");}}><Copy size={16}/> Copy teacher link</button><small>The link is a secret credential. Anyone who receives it can use it until revoked.</small></div>}
        </div>
        <div className="panel"><div className="panel-heading"><div><h3>Teacher accounts</h3><p>{teachers.length} teachers registered</p></div></div><div className="teacher-list">{teachers.map(t=><div className="teacher-row" key={t.id}><div className="avatar">{t.full_name?.[0]?.toUpperCase()||"T"}</div><div className="teacher-info"><b>{t.full_name}</b><small>{assignments.filter(a=>a.teacher_id===t.id).map(a=>`${a.subjects?.name||""} · ${a.classes?.name||""}`).join(", ")||"No assignment"}</small></div><span className={`status ${t.active?"on":"off"}`}>{t.active?"Active":"Inactive"}</span>{t.active&&<button className="btn tiny danger" onClick={()=>revokeTeacher(t.id)}>Revoke</button>}</div>)}{!teachers.length&&<p className="empty">No teachers added yet.</p>}</div></div>
        <div className="panel"><div className="panel-heading"><div><h3>Assign another class or subject</h3><p>A teacher can receive more than one class/subject assignment.</p></div></div><form onSubmit={addAssignment} className="form-stack"><SelectField label="Teacher" required value={assignmentForm.teacher_id} onChange={e=>setAssignmentForm({...assignmentForm,teacher_id:e.target.value})}><option value="">Choose teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.full_name}</option>)}</SelectField><SelectField label="Subject" required value={assignmentForm.subject_id} onChange={e=>setAssignmentForm({...assignmentForm,subject_id:e.target.value})}><option value="">Choose subject</option>{subjectRows.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</SelectField><SelectField label="Class" required value={assignmentForm.class_id} onChange={e=>setAssignmentForm({...assignmentForm,class_id:e.target.value})}><option value="">Choose class</option>{classes.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</SelectField><button className="btn soft"><Plus size={16}/> Add assignment</button></form></div>
      </section>}
      {tab==="publication"&&<section className="content">
        <div className="panel"><div className="panel-heading"><div><h3>Publish examination results</h3><p>Choose a class and publish each stage separately after all marks are entered.</p></div></div>
          <div className="publish-controls"><SelectField label="Class" value={selectedClass} onChange={e=>setSelectedClass(e.target.value)}>{classes.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</SelectField><SelectField label="Examination stage" value={selectedStage} onChange={e=>setSelectedStage(e.target.value)}>{STAGES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</SelectField></div>
          <div className="publish-status"><div><span className="muted">Selected publication status</span><h2>{currentPublication?.is_published?"Published":"Not published"}</h2><p>{currentPublication?.published_at?`Published on ${new Date(currentPublication.published_at).toLocaleString()}`:"Students cannot see this stage until you publish it."}</p></div><span className={`status ${currentPublication?.is_published?"on":"off"}`}>{currentPublication?.is_published?"LIVE":"DRAFT"}</span></div>
          <div className="button-row"><button className="btn primary" onClick={publishStage}><Send size={17}/> Publish selected examination</button>{currentPublication?.is_published&&<button className="btn danger-outline" onClick={unpublishStage}>Unpublish</button>}</div>
          <div className="info-box"><ShieldCheck size={18}/><span>Publication is separate for every class and examination stage. The system checks that every student has a saved mark for every subject before publishing.</span></div>
        </div>
        <div className="panel"><h3>Publication overview</h3><div className="table-wrap"><table><thead><tr><th>Class</th><th>Examination</th><th>Status</th></tr></thead><tbody>{classes.flatMap(c=>STAGES.map(s=>{const p=publishState.find(x=>x.class_id===c.id&&x.stage===s.id);return <tr key={c.id+s.id}><td>{c.name}</td><td>{s.label}</td><td><span className={`status ${p?.is_published?"on":"off"}`}>{p?.is_published?"Published":"Draft"}</span></td></tr>}))}</tbody></table></div></div>
      </section>}
      <footer className="admin-footer">{SCHOOL} · Administration</footer>
    </main>
  </div>;
}

function Stat({label,value,icon:Icon}) { return <div className="stat-card"><div><small>{label}</small><strong>{value}</strong></div><span><Icon/></span></div>; }

function TeacherPortal({ token, flash, notice }) {
  const [data,setData]=useState(null);
  const [stage,setStage]=useState("first_monthly");
  const [marks,setMarks]=useState({});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [assignmentId,setAssignmentId]=useState("");
  const assignment=data?.assignments?.find(a=>a.id===assignmentId)||data?.assignments?.[0];

  useEffect(()=>{load();},[token]);
  async function callApi(body) {
    const res=await fetch(`${EDGE_BASE}/teacher-portal`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,token})});
    const json=await res.json(); if(!res.ok) throw new Error(json.error||"Teacher access failed."); return json;
  }
  async function load() {
    setLoading(true);setError("");
    try { const result=await callApi({action:"get-data"});setData(result);if(result.assignments?.[0])setAssignmentId(result.assignments[0].id); }
    catch(e){setError(e.message);}
    setLoading(false);
  }
  useEffect(()=>{
    if(!data || !assignment) return;
    const saved={};
    (data.marks||[]).filter(m=>m.subject_id===assignment.subject_id && m.stage===stage)
      .forEach(m=>{saved[m.student_id]=String(m.mark);});
    setMarks(saved);
  },[data,assignmentId,stage]);

  async function save() {
    if(!assignment) return;
    const subjectId=assignment.subject_id;
    const entries=Object.entries(marks).filter(([studentId,v])=>v!==""&&v!==undefined).map(([student_id,mark])=>({student_id,subject_id:subjectId,stage,mark:Number(mark)}));
    if(!entries.length) return flash("Enter at least one mark.","error");
    setSaving(true);
    try { await callApi({action:"save-marks",entries}); flash("Marks saved successfully."); await load(); }
    catch(e){flash(e.message,"error");}
    setSaving(false);
  }
  if(loading) return <TeacherShell><div className="loading-card">Loading your teacher workspace…</div></TeacherShell>;
  if(error) return <TeacherShell><div className="error-card"><LockKeyhole size={30}/><h2>Teacher link unavailable</h2><p>{error}</p><small>Ask the school administrator to check or regenerate your personal link.</small></div></TeacherShell>;
  return <TeacherShell>
    <div className="teacher-welcome"><span className="eyebrow">TEACHER WORKSPACE</span><h1>Welcome, {data.teacher.full_name}</h1><p>Enter marks for your assigned subject and classes.</p></div>
    <div className="teacher-controls"><SelectField label="Your class and subject" value={assignment?.id||""} onChange={e=>{setAssignmentId(e.target.value);setMarks({});}}>{data.assignments.map(a=><option key={a.id} value={a.id}>{a.class_name} — {a.subject_name}</option>)}</SelectField><SelectField label="Examination stage" value={stage} onChange={e=>setStage(e.target.value)}>{STAGES.map(s=><option key={s.id} value={s.id}>{s.label} (/{s.max})</option>)}</SelectField></div>
    {assignment&&<div className="panel"><div className="panel-heading"><div><h3>{assignment.subject_name} · {assignment.class_name}</h3><p>Enter a mark from 0 to {STAGES.find(s=>s.id===stage).max} for each student.</p></div><span className="status on">Assigned to you</span></div>
      <div className="mark-list">{(data.students||[]).filter(s=>s.class_id===assignment.class_id).map((s,i)=><div className="mark-row" key={s.id}><div className="student-number">{i+1}</div><div className="mark-student"><b>{s.full_name}</b><small>{s.student_no}</small></div><input aria-label={`Mark for ${s.full_name}`} type="number" min="0" max={STAGES.find(x=>x.id===stage).max} step="0.5" placeholder="—" value={marks[s.id]??""} onChange={e=>setMarks({...marks,[s.id]:e.target.value})}/></div>)}</div>
      <button className="btn primary full" onClick={save} disabled={saving}>{saving?"Saving marks…":"Save marks"} <CheckCircle2 size={17}/></button>
    </div>}
    {notice&&<Notice {...notice}/>}
  </TeacherShell>;
}

function TeacherShell({children}) {
  return <main className="teacher-page"><header className="teacher-header"><div className="brand"><div className="brand-mark"><GraduationCap/></div><div><strong>{SCHOOL}</strong><small>Teacher mark entry</small></div></div><span className="secure-tag"><ShieldCheck size={15}/> Private access</span></header><section className="teacher-content">{children}</section><footer className="footer">{SCHOOL} · Teacher workspace</footer></main>;
}

function StudentPortal({ studentId,setStudentId,result,setResult,flash,notice,onBack }) {
  const [loading,setLoading]=useState(false);
  async function lookup(e) {
    e.preventDefault();setLoading(true);setResult(null);
    try {
      const response=await fetch(`${EDGE_BASE}/student-result`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({student_id:studentId.trim()})});
      const json=await response.json(); if(!response.ok) throw new Error(json.error||"Student result not found.");
      setResult(json);
    } catch(e){flash(e.message,"error");}
    setLoading(false);
  }
  return <main className="student-page"><header className="student-header"><button className="back-link" onClick={onBack}>← Home</button><div className="brand"><div className="brand-mark"><GraduationCap/></div><div><strong>{SCHOOL}</strong><small>Student results</small></div></div></header>
    <section className="student-content"><div className="student-intro"><span className="eyebrow">STUDENT PORTAL</span><h1>Your hard work,<br/><em>your results.</em></h1><p>Enter your Student ID to view examinations published by the school.</p></div>
      <form className="student-search panel" onSubmit={lookup}><Field label="Student ID" required value={studentId} onChange={e=>setStudentId(e.target.value)} placeholder="Enter your student ID"/><button className="btn primary full" disabled={loading}>{loading?"Checking…":"View my results"} <ClipboardList size={17}/></button><small className="muted">Only published examination stages are displayed.</small></form>
      {result&&<div className="panel result-panel"><div className="result-title"><div><span className="eyebrow">OFFICIAL RESULT</span><h2>{result.student.full_name}</h2><p>{result.student.student_no} · {result.student.class_name}</p></div><span className="status on">Verified</span></div>
        {STAGES.map(stage=>{const stageData=result.results?.[stage.id];return <div className="result-stage" key={stage.id}><div className="stage-title"><b>{stage.label}</b><span className="status on">Published</span></div>{stageData?<div className="table-wrap"><table><thead><tr><th>Subject</th><th>Mark</th></tr></thead><tbody>{stageData.map(r=><tr key={r.subject}><td>{r.subject}</td><td>{r.mark}</td></tr>)}</tbody></table></div>:<p className="muted">No marks are available for this published stage yet.</p>}</div>;})}
        {result.summary&&<div className="summary-report"><div className="summary-heading"><div><span className="eyebrow">FINAL PERFORMANCE</span><h3>Overall examination report</h3></div><span className={`status ${result.summary.overall_status==="PASS"?"on":"off"}`}>{result.summary.overall_status}</span></div><div className="average-grid"><div><small>Midterm Average</small><b>{result.summary.midterm_average}</b></div><div><small>Final Average</small><b>{result.summary.final_average}</b></div><div><small>Overall Average</small><b>{result.summary.overall_average}</b></div></div><div className="table-wrap"><table><thead><tr><th>Subject</th><th>Midterm /100</th><th>Final /100</th><th>Final result</th><th>Status</th></tr></thead><tbody>{result.summary.subjects.map(s=><tr key={s.subject}><td>{s.subject}</td><td>{s.midterm_total}</td><td>{s.final_total}</td><td>{s.final_result}</td><td><span className={`status ${s.status==="PASS"?"on":"off"}`}>{s.status}</span></td></tr>)}</tbody></table></div><small className="muted">Final subject result = (Midterm total + Final total) ÷ 2. PASS mark: 50.</small></div>}
      </div>}
      {notice&&<Notice {...notice}/>}
    </section><footer className="footer">{SCHOOL} · Student portal</footer>
  </main>;
}

async function sha256(value) {
  const bytes=new TextEncoder().encode(value);
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}

export default App;
