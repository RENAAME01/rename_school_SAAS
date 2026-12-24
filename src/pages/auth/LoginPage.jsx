import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Clock,
  GraduationCap,
  Lock,
  Mail,
  Moon,
  School,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_HOME_ROUTE } from '../../lib/demoData';
import Badge from '../../components/common/Badge';

const DEMO_ROLE_CARDS = [
  {
    role: 'super_admin',
    title: 'Super Admin',
    desc: 'Manage all schools, plans & platform status',
    icon: ShieldCheck,
  },
  {
    role: 'school_admin',
    title: 'School Admin',
    desc: 'Manage students, teachers, fees & notices',
    icon: Building2,
  },
  {
    role: 'teacher',
    title: 'Teacher',
    desc: 'Assigned classes, daily attendance & marks',
    icon: UserCheck,
  },
  {
    role: 'student',
    title: 'Student',
    desc: 'Personal attendance, marks & timetable',
    icon: GraduationCap,
  },
  {
    role: 'parent',
    title: 'Parent',
    desc: 'Track multiple linked children & fees',
    icon: Users,
  },
];

export default function LoginPage() {
  const { signInWithEmail, signInAsDemo, isLiveMode, isDemoModeAllowed, isMissingProdConfig } = useAuth();
  const { themeMode, resolvedTheme, cycleThemeMode } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await signInWithEmail(email.trim(), password);
    setSubmitting(false);
    if (result?.error) {
      setError(result.error);
    }
  }

  function handleDemoLogin(role) {
    signInAsDemo(role);
    navigate(ROLE_HOME_ROUTE[role]);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left branding panel */}
      <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500">
            <School className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">rename_school_SAAS</p>
            <p className="text-xs text-slate-400">Multi-School SaaS ERP</p>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <Badge tone="indigo">Multi-School SaaS ERP · v1.1.3</Badge>
          <h1 className="text-3xl font-bold leading-tight">
            One platform for multiple schools, with database-level isolation.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Every school runs in its own isolated tenant via <code className="text-indigo-300">school_id</code>{' '}
            and PostgreSQL Row Level Security (RLS), giving admins, teachers, students, and parents
            secure access to only their own records.
          </p>
        </div>

        <p className="text-xs text-slate-500">© 2026 rename_school_SAAS · Built by Karan</p>
      </div>

      {/* Right login & quick demo panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl font-bold text-slate-900">Sign in to rename_school_SAAS</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleThemeMode}
                  title="Theme mode (Auto: Light 6 AM–7 PM, Dark 7 PM–6 AM). Click to switch."
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  {themeMode === 'auto' ? (
                    <Clock className="h-3.5 w-3.5 text-indigo-600" />
                  ) : resolvedTheme === 'dark' ? (
                    <Moon className="h-3.5 w-3.5 text-indigo-400" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-amber-500" />
                  )}
                  <span>
                    {themeMode === 'auto'
                      ? `Auto (${resolvedTheme === 'dark' ? 'Dark' : 'Light'})`
                      : resolvedTheme === 'dark'
                        ? 'Dark'
                        : 'Light'}
                  </span>
                </button>
                <Badge tone={isLiveMode ? 'green' : isMissingProdConfig ? 'red' : 'amber'}>
                  {isLiveMode ? 'Supabase Live' : isMissingProdConfig ? 'Config Missing' : 'Demo Mode'}
                </Badge>
              </div>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {isLiveMode
                ? 'Enter your school account credentials.'
                : isMissingProdConfig
                  ? 'Supabase environment variables are missing in this production build.'
                  : 'Supabase .env is not set yet — test any role below in 1 click.'}
            </p>
            {isMissingProdConfig && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <strong>Production Configuration Error:</strong> Set{' '}
                <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your
                hosting environment variables (or set <code>VITE_ALLOW_DEMO_MODE=true</code> only
                for a public demo deployment).
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="principal@school.edu.in"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In with Supabase Auth'}
            </button>
          </form>

          {isDemoModeAllowed && (
            <div className="space-y-3 border-t border-slate-200 pt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Quick Demo Access (All 5 Roles)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {DEMO_ROLE_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.role}
                      type="button"
                      onClick={() => handleDemoLogin(card.role)}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40"
                    >
                      <div className="mt-0.5 rounded-md bg-indigo-50 p-1.5 text-indigo-600">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{card.title}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{card.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
