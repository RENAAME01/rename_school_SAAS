-- ============================================================================
-- rename_school_SAAS — Migration 006: Automated Daily Full-School ZIP Backups
-- ============================================================================
-- Creates:
--   1. public.school_backups metadata table (tracks each 24h/manual ZIP archive)
--   2. Private Supabase Storage bucket 'school-backups'
--   3. Strict tenant-isolated RLS policies (active school_admin + super_admin)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.school_backups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  size_bytes BIGINT NOT NULL DEFAULT 0,
  record_count INT NOT NULL DEFAULT 0,
  trigger_type TEXT NOT NULL DEFAULT 'manual' CHECK (trigger_type IN ('manual', 'auto_24h')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_school_backups_school_created
  ON public.school_backups (school_id, created_at DESC);

ALTER TABLE public.school_backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School admins read own backups" ON public.school_backups;
CREATE POLICY "School admins read own backups"
  ON public.school_backups FOR SELECT
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, 'school_admin')
  );

DROP POLICY IF EXISTS "School admins insert own backups" ON public.school_backups;
CREATE POLICY "School admins insert own backups"
  ON public.school_backups FOR INSERT
  WITH CHECK (
    public.is_super_admin()
    OR public.has_school_role(school_id, 'school_admin')
  );

DROP POLICY IF EXISTS "School admins delete own backups" ON public.school_backups;
CREATE POLICY "School admins delete own backups"
  ON public.school_backups FOR DELETE
  USING (
    public.is_super_admin()
    OR public.has_school_role(school_id, 'school_admin')
  );

-- Private Storage bucket for ZIP archives (50 MB max per archive)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'school-backups',
  'school-backups',
  false,
  52428800,
  ARRAY['application/zip', 'application/x-zip-compressed']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: files are stored under "<school_id>/<filename>.zip"
DROP POLICY IF EXISTS "School admins read own backup files" ON storage.objects;
CREATE POLICY "School admins read own backup files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'school-backups'
    AND (
      public.is_super_admin()
      OR public.has_school_role((storage.foldername(name))[1]::uuid, 'school_admin')
    )
  );

DROP POLICY IF EXISTS "School admins upload own backup files" ON storage.objects;
CREATE POLICY "School admins upload own backup files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'school-backups'
    AND (
      public.is_super_admin()
      OR public.has_school_role((storage.foldername(name))[1]::uuid, 'school_admin')
    )
  );

DROP POLICY IF EXISTS "School admins delete own backup files" ON storage.objects;
CREATE POLICY "School admins delete own backup files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'school-backups'
    AND (
      public.is_super_admin()
      OR public.has_school_role((storage.foldername(name))[1]::uuid, 'school_admin')
    )
  );
