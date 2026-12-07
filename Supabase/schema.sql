-- ABDALLA IBRAHIM SECONDARY UFEYN
-- Run this entire file in Supabase SQL Editor.
-- This creates the database structure, starter classes/subjects and RLS policies.
-- IMPORTANT: Keep RLS enabled. Never expose your service_role key in the frontend.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Administrator',
  role text not null default 'admin' check (role in ('admin'))
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name in ('F1','F2','F3','F4'))
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  student_no text not null unique,
  full_name text not null,
  class_id uuid not null references public.classes(id),
  created_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unique(teacher_id,class_id,subject_id)
);

create table if not exists public.teacher_links (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  token_hash text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.mark_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id),
  stage text not null check (stage in ('first_monthly','midterm_exam','second_monthly','final_exam')),
  mark numeric(5,2) not null check (mark >= 0),
  submitted_by uuid references public.teachers(id),
  updated_at timestamptz not null default now(),
  unique(student_id,subject_id,stage)
);

create table if not exists public.exam_publications (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  stage text not null check (stage in ('first_monthly','midterm_exam','second_monthly','final_exam')),
  is_published boolean not null default false,
  published_at timestamptz,
  published_by uuid references auth.users(id),
  unique(class_id,stage)
);

insert into public.classes(name) values ('F1'),('F2'),('F3'),('F4')
on conflict (name) do nothing;

insert into public.subjects(name,sort_order) values
('English',1),('Somali',2),('Arabic',3),('Islamic',4),('History',5),
('Geography',6),('Chemistry',7),('Biology',8),('Physics',9),('Math',10),('ICT',11)
on conflict (name) do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$
  select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin');
$$;

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.teacher_links enable row level security;
alter table public.mark_entries enable row level security;
alter table public.exam_publications enable row level security;

drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage classes" on public.classes;
create policy "Admins manage classes" on public.classes for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage subjects" on public.subjects;
create policy "Admins manage subjects" on public.subjects for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage students" on public.students;
create policy "Admins manage students" on public.students for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage teachers" on public.teachers;
create policy "Admins manage teachers" on public.teachers for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage assignments" on public.teacher_assignments;
create policy "Admins manage assignments" on public.teacher_assignments for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage teacher links" on public.teacher_links;
create policy "Admins manage teacher links" on public.teacher_links for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage marks" on public.mark_entries;
create policy "Admins manage marks" on public.mark_entries for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage publications" on public.exam_publications;
create policy "Admins manage publications" on public.exam_publications for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- No anonymous table access is granted. Teacher and student access goes through Edge Functions.
