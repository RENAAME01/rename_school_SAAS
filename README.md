# rename_school_SAAS

Multi-school SaaS School Management System (School ERP) built with **React 19**, **Vite 6**, **Tailwind CSS v4**, and **Supabase (PostgreSQL + Auth + Row Level Security)**.

## Overview

**rename_school_SAAS** lets multiple schools run on a single platform while keeping every school's classes, students, teachers, attendance, marks, timetables, homework, fees, and parent records strictly isolated at the database level via `school_id` and PostgreSQL Row Level Security (RLS).

- **Blank-Start Multi-Tenancy**: Every school starts completely blank—no classes, sections, subjects, periods, students, or fees are pre-hardcoded. Each school's Principal (`school_admin`) configures their own structure dynamically.
- **Auto Mode Detection**: Runs in **Demo Mode** automatically when `.env` is absent, and switches to **Live Production Mode** automatically once `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured.

### User Roles & Modules (`v1.1.3`)
- **Platform Super Admin**: Platform analytics, School Onboarding (add/approve/suspend), SaaS Subscription Plans, and Platform Audit Logs.
- **School Admin (Principal)**: Dynamic Academic Setup (Classes, Sections, Subjects, Bell Schedule), Student Management (auto `student_code` + CSV bulk import), Daily & Bulk Attendance, Teacher Management & Class-Subject Assignments, Weekly Timetable Builder (with teacher conflict detection), Exams/Marks/Printable Report Cards, Parents & Multi-Child Linking, School Notices, Fee Invoices & Printable Receipts, and 1-Click CSV Reports.
- **Teacher**: Live assigned classes dashboard, Daily Attendance, Exam Marks Entry, and Homework publishing & grading.
- **Student**: Dashboard with live Bell Schedule, Published Results & Printable Report Card, Weekly Timetable, and Online Homework Submissions.
- **Parent**: Multi-child switcher for Attendance History, Child Report Cards, and Fee Dues & Payment Status.

---

## Mode 1: Demo Mode (Local Testing — No Supabase Required)

Use Demo Mode to explore all 5 role portals and test multi-school isolation locally without setting up a database.

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Start the local dev server**
   ```bash
   npm run dev
   ```
3. **Open in browser**: Visit the local URL printed in your terminal (usually `http://localhost:5173`).
   > Do not open `index.html` by double-clicking it—Vite must serve the app.
4. **Log in with 1-Click Demo Cards**:
   - On the login screen, click any of the 5 role cards (**Super Admin**, **School Admin**, **Teacher**, **Student**, or **Parent**).
   - In the sidebar, use the **Active Tenant (`school_id`)** dropdown to switch between sample schools and verify that each school's data stays completely separate.
5. **Recommended End-to-End Demo Walkthrough**:
   1. Log in as **School Admin** → open **Academic Setup** → add Classes, Sections, Subjects, and Bell Schedule periods/breaks.
   2. Open **Students** → add students (or upload the downloadable CSV template) to generate permanent `student_code` IDs.
   3. Open **Teachers** → add teachers and assign them to Classes, Sections, and Subjects.
   4. Open **Daily Attendance**, **Timetable**, **Exams & Marks**, **Parents & Notices**, and **Fees & Finance** to test live workflows, printable report cards, fee receipts, and CSV exports.
   5. Switch roles (**Teacher**, **Student**, **Parent**) to see the exact same school data reflected across portals.

> **Where is Demo data stored?** In Demo Mode, data is saved per `school_id` in your browser's `localStorage`. Clearing browser site data resets Demo Mode back to a blank state.

---

## Mode 2: Actual Production Mode (Real Schools — Live Supabase + Hosting)

Follow these steps to run **rename_school_SAAS** with a real PostgreSQL database, real user accounts, and strict database-level security.

### Step 1: Set Up Supabase Database & RLS
1. Create a free or paid project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the migration files **in this exact order**:
   1. `supabase/migrations/001_initial_schema.sql` *(24 core multi-tenant tables + indexes + auth profile trigger)*
   2. `supabase/migrations/002_rls_policies.sql` *(strict `school_id` + role Row Level Security policies)*
   3. `supabase/migrations/003_school_periods.sql` *(dynamic `school_periods` table + `timetables.period_id` + RLS)*
   4. `supabase/migrations/004_audit_logs_rls.sql` *(Tamper-proof PostgreSQL `SECURITY DEFINER` audit triggers + Supabase Realtime live sync)*
   5. `supabase/migrations/005_security_hardening.sql` *(Idempotent RLS security patch for existing DBs: suspended-school check, `submissions` `school_id` check, DB-level `notices` audience filter)*
   - *(Optional, for testing only)*: Skip `supabase/seed.sql` in production so your live database starts clean.

### Step 2: Create Your First Platform Super Admin
1. In Supabase Dashboard → **Authentication → Users**, click **Add User** and create your owner email & password.
2. Run the following query in the **SQL Editor** (replace with your email) to grant Super Admin access:
   ```sql
   UPDATE public.profiles
   SET is_super_admin = true
   WHERE email = 'your-owner-email@yourdomain.com';
   ```
3. To onboard a real school's Principal (`school_admin`), create their Auth user, add the school in `public.schools` (or via Super Admin → Schools), and insert their active row in `public.school_memberships` with `role = 'school_admin'`.

### Step 3: Configure Environment Variables
1. Create a `.env` file in the project root:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   *(Find both values in Supabase Dashboard → Project Settings → API. Never commit `.env` to Git.)*
2. Restart `npm run dev` — the top-right badge automatically changes from **Demo Mode** to **Supabase Live**, and the login page uses real Supabase Email/Password authentication.

### Step 4: Build & Deploy to Production (Vercel / Netlify)
1. Verify the production build locally:
   ```bash
   npm run build
   npm run preview
   ```
2. Push this repository to GitHub and import it into **Vercel** or **Netlify**:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting dashboard.
3. In Supabase Dashboard → **Authentication → URL Configuration**, add your live production domain (e.g. `https://your-school-erp.vercel.app`) to **Site URL** and **Redirect URLs**.

---

## Project Structure

```text
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql   # Multi-tenant tables & indexes
│   │   ├── 002_rls_policies.sql     # Strict school_id & role RLS policies
│   │   ├── 003_school_periods.sql   # Dynamic school bell schedule & RLS
│   │   ├── 004_audit_logs_rls.sql   # Tamper-proof audit triggers + Realtime sync
│   │   └── 005_security_hardening.sql # Suspended-school, submissions & notices RLS patch
│   └── seed.sql                     # Optional sample schools for testing
├── src/
│   ├── components/                  # Reusable layout, stat cards, badges
│   ├── context/                     # Auth, Academic Setup, SchoolData & Operations contexts
│   ├── lib/                         # Supabase client & demo multi-school data
│   ├── pages/                       # Full 5-role ERP modules (zero placeholders)
│   ├── routes/                      # Protected route guards
│   └── styles/                      # Tailwind CSS v4 entry
└── package.json
```

## Author
Created by **Karan**. Licensed under the [MIT License](LICENSE).
