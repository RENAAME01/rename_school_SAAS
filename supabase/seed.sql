-- ============================================================================
-- rename_school_SAAS — Sample Seed Data (2 Isolated Schools for Testing)
-- Run after 001_initial_schema.sql and 002_rls_policies.sql
-- ============================================================================

INSERT INTO public.schools (id, school_code, name, email, phone, address, status)
VALUES
  (
    '11111111-1111-1111-1111-111111111111',
    'DPA-DEL',
    'Delhi Public Academy',
    'admin@dpa-delhi.edu.in',
    '+91-11-2654-1200',
    'Saket, New Delhi, India',
    'active'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'SIS-NOI',
    'Sunrise International School',
    'office@sunrise-noida.edu.in',
    '+91-120-412-8900',
    'Sector 62, Noida, India',
    'active'
  )
ON CONFLICT (school_code) DO NOTHING;

INSERT INTO public.subscriptions (school_id, plan, status, student_limit, starts_at, expires_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'premium', 'active', 2500, CURRENT_DATE, CURRENT_DATE + INTERVAL '365 days'),
  ('22222222-2222-2222-2222-222222222222', 'standard', 'active', 1200, CURRENT_DATE, CURRENT_DATE + INTERVAL '180 days');
