import { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_SCHOOLS, DEMO_USERS } from '../lib/demoData';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [activeSchool, setActiveSchool] = useState(DEMO_SCHOOLS[0]);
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
      return { error: 'Supabase is not configured in .env yet. Use Quick Demo Login below.' };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  }

  function signInAsDemo(role, schoolId = 'school-dpa') {
    const demoProfile = DEMO_USERS[role];
    if (!demoProfile) return;
    const selectedSchool = DEMO_SCHOOLS.find((s) => s.id === schoolId) || DEMO_SCHOOLS[0];
    setActiveSchool(selectedSchool);
    setUser({
      ...demoProfile,
      schoolId: role === 'super_admin' ? null : selectedSchool.id,
    });
  }

  function switchDemoSchool(schoolId) {
    const selectedSchool = DEMO_SCHOOLS.find((s) => s.id === schoolId);
    if (!selectedSchool) return;
    setActiveSchool(selectedSchool);
    if (user && user.role !== 'super_admin') {
      setUser({ ...user, schoolId: selectedSchool.id });
    }
  }

  async function signOut() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        activeSchool,
        loading,
        isLiveMode: isSupabaseConfigured,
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
