-- ============================================================================
-- rename_school_SAAS — PostgreSQL Row Level Security (RLS) Policies (Migration 002)
-- Enforces strict school_id isolation and role permissions at the database layer.
-- ============================================================================

-- Helper functions (SECURITY DEFINER so policy checks don't recurse infinitely)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_super_admin = true
  );
$$;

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

-- Enable RLS across all tables
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_student_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. Schools
CREATE POLICY "Super admins manage all schools"
  ON public.schools FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Members can view their own school"
  ON public.schools FOR SELECT
  USING (public.is_member_of_school(id));

-- 2. Profiles
CREATE POLICY "Users view and update own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND is_super_admin = (SELECT is_super_admin FROM public.profiles WHERE id = auth.uid()));

-- 3. School Memberships
CREATE POLICY "View own memberships or school admin view"
  ON public.school_memberships FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
  );

CREATE POLICY "Admins manage memberships in own school"
  ON public.school_memberships FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

-- 4. School Structure (Sessions, Classes, Sections, Subjects, Exams, Timetables, Notices)
CREATE POLICY "Members read own school sessions"
  ON public.academic_sessions FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage sessions"
  ON public.academic_sessions FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Members read own school classes"
  ON public.classes FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage classes"
  ON public.classes FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Members read own school sections"
  ON public.sections FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage sections"
  ON public.sections FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Members read own school subjects"
  ON public.subjects FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage subjects"
  ON public.subjects FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Members read own school exams"
  ON public.exams FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage exams"
  ON public.exams FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Members read own school timetables"
  ON public.timetables FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage timetables"
  ON public.timetables FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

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

CREATE POLICY "Admins and teachers manage notices"
  ON public.notices FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']));

-- 5. Teachers & Assignments
CREATE POLICY "School members read teachers"
  ON public.teachers FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage teachers"
  ON public.teachers FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "School members read teacher assignments"
  ON public.teacher_assignments FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "School admins manage teacher assignments"
  ON public.teacher_assignments FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

-- 6. Students (Strict per-student / linked-parent isolation)
CREATE POLICY "Authorized roles read students"
  ON public.students FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher'])
    OR user_id = auth.uid()
    OR public.is_parent_of(id)
  );

CREATE POLICY "School admins manage students"
  ON public.students FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

-- 7. Parents & Links
CREATE POLICY "Admins and self read parents"
  ON public.parents FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
    OR user_id = auth.uid()
  );

CREATE POLICY "School admins manage parents"
  ON public.parents FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Read own parent-student links"
  ON public.parent_student_links FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
    OR public.is_parent_of(student_id)
    OR public.is_student_self(student_id)
  );

CREATE POLICY "School admins manage parent-student links"
  ON public.parent_student_links FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

-- 8. Attendance & Marks (Strict student/parent isolation; teachers & admins write)
CREATE POLICY "Read own or school attendance"
  ON public.attendance FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher'])
    OR public.is_student_self(student_id)
    OR public.is_parent_of(student_id)
  );

CREATE POLICY "Teachers and admins manage attendance"
  ON public.attendance FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']));

CREATE POLICY "Read own or school marks"
  ON public.marks FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher'])
    OR public.is_student_self(student_id)
    OR public.is_parent_of(student_id)
  );

CREATE POLICY "Teachers and admins manage marks"
  ON public.marks FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']));

-- 9. Assignments & Submissions
CREATE POLICY "Members read own school assignments"
  ON public.assignments FOR SELECT
  USING (public.is_super_admin() OR public.is_member_of_school(school_id));

CREATE POLICY "Teachers and admins manage assignments"
  ON public.assignments FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher']));

CREATE POLICY "Read own or school submissions"
  ON public.submissions FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin', 'teacher'])
    OR public.is_student_self(student_id)
    OR public.is_parent_of(student_id)
  );

CREATE POLICY "Students submit own homework"
  ON public.submissions FOR INSERT
  WITH CHECK (
    public.is_student_self(student_id)
    AND public.is_member_of_school(school_id)
  );

-- 10. Fees & Payments (Admin + Student + Linked Parent only)
CREATE POLICY "Read own or school fees"
  ON public.fees FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
    OR public.is_student_self(student_id)
    OR public.is_parent_of(student_id)
  );

CREATE POLICY "School admins manage fees"
  ON public.fees FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Read own or school payments"
  ON public.payments FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, ARRAY['school_admin'])
    OR public.is_student_self(student_id)
    OR public.is_parent_of(student_id)
  );

CREATE POLICY "School admins manage payments"
  ON public.payments FOR ALL
  USING (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_school_role(school_id, ARRAY['school_admin']));

-- 11. Notifications, Subscriptions & Audit Logs
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL
  USING (user_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Super admins manage subscriptions"
  ON public.subscriptions FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "School admins view own subscription"
  ON public.subscriptions FOR SELECT
  USING (public.has_school_role(school_id, ARRAY['school_admin']));

CREATE POLICY "Super admins and school admins view audit logs"
  ON public.audit_logs FOR SELECT
  USING (
    public.is_super_admin()
    OR (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['school_admin']))
  );
