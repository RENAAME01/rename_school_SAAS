import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  FileBarChart2,
  GraduationCap,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  School,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { DEMO_SCHOOLS } from '../../lib/demoData';
import Badge from '../common/Badge';

const NAV_BY_ROLE = {
  super_admin: [
    { label: 'Overview', to: '/super-admin', icon: LayoutDashboard },
    { label: 'Schools', to: '/super-admin/schools', icon: Building2 },
    { label: 'Subscriptions', to: '/super-admin/subscriptions', icon: CreditCard },
    { label: 'Audit Logs', to: '/super-admin/audit-logs', icon: ShieldCheck },
  ],
  school_admin: [
    { label: 'Overview', to: '/school-admin', icon: LayoutDashboard },
    { label: 'Academic Setup', to: '/school-admin/classes', icon: BookOpen },
    { label: 'Students', to: '/school-admin/students', icon: GraduationCap },
    { label: 'Daily Attendance', to: '/school-admin/attendance', icon: ClipboardCheck },
    { label: 'Teachers', to: '/school-admin/teachers', icon: Users },
    { label: 'Timetable', to: '/school-admin/timetable', icon: CalendarDays },
    { label: 'Exams & Marks', to: '/school-admin/exams', icon: FileBarChart2 },
    { label: 'Parents & Notices', to: '/school-admin/parents', icon: Bell },
    { label: 'Fees & Finance', to: '/school-admin/fees', icon: CreditCard },
    { label: 'Reports', to: '/school-admin/reports', icon: FileBarChart2 },
  ],
  teacher: [
    { label: 'Overview', to: '/teacher', icon: LayoutDashboard },
    { label: 'Daily Attendance', to: '/teacher/attendance', icon: ClipboardCheck },
    { label: 'Marks Entry', to: '/teacher/marks', icon: FileBarChart2 },
    { label: 'Assignments', to: '/teacher/assignments', icon: BookOpen },
  ],
  student: [
    { label: 'Overview', to: '/student', icon: LayoutDashboard },
    { label: 'Results & Marks', to: '/student/results', icon: FileBarChart2 },
    { label: 'Timetable', to: '/student/timetable', icon: CalendarDays },
    { label: 'Homework', to: '/student/homework', icon: BookOpen },
  ],
  parent: [
    { label: 'Overview', to: '/parent', icon: LayoutDashboard },
    { label: 'Attendance', to: '/parent/attendance', icon: ClipboardCheck },
    { label: 'Results', to: '/parent/results', icon: FileBarChart2 },
    { label: 'Fee Status', to: '/parent/fees', icon: CreditCard },
  ],
};

const ROLE_LABELS = {
  super_admin: 'Platform Super Admin',
  school_admin: 'School Admin',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
};

export default function DashboardLayout({ title, subtitle, children }) {
  const { user, activeSchool, isLiveMode, switchDemoSchool, signOut } = useAuth();
  const { themeMode, resolvedTheme, cycleThemeMode } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = NAV_BY_ROLE[user?.role] || [];

  async function handleLogout() {
    await signOut();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <School className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">rename_school_SAAS</span>
              <p className="text-[11px] font-medium text-slate-500">Multi-School ERP</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Active school indicator */}
        {user?.role !== 'super_admin' && activeSchool && (
          <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Active Tenant (school_id)
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
              {activeSchool.name}
            </p>
            {!isLiveMode && (
              <select
                value={activeSchool.id}
                onChange={(e) => switchDemoSchool(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                {DEMO_SCHOOLS.slice(0, 2).map((s) => (
                  <option key={s.id} value={s.id}>
                    Switch: {s.code} ({s.city})
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to.split('/').length === 2}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.fullName}</p>
            <p className="truncate text-xs text-slate-500">{ROLE_LABELS[user?.role]}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out / Switch Role
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h1>
              {subtitle && <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={cycleThemeMode}
              title="Theme mode (Auto switches Light 6 AM–7 PM & Dark 7 PM–6 AM by device time). Click to change."
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              {themeMode === 'auto' ? (
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
              ) : resolvedTheme === 'dark' ? (
                <Moon className="h-3.5 w-3.5 text-indigo-400" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              )}
              <span className="hidden sm:inline">
                {themeMode === 'auto'
                  ? `Auto (${resolvedTheme === 'dark' ? 'Dark' : 'Light'})`
                  : resolvedTheme === 'dark'
                    ? 'Dark'
                    : 'Light'}
              </span>
            </button>
            <Badge tone={isLiveMode ? 'green' : 'amber'}>
              {isLiveMode ? 'Supabase Live' : 'Demo Mode'}
            </Badge>
            <button
              type="button"
              title="Notifications"
              className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-600" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
