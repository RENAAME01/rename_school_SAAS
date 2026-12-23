-- ============================================================================
-- rename_school_SAAS — Migration 004: Audit Logs INSERT Policy & Realtime Sync
-- Enables authenticated school members & super admins to write audit logs
-- in Production Mode, and enables Supabase Realtime for live cross-tab sync.
-- ============================================================================

-- 1. Allow Super Admins and active School Members to insert their own audit events
DROP POLICY IF EXISTS "Authenticated users insert own audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users insert own audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (
    (actor_id IS NULL OR actor_id = auth.uid())
    AND (
      public.is_super_admin()
      OR (school_id IS NOT NULL AND public.is_member_of_school(school_id))
    )
  );

-- 2. Safely add core ERP tables to Supabase Realtime publication (idempotent)
DO $$
DECLARE
  tbl TEXT;
  tables_to_publish TEXT[] := ARRAY[
    'classes',
    'sections',
    'subjects',
    'school_periods',
    'students',
    'attendance',
    'teachers',
    'teacher_assignments',
    'exams',
    'marks',
    'timetables',
    'assignments',
    'submissions',
    'parents',
    'parent_student_links',
    'notices',
    'fees',
    'payments',
    'schools',
    'subscriptions',
    'audit_logs'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY tables_to_publish LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
      END IF;
    END LOOP;
  END IF;
END $$;
