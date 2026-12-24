-- ============================================================================
-- rename_school_SAAS — Migration 004: Tamper-Proof Audit Triggers & Realtime
-- Writes audit logs strictly via PostgreSQL SECURITY DEFINER triggers (no
-- client-side INSERT policy on audit_logs -> prevents client log spoofing),
-- and enables Supabase Realtime publication for live cross-tab/multi-user sync.
-- ============================================================================

-- 1. Ensure NO client-side INSERT policy exists on audit_logs (prevent spoofing)
DROP POLICY IF EXISTS "Authenticated users insert own audit logs" ON public.audit_logs;

-- 2. Tamper-proof SECURITY DEFINER trigger function for audit_logs
CREATE OR REPLACE FUNCTION public.fn_write_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row JSONB;
  v_school_id UUID;
  v_entity_id UUID;
  v_actor_id UUID := auth.uid();
  v_actor_name TEXT;
  v_action TEXT;
BEGIN
  v_row := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;

  -- Resolve school_id (for `schools` table itself, use `id`)
  IF TG_TABLE_NAME = 'schools' THEN
    v_school_id := (v_row ->> 'id')::UUID;
  ELSIF v_row ? 'school_id' AND (v_row ->> 'school_id') IS NOT NULL THEN
    v_school_id := (v_row ->> 'school_id')::UUID;
  ELSE
    v_school_id := NULL;
  END IF;

  IF v_row ? 'id' AND (v_row ->> 'id') IS NOT NULL THEN
    v_entity_id := (v_row ->> 'id')::UUID;
  ELSE
    v_entity_id := NULL;
  END IF;

  IF v_actor_id IS NOT NULL THEN
    SELECT COALESCE(full_name, email, 'User')
    INTO v_actor_name
    FROM public.profiles
    WHERE id = v_actor_id;
  ELSE
    v_actor_name := 'System';
  END IF;

  v_action := CASE TG_OP
    WHEN 'INSERT' THEN 'Created ' || TG_TABLE_NAME
    WHEN 'UPDATE' THEN 'Updated ' || TG_TABLE_NAME
    WHEN 'DELETE' THEN 'Deleted ' || TG_TABLE_NAME
    ELSE TG_OP || ' ' || TG_TABLE_NAME
  END;

  INSERT INTO public.audit_logs (
    school_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    details
  )
  VALUES (
    v_school_id,
    v_actor_id,
    v_action,
    TG_TABLE_NAME,
    v_entity_id,
    jsonb_build_object(
      'op', TG_OP,
      'actor_name', COALESCE(v_actor_name, 'System'),
      'label', COALESCE(
        v_row ->> 'name',
        v_row ->> 'full_name',
        v_row ->> 'title',
        v_row ->> 'student_code',
        v_row ->> 'attendance_date',
        v_row ->> 'status',
        ''
      )
    )
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 3. Attach tamper-proof audit triggers to core ERP tables (idempotent)
DO $$
DECLARE
  tbl TEXT;
  audited_tables TEXT[] := ARRAY[
    'schools',
    'subscriptions',
    'classes',
    'sections',
    'subjects',
    'school_periods',
    'students',
    'teachers',
    'teacher_assignments',
    'attendance',
    'exams',
    'marks',
    'timetables',
    'assignments',
    'submissions',
    'parents',
    'parent_student_links',
    'notices',
    'fees',
    'payments'
  ];
BEGIN
  FOREACH tbl IN ARRAY audited_tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%I ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fn_write_audit_log()',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- 4. Safely add core ERP tables to Supabase Realtime publication (idempotent)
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
