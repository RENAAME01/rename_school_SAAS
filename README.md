# rename_school_SAAS

Multi-school SaaS School Management System (School ERP) built with React, Vite, Tailwind CSS v4, and Supabase (PostgreSQL + Auth + Row Level Security).

## Overview

rename_school_SAAS allows multiple schools to run on a single platform while keeping every school's students, teachers, attendance, marks, fees, and parent records strictly isolated at the database level via `school_id` and PostgreSQL Row Level Security (RLS).

### User Roles
- **Platform Super Admin**: Manage registered schools, activation status, and subscription plans.
- **School Admin**: Manage school profile, students, teachers, classes, fees, notices, and reports.
- **Teacher**: Manage assigned classes, daily attendance, marks entry, and homework.
- **Student**: View personal attendance, marks, timetable, homework, and notices.
- **Parent**: Track one or multiple linked children's attendance, results, fees, and notices.

## Tech Stack
- **Frontend**: React 19 + Vite 6 + Tailwind CSS v4 + Recharts + Lucide Icons
- **Backend & Database**: Supabase (PostgreSQL + Supabase Auth + RLS + Storage)
- **Mobile (Phase 6)**: Capacitor (Android APK)

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Run in Demo Mode (no Supabase required yet)**
   ```bash
   npm run dev
   ```
   Open the local URL shown in the terminal. You can log in with 1-click Demo Role cards for all 5 roles and test multi-school isolation immediately.

3. **Connect Supabase (Live Mode)**
   - Create a project at [supabase.com](https://supabase.com).
   - In the Supabase SQL Editor, run:
     1. `supabase/migrations/001_initial_schema.sql`
     2. `supabase/migrations/002_rls_policies.sql`
     3. `supabase/migrations/003_school_periods.sql`
     4. `supabase/seed.sql` *(optional sample schools)*
   - Create a `.env` file in the project root with:
     ```env
     VITE_SUPABASE_URL=https://your-project-id.supabase.co
     VITE_SUPABASE_ANON_KEY=your-anon-key
     ```
   - Restart `npm run dev` — rename_school_SAAS automatically switches from Demo Mode to Live Supabase Auth.

## Project Structure

```text
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql   # Multi-tenant tables & indexes
│   │   ├── 002_rls_policies.sql     # Strict school_id & role RLS policies
│   │   └── 003_school_periods.sql   # Dynamic school bell schedule & RLS
│   └── seed.sql                     # Sample schools for testing
├── src/
│   ├── components/                  # Reusable layout, stat cards, badges
│   ├── context/                     # Auth, Academic Setup, Students & Attendance contexts
│   ├── lib/                         # Supabase client & demo multi-school data
│   ├── pages/                       # Role-based dashboards, Academic Setup, Students, Attendance
│   ├── routes/                      # Protected route guards
│   └── styles/                      # Tailwind CSS v4 entry
└── package.json
```

## Live Demo
- Coming soon (Vercel deployment in Phase 7)

## Author
Created by **Karan**. Licensed under the [MIT License](LICENSE).
