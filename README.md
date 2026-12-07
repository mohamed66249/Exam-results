# Abdalla Ibrahim Secondary UFEYN — Results Portal

A mobile-friendly React + Vite + Supabase starter project with:
- Admin sign-in and dashboard
- Student registration
- Teacher records and personal teacher links (no teacher number/PIN)
- Teacher subject/class mark entry
- Four separate exam stages and publication controls
- Student ID lookup for published results
- Database SQL and Supabase Edge Functions

## 1. Supabase setup

This project is configured with the Supabase project URL and publishable key supplied by the school.

The browser uses the **publishable key** only. Never put a `service_role` key in `src/`, `App.js`, GitHub, or any browser code.

1. Open the Supabase project.
2. Open **SQL Editor**.
3. Create a new query.
4. Paste and run `supabase/schema.sql`.
5. Go to **Authentication → Users** and create the administrator account.
6. Copy that user's UUID.
7. In SQL Editor, run this command, replacing the UUID and name:

```sql
insert into public.profiles (id, full_name, role)
values ('PASTE-ADMIN-USER-UUID-HERE', 'School Administrator', 'admin');
```

The profile is what grants admin access. Do not create public admin accounts.

## 2. Deploy the Edge Functions

Teacher personal links and student ID lookup must run on the server. They use the Supabase service-role secret on the server only.

Install Supabase CLI on a computer, or use the Supabase CLI from a trusted development environment. From this project folder:

```bash
supabase login
supabase link --project-ref bjcazcwwbppusgwkbrci
supabase functions deploy teacher-portal
supabase functions deploy student-result
```

Set the function secrets in Supabase (Project Settings → Edge Functions → Secrets, or CLI):

```bash
supabase secrets set SUPABASE_URL=https://bjcazcwwbppusgwkbrci.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_SECRET
```

The service-role secret is available in your Supabase project API settings. Keep it private. Never paste it into GitHub or this website's frontend.

## 3. Run the website

Install Node.js on a computer:

```bash
npm install
npm run dev
```

Vite will show a local URL. Open it in a browser.

For a production build:

```bash
npm run build
```

The deployable website is generated in the `dist` folder. It can be hosted on Cloudflare Pages, Netlify, or another static host.

## 4. Upload to GitHub

1. Create a new GitHub repository.
2. Upload the project files (or upload the ZIP and extract it first).
3. Do not upload `.env` files or service-role secrets.
4. Deploy the repository using a static host with build command `npm run build` and output directory `dist`.

## 5. School grading rules

The app uses these four mark components:
- First Monthly: /20
- Midterm Exam: /80
- Second Monthly: /20
- Final Exam: /80

The intended calculations are:
- Midterm subject total = First Monthly + Midterm Exam (out of 100)
- Final subject total = Second Monthly + Final Exam (out of 100)
- Final subject result = (Midterm subject total + Final subject total) / 2
- Midterm Average = average of 11 midterm subject totals
- Final Average = average of 11 final subject totals
- Overall Average = (Midterm Average + Final Average) / 2
- PASS threshold = 50

When all four stages are published and all 11 subjects have all four marks, the student page also calculates subject midterm totals, subject final totals, final subject results, Midterm Average, Final Average and Overall Average. It preserves two decimal places.

## 6. Important security and operational notes

- Teacher links are bearer credentials: anyone who gets a link can use it until the administrator revokes the teacher.
- Share each teacher link privately. Revoke the teacher record to disable access.
- Student ID-only lookup is convenient but not strong identity verification. Someone who knows or guesses another student's ID may see that student's published results. For sensitive records, add a second verification factor or a parent/student login.
- The publication check verifies that a mark row exists for each student-subject pair in the selected stage. The administrator should still review mark accuracy before publishing.
- Do not use this starter for live student records until you have tested the policies, Edge Functions, backup and restore process, and publication workflow with dummy data.
- Admin can give one teacher multiple class/subject assignments using the “Assign another class or subject” form in the Teachers section.
- This is a starter implementation, not a certified school information system. Have a trusted developer review security and calculations before production use.
