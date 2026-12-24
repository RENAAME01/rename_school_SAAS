-- ============================================================================
-- rename_school_SAAS — Migration 005: Production RLS Security Hardening Patch
-- Safe idempotent patch for databases that already ran Migrations 001–004.
-- Fixes:
--   1. Suspended school bypass in RLS helper functions (schools.status = 'active')
--   2. submissions INSERT policy school_id check
--   3. DB-level notices audience filtering by user role
--   4. Drops any client-side audit_logs INSERT policy (use 004 SECURITY DEFINER triggers)
-- ============================================================================

-- 1. Enforce active school status across all RLS helper functions
CREATE OR REPLACE FUNCTION public.has_school_role(target_school_id UUID, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.school_memberships m
    JOIN public.schools s ON s.id = m.school_id
    WHERE m.user_id = auth.uid()
      AND m.school_id = target_school_id
      AND m.status = 'active'
      AND s.status = 'active'
      AND m.role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_member_of_school(target_school_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.school_memberships m
    JOIN public.schools s ON s.id = m.school_id
    WHERE m.user_id = auth.uid()
      AND m.school_id = target_school_id
      AND m.status = 'active'
      AND s.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_parent_of(target_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.parent_student_links psl
    JOIN public.parents p ON p.id = psl.parent_id
    JOIN public.schools s ON s.id = psl.school_id
    WHERE p.user_id = auth.uid()
      AND psl.student_id = target_student_id
      AND s.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_student_self(target_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students st
    JOIN public.schools s ON s.id = st.school_id
    WHERE st.id = target_student_id
      AND st.user_id = auth.uid()
      AND s.status = 'active'
  );
$$;

-- 2. Tighten submissions INSERT policy with school_id membership verification
DROP POLICY IF EXISTS "Students submit own homework" ON public.submissions;
CREATE POLICY "Students submit own homework"
  ON public.submissions FOR INSERT
  WITH CHECK (
    public.is_student_self(student_id)
    AND public.is_member_of_school(school_id)
  );

-- 3. Enforce notices audience filtering at the PostgreSQL RLS layer
DROP POLICY IF EXISTS "Members read own school notices" ON public.notices;
CREATE POLICY "Members read own school notices"
  ON public.notices FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
    OR (audience = 'all' AND public.is_member_of_school(school_id))
    OR (audience = 'teachers' AND public.has_school_role(school_id, ARRAY['teacher']))
    OR (audience = 'students' AND public.has_school_role(school_id, ARRAY['student']))
    OR (audience = 'parents' AND public.has_school_role(school_id, ARRAY['parent']))
  );

-- 4. Ensure no client-side INSERT policy remains on audit_logs
DROP POLICY IF EXISTS "Authenticated users insert own audit logs" ON public.audit_logs;
