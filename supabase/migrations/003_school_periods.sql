-- ============================================================================
-- rename_school_SAAS — Dynamic School Periods / Bell Schedule (Migration 003)
-- Every school starts with zero hardcoded periods; school_admin configures them.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.school_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,           -- e.g. "Period 1", "Lunch Break"
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_break BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_time > start_time),
  UNIQUE (school_id, name)
);

-- Link timetables rows to a school's dynamic period slot
ALTER TABLE public.timetables
  ADD COLUMN IF NOT EXISTS period_id UUID REFERENCES public.school_periods(id) ON DELETE SET NULL;

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_school_periods_school
  ON public.school_periods(school_id, sort_order, start_time);

CREATE INDEX IF NOT EXISTS idx_timetables_period
  ON public.timetables(period_id);

-- Enable Row Level Security
ALTER TABLE public.school_periods ENABLE ROW LEVEL SECURITY;

-- School members (admin, teachers, students, parents) can view their own school's bell schedule
CREATE POLICY "Members read own school periods"
  ON public.school_periods FOR SELECT
  USING (
    public.is_super_admin()
    OR public.is_member_of_school(school_id)
  );

-- Only school_admin (Principal) and super_admin can add, edit, or delete periods
CREATE POLICY "School admins manage school periods"
  ON public.school_periods FOR ALL
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
  )
  WITH CHECK (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
  );
