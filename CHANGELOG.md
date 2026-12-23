# Changelog

All notable changes to **rename_school_SAAS** will be documented in this file.
This project follows [Semantic Versioning](https://semver.org/).

## [0.3.0] - 2026-12-23

### Added
- **Student Management & CSV Bulk Import** (`src/pages/school-admin/StudentsPage.jsx`): Add, edit, search, filter, and delete students per school with auto-generated permanent `student_code` IDs (e.g., `DPA-1001`) plus downloadable CSV template and browser-side bulk CSV import.
- **Daily & Bulk Attendance** (`src/pages/teacher/AttendancePage.jsx`): Full roll-call attendance register by Date, Class, and Section with `Present`, `Absent`, `Late`, and `Excused` toggles, 1-click **Mark All Present / Absent**, optional remarks, live attendance %, and recent saved register history (accessible to both Teachers and School Admins).
- **School Data Context** (`src/context/SchoolDataContext.jsx`): Blank-start multi-tenant state for Students and Attendance with per-`school_id` `localStorage` persistence in Demo Mode and Supabase `students` / `attendance` upsert sync in Live Mode.

## [0.2.0] - 2026-12-23

### Added
- **Dynamic Principal Academic Setup** (`src/pages/school-admin/AcademicSetupPage.jsx`): 4-tab configuration workspace (Classes, Sections, Subjects, Periods / Bell Schedule) with Add & Delete support and zero hardcoded defaults.
- **Academic State & Tenant Storage** (`src/context/AcademicContext.jsx`): Blank-start (`[]`) state per school with isolated `localStorage` persistence in Demo Mode and live Supabase sync in Live Mode.
- **School Periods Migration** (`supabase/migrations/003_school_periods.sql`): Added `school_periods` table, linked `timetables.period_id`, and enforced PostgreSQL RLS so only `school_admin` / `super_admin` can manage periods while school members can view their own bell schedule.

### Changed
- Removed hardcoded `STUDENT_TIMETABLE` from `src/lib/demoData.js` and updated `StudentDashboard.jsx` to render dynamic `school_periods` (with a clean empty state until configured by the Principal).
- Wrapped `App.jsx` in `AcademicProvider` and connected `/school-admin/classes` to `AcademicSetupPage`.

## [0.1.1] - 2026-12-23

### Changed
- Replaced the previous placeholder brand name across all source files, docs, database SQL comments, demo data, and UI with **rename_school_SAAS** (`rename_school_saas` in `package.json`).

## [0.1.0] - 2026-12-23

### Added
- **Phase 1 — Foundation** project setup with React 19, Vite 6, Tailwind CSS v4, React Router, Recharts, and Supabase client.
- **Multi-Tenant Database Schema** (`supabase/migrations/001_initial_schema.sql`): 24 normalized PostgreSQL tables with strict `school_id` tenant scoping, separate `student_code`, and `parent_student_links` for multi-child support.
- **Row Level Security Policies** (`supabase/migrations/002_rls_policies.sql`): Database-enforced isolation across Super Admin, School Admin, Teacher, Student, and Parent roles.
- **Authentication & Demo Mode** (`src/context/AuthContext.jsx`, `src/pages/auth/LoginPage.jsx`): Supports both live Supabase Auth and instant 1-click Demo Role switching across two sample schools.
- **Role-Based Dashboards**: Responsive sidebar layout and dedicated dashboards for Super Admin, School Admin, Teacher, Student, and Parent roles with interactive charts.
