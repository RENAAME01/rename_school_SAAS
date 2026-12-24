import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Automatically detects whether real Supabase credentials are set in .env.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Prevent silent fallback to Demo Mode in production builds unless explicitly opted in
// via VITE_ALLOW_DEMO_MODE=true (e.g., for a public demo preview deployment).
export const isDemoModeAllowed =
  !isSupabaseConfigured &&
  (import.meta.env.DEV || import.meta.env.VITE_ALLOW_DEMO_MODE === 'true');

export const isMissingProdConfig =
  !isSupabaseConfigured && import.meta.env.PROD && import.meta.env.VITE_ALLOW_DEMO_MODE !== 'true';

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
