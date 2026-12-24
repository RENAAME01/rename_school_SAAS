import { createContext, useContext, useEffect, useState } from 'react';
import {
  isDemoModeAllowed,
  isMissingProdConfig,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import { DEMO_SCHOOLS, DEMO_USERS } from '../lib/demoData';

const AuthContext = createContext(null);

// Per-tab sessionStorage keeps demo login alive across page reloads
// while still allowing two separate tabs to test different roles simultaneously.
const DEMO_USER_SESSION_KEY = 'rename_school_saas_demo_user';
const DEMO_SCHOOL_SESSION_KEY = 'rename_school_saas_demo_school';

function readSessionJson(key, fallback = null) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeSessionJson(key, value) {
  if (typeof window === 'undefined') return;
  try {
    if (value === null || value === undefined) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage errors
  }
}

function readDemoPlatformSchools() {
  if (typeof window === 'undefined') return DEMO_SCHOOLS;
  try {
    const raw = window.localStorage.getItem('rename_school_saas_platform_schools');
    if (!raw) return DEMO_SCHOOLS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEMO_SCHOOLS;
  } catch {
    return DEMO_SCHOOLS;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    isDemoModeAllowed ? readSessionJson(DEMO_USER_SESSION_KEY, null) : null,
  );
  const [activeSchool, setActiveSchool] = useState(() => {
    if (!isDemoModeAllowed) return DEMO_SCHOOLS[0];
    return readSessionJson(DEMO_SCHOOL_SESSION_KEY, DEMO_SCHOOLS[0]);
  });
  const [loading, setLoading] = useState(isSupabaseConfigured);

  // When Supabase is configured, restore active session and fetch profile + membership role
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let mounted = true;

    async function loadSessionUser(session) {
      if (!session?.user) {
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('id, full_name, email, is_super_admin')
        .eq('id', session.user.id)
        .single();

      if (profile?.is_super_admin) {
        if (mounted) {
          setUser({
            id: profile.id,
            fullName: profile.full_name,
            email: profile.email,
            role: 'super_admin',
            schoolId: null,
          });
          setLoading(false);
        }
        return;
      }

      const { data: membership } = await supabase
        .from('school_memberships')
        .select('role, school_id, schools(id, school_code, name, status)')
        .eq('user_id', session.user.id)
        .eq('status', 'active')
        .limit(1)
        .maybeSingle();

      if (mounted) {
        setUser({
          id: session.user.id,
          fullName: profile?.full_name || session.user.email,
          email: session.user.email,
          role: membership?.role || 'student',
          schoolId: membership?.school_id || null,
        });
        if (membership?.schools) {
          setActiveSchool({
            id: membership.schools.id,
            code: membership.schools.school_code,
            name: membership.schools.name,
            status: membership.schools.status,
          });
        }
        setLoading(false);
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => loadSessionUser(session));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      loadSessionUser(session);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signInWithEmail(email, password) {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: isMissingProdConfig
          ? 'Production configuration error: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are missing.'
          : 'Supabase is not configured in .env yet. Use Quick Demo Login below.',
      };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  }

  function signInAsDemo(role, schoolId = 'school-dpa') {
    if (isSupabaseConfigured || !isDemoModeAllowed) return;
    const demoProfile = DEMO_USERS[role];
    if (!demoProfile) return;
    const schools = readDemoPlatformSchools();
    const selectedSchool = schools.find((s) => s.id === schoolId) || schools[0] || DEMO_SCHOOLS[0];
    const nextUser = {
      ...demoProfile,
      schoolId: role === 'super_admin' ? null : selectedSchool.id,
    };
    setActiveSchool(selectedSchool);
    setUser(nextUser);
    writeSessionJson(DEMO_SCHOOL_SESSION_KEY, selectedSchool);
    writeSessionJson(DEMO_USER_SESSION_KEY, nextUser);
  }

  function switchDemoSchool(schoolId) {
    if (isSupabaseConfigured || !isDemoModeAllowed) return;
    const schools = readDemoPlatformSchools();
    const selectedSchool = schools.find((s) => s.id === schoolId);
    if (!selectedSchool) return;
    setActiveSchool(selectedSchool);
    writeSessionJson(DEMO_SCHOOL_SESSION_KEY, selectedSchool);
    if (user && user.role !== 'super_admin') {
      const nextUser = { ...user, schoolId: selectedSchool.id };
      setUser(nextUser);
      writeSessionJson(DEMO_USER_SESSION_KEY, nextUser);
    }
  }

  async function signOut() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    writeSessionJson(DEMO_USER_SESSION_KEY, null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        activeSchool,
        loading,
        isLiveMode: isSupabaseConfigured,
        isDemoModeAllowed,
        isMissingProdConfig,
        signInWithEmail,
        signInAsDemo,
        switchDemoSchool,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
