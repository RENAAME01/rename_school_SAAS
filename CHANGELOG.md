# Changelog

All notable changes to **rename_school_SAAS** will be documented in this file.
This project follows [Semantic Versioning](https://semver.org/).

## [1.2.0] - 2026-12-25

### Added
- **Automated 24-Hour Full-School Single-ZIP Backup (`src/lib/zipBackup.js`, `src/context/BackupContext.jsx`, `ReportsPage.jsx`)**:
  - Automatically packages all 18 school tables (academic setup, students, attendance, teachers, teacher assignments, exams, marks, timetable, assignments, submissions, parents, parent links, notices, fees, and payments) into a single standard `.zip` archive every 24 hours containing `manifest.json`, `json/*.json`, and formula-safe `csv/*.csv` snapshots.
  - Zero-dependency ZIP builder (STORE + IEEE CRC-32) with an IndexedDB local backup vault (keeps latest 7 daily backups per school) in Demo Mode and Supabase Storage upload in Production Mode.
  - Added **Automated 24-Hour Full-School Backup (.zip)** controls in **Reports** with `Auto 24h` toggle, optional `auto-download` toggle, 1-click **Backup Now (.zip)**, and a **Saved Daily Backups** vault table with Download & Delete actions.
- **Supabase Daily Backup Migration (`supabase/migrations/006_daily_backups.sql`)**: Added `public.school_backups` metadata table, private `school-backups` Storage bucket, and strict tenant-isolated RLS policies.
- **Repository Screenshots (`docs/screenshots/`, `README.md`)**: Captured and embedded 5 live UI screenshots covering Login, School Admin Dashboard (Light & Dark Mode), Reports & Automated 24h ZIP Backup, and Platform Super Admin Dashboard.

## [1.1.3] - 2026-12-23

### Security
- **Blocked Suspended School Bypass in RLS (`002_rls_policies.sql`, `005_security_hardening.sql`)**: Updated `has_school_role()`, `is_member_of_school()`, `is_parent_of()`, and `is_student_self()` to join `public.schools` and enforce `s.status = 'active'`.
- **Tightened `submissions` INSERT RLS Policy (`002_rls_policies.sql`, `005_security_hardening.sql`)**: Added `AND public.is_member_of_school(school_id)` to `"Students submit own homework"` `WITH CHECK`.
- **DB-Level `notices` Audience Filtering (`002_rls_policies.sql`, `005_security_hardening.sql`)**: Enforced `audience` (`all`, `teachers`, `students`, `parents`) directly inside the PostgreSQL `SELECT` RLS policy so students/parents cannot read teacher-only notices via direct API calls.
- **Tamper-Proof `audit_logs` via `SECURITY DEFINER` Triggers (`004_audit_logs_rls.sql`, `auditLogger.js`)**: Removed client-side `INSERT` RLS policy on `public.audit_logs` to prevent log spoofing and replaced it with PostgreSQL `SECURITY DEFINER` audit triggers across all 20 core ERP tables.
- **CSV Formula Injection & RFC-4180 Parser (`ReportsPage.jsx`, `StudentsPage.jsx`)**: Prefixed exported cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` in `downloadCsv()`, and replaced `.split(',')` in `parseCsvText()` with a full quoted-field RFC-4180 CSV parser.
- **Production Missing-Env Guard (`supabase.js`, `AuthContext.jsx`, `LoginPage.jsx`)**: Added hard guards in `signInAsDemo` / `switchDemoSchool` and prevented silent fallback to Demo Mode in production builds when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are missing (unless explicitly opted in via `VITE_ALLOW_DEMO_MODE=true`).

## [1.1.2] - 2026-12-23

### Fixed
- **Live Newly Onboarded Schools in Sidebar Switcher (`DashboardLayout.jsx`)**: Replaced hardcoded `DEMO_SCHOOLS.slice(0, 2)` with live `platformSchools` from `OperationsContext` so any new school onboarded by Super Admin (e.g. `SXP-DEL`) appears immediately in the tenant switcher dropdown across tabs.
- **Persistent Selected Child Across Parent Portal Routes (`OperationsContext.jsx`, `ParentDashboard.jsx`, `ParentPortalPages.jsx`)**: Stored `selectedParentChildId` in shared `OperationsContext` + `sessionStorage` so switching between `/parent`, `/parent/attendance`, `/parent/results`, and `/parent/fees` preserves the selected child without resetting.
- **Consistent Desktop Sidebar Layout (`DashboardLayout.jsx`)**: Added `shrink-0` and switched permanent desktop sidebar breakpoint to `md:` (`768px`) so `1280x800` viewports (even with 125%–150% DPI/browser zoom) consistently keep the sidebar expanded.

## [1.1.1] - 2026-12-23

### Fixed
- **Interactive Notifications Bell Popover (`DashboardLayout.jsx`)**: Clicking the top-right Notifications bell now opens a live dropdown across all 5 roles displaying audience-filtered School Notices (or recent Platform Activity for Super Admin), with unread indicators, `Mark read` persistence, and click-outside/`Esc` dismissal.
- **Blank Single-Point Recharts BarChart Fix (`SchoolAdminDashboard.jsx`, `StudentDashboard.jsx`, `SuperAdminDashboard.jsx`)**: Fixed charts rendering blank with a single saved attendance/exam date by setting explicit numeric `ResponsiveContainer` height (`256`), `minWidth={0}`, `maxBarSize`, and disabling animation race conditions (`isAnimationActive={false}`).

## [1.1.0] - 2026-12-23

### Added
- **Auto Local-Time Dark Mode (`ThemeContext.jsx`, `index.html`, `src/styles/index.css`)**: Automatically switches between **Light Mode** (`6:00 AM – 6:59 PM`) and **Dark Mode** (`7:00 PM – 5:59 AM`) based on the device's local time, re-checking every minute and on tab focus with zero white flash on page load.
- **Manual Theme Switcher (`Auto` / `Light` / `Dark`)**: Added a 1-click theme button in the top header (`DashboardLayout.jsx`) and on `LoginPage.jsx`, synced across browser tabs via `localStorage`, while keeping printed Report Cards & Fee Receipts crisp on white paper (`@media print`).

## [1.0.2] - 2026-12-23

### Fixed
- **Live Cross-Tab & Multi-User Sync (Demo & Production)**: Added `storage`, `focus`, and `visibilitychange` listeners in Demo Mode plus Supabase Realtime `postgres_changes` channel subscriptions in Production Mode across `AcademicContext`, `SchoolDataContext`, and `OperationsContext`.
- **Demo Session Persistence Across Page Reloads**: Persisted Demo `user` and `activeSchool` in per-tab `sessionStorage` so refreshing any route keeps the user logged in while still allowing multiple tabs to stay logged in as different roles simultaneously.
- **Teacher Overview `Attendance Today` Counter Bug**: Fixed `/teacher` showing `0 / 0` when no `teacherAssignments` are mapped yet; now displays live marked/active student counts and a class-wise daily attendance summary.
- **Eliminated Hardcoded Overview Dashboard Stats**: Replaced all static `demoData` figures across **School Admin (`/school-admin`)**, **Student (`/student`)**, **Parent (`/parent`)**, and **Super Admin (`/super-admin`)** dashboards with 100% live computed metrics, charts, and notices matching every subpage.
- **Auto-Clear Stale Attendance Remarks**: Switching a student's status from Absent/Late/Excused to Present (individually or via `Mark All Present`) now clears stale non-present remarks (such as `"Fever"`) automatically.
- **Complete Audit Logging (Demo & Production)**: Added shared `src/lib/auditLogger.js` wired into all Academic, Student, Attendance, Teacher, Exam, Marks, Timetable, Homework, Parent, Notice, Fee, and Super Admin mutations, plus `supabase/migrations/004_audit_logs_rls.sql` adding the missing `INSERT` RLS policy on `public.audit_logs` and enabling Supabase Realtime publication.

## [1.0.1] - 2026-12-23

### Changed
- Expanded `README.md` with clear, separate step-by-step guides for **Demo Mode** (local testing walkthrough) and **Actual Production Mode** (Supabase migrations, Super Admin SQL setup, `.env` configuration, and Vercel/Netlify deployment).

## [1.0.0] - 2026-12-23

### Added
- **Complete Core Multi-School SaaS ERP (Zero Placeholders Remaining)**:
  - **Homework & Assignments** (`AssignmentsPage.jsx`, `StudentHomeworkPage.jsx`): Teachers publish class/subject homework with due dates and grade submissions; Students view and submit online.
  - **Parents, Child Linking & Notices** (`ParentsNoticesPage.jsx`): Register parents, link 1 parent to multiple children (`parent_student_links`), and publish audience-targeted school notices.
  - **Live Parent Portal** (`ParentPortalPages.jsx`): Multi-child switcher for Attendance History, Printable Report Cards, and Fee Dues.
  - **Fee Management & Printable Receipts** (`FeesPage.jsx`): Create student fee invoices, log payments (UPI/Cash/Card/Bank/Online), auto-update Paid/Partial/Pending statuses, and print official fee receipts.
  - **School Reports & CSV Exports** (`ReportsPage.jsx`): 1-click CSV exports for Students, Attendance Register, Exam Marks, and Fee Ledger.
  - **Super Admin Platform Suite** (`SuperAdminPages.jsx`): School Onboarding & Approval/Suspend controls, SaaS Subscription Plan management, and Live Platform Audit Logs.
  - **Operations Context** (`OperationsContext.jsx`): Multi-tenant Demo (`localStorage`) + Live Supabase sync for all operational tables.

## [0.6.0] - 2026-12-23

### Added
- **Weekly Timetable Builder** (`src/pages/school-admin/TimetablePage.jsx` → `/school-admin/timetable`): Interactive Mon–Sat timetable grid driven by each school's dynamic Bell Schedule (`school_periods`), Classes, Sections, Subjects, and Teachers, with automatic break bars, print support, and built-in **slot + teacher conflict detection** across classes.
- **Student Weekly Timetable** (`src/pages/student/StudentTimetablePage.jsx` → `/student/timetable`): Live read-only Mon–Sat class timetable with print support and clean empty state until configured by the Principal.
- **School Data Context Extensions** (`src/context/SchoolDataContext.jsx`): Added blank-start `timetableEntries` state with `addTimetableEntry()` / `deleteTimetableEntry()`, per-`school_id` `localStorage` persistence in Demo Mode, and Supabase `timetables` sync in Live Mode.

## [0.5.0] - 2026-12-23

### Added
- **Exams, Marks Entry & Printable Report Cards** (`src/pages/teacher/MarksEntryPage.jsx`): 3-tab module for Teachers (`/teacher/marks`) and School Admins (`/school-admin/exams`) to create exams, enter subject-wise marks with live auto-grading (`A+` to `F`), view pass rates & averages, and print formal student report cards (`Print / Save PDF`).
- **Live Student Results Portal** (`src/pages/student/StudentResultsPage.jsx`): Connected `/student/results` so students can view their published exam marks, overall percentage, grades, and print their own report card.
- **School Data Context Extensions** (`src/context/SchoolDataContext.jsx`): Added blank-start `exams` and `marksRecords` state with `calculateGrade()`, per-`school_id` `localStorage` persistence in Demo Mode, and Supabase `exams` / `marks` upsert sync in Live Mode.

## [0.4.0] - 2026-12-23

### Added
- **Teacher Management & Class-Subject Assignments** (`src/pages/school-admin/TeachersPage.jsx`): 2-tab workspace for School Admins to add/edit/search/delete teachers (with auto-generated permanent `employee_code` IDs like `DPA-T101`) and assign teachers to Classes, Sections, and Subjects with optional **Class Teacher** designation.
- **School Data Context Extensions** (`src/context/SchoolDataContext.jsx`): Added blank-start `teachers` and `teacherAssignments` state with per-`school_id` `localStorage` persistence in Demo Mode and Supabase `teachers` / `teacher_assignments` sync in Live Mode.

### Changed
- Removed hardcoded `TEACHER_CLASSES` from `src/lib/demoData.js` and updated `TeacherDashboard.jsx` to display live assigned classes, student counts, daily periods, and real-time attendance completion status.
- Connected `/school-admin/teachers` in `src/App.jsx` to `TeachersPage`.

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
