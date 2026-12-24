import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCheck,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileBarChart2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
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
import { useOperations } from '../../context/OperationsContext';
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

const ROLE_AUDIENCE = {
  student: ['all', 'students'],
  parent: ['all', 'parents'],
  teacher: ['all', 'teachers'],
  school_admin: ['all', 'teachers', 'students', 'parents'],
};

export default function DashboardLayout({ title, subtitle, children }) {
  const { user, activeSchool, isLiveMode, switchDemoSchool, signOut } = useAuth();
  const { themeMode, resolvedTheme, cycleThemeMode } = useTheme();
  const { notices, auditLogs, platformSchools } = useOperations();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const navigate = useNavigate();

  const seenKey = `rename_school_saas_notif_seen_${user?.role || 'guest'}_${activeSchool?.id || 'platform'}`;
  const [lastSeenIso, setLastSeenIso] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem(seenKey) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setLastSeenIso(window.localStorage.getItem(seenKey) || '');
    } catch {
      setLastSeenIso('');
    }
  }, [seenKey]);

  // Close notifications dropdown on outside click or Escape key
  useEffect(() => {
    if (!notifOpen) return undefined;
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

  const notificationItems = useMemo(() => {
    if (user?.role === 'super_admin') {
      return auditLogs.slice(0, 8).map((log) => ({
        id: log.id,
        title: log.action,
        body: `${log.entity_type} · By ${log.actor_name || log.details?.actor_name || 'Admin'}`,
        date: log.created_at || '',
        tag: log.entity_type,
      }));
    }

    const allowed = ROLE_AUDIENCE[user?.role] || ['all'];
    return notices
      .filter((n) => !n.audience || allowed.includes(String(n.audience).toLowerCase()))
      .slice(0, 8)
      .map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        date: n.created_at || '',
        tag: n.audience || 'all',
      }));
  }, [user?.role, notices, auditLogs]);

  const unreadCount = useMemo(() => {
    if (notificationItems.length === 0) return 0;
    if (!lastSeenIso) return notificationItems.length;
    return notificationItems.filter((item) => item.date && item.date > lastSeenIso).length;
  }, [notificationItems, lastSeenIso]);

  function markAllRead() {
    const nowIso = new Date().toISOString();
    setLastSeenIso(nowIso);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(seenKey, nowIso);
      } catch {
        // Ignore storage errors
      }
    }
  }

  function handleToggleNotifications() {
    setNotifOpen((prev) => !prev);
  }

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
          className="fixed inset-0 z-30 bg-slate-900/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform md:static md:translate-x-0 ${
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
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 md:hidden"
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
            {!isLiveMode && platformSchools.length > 0 && (
              <select
                value={activeSchool.id}
                onChange={(e) => switchDemoSchool(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                {platformSchools.map((s) => (
                  <option key={s.id} value={s.id}>
                    Switch: {s.code || s.school_code} ({s.city || s.address || 'India'})
                    {s.status !== 'active' ? ` [${s.status}]` : ''}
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
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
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

            {/* Interactive Notifications Bell Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotifications}
                title="Notifications"
                aria-expanded={notifOpen}
                aria-label="Open notifications"
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-600" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg z-50">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Megaphone className="h-4 w-4 text-indigo-600" />
                      <h3 className="text-xs font-bold text-slate-900">
                        {user?.role === 'super_admin' ? 'Recent Platform Activity' : 'School Notices & Alerts'}
                      </h3>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark read
                      </button>
                    )}
                  </div>

                  {notificationItems.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <p className="text-xs font-semibold text-slate-700">No notifications yet</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {user?.role === 'super_admin'
                          ? 'Platform audit events will appear here automatically.'
                          : 'School notices and announcements will appear here automatically.'}
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notificationItems.map((item) => {
                        const isUnread = !lastSeenIso || (item.date && item.date > lastSeenIso);
                        return (
                          <div
                            key={item.id}
                            className={`px-4 py-3 text-xs ${isUnread ? 'bg-indigo-50/40' : ''}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-slate-900">{item.title}</p>
                              <Badge tone="slate">{item.tag}</Badge>
                            </div>
                            {item.body && (
                              <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">{item.body}</p>
                            )}
                            {item.date && (
                              <p className="mt-1 text-[10px] text-slate-400">
                                {new Date(item.date).toLocaleString()}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(user?.role === 'school_admin' || user?.role === 'super_admin') && (
                    <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(
                            user.role === 'super_admin'
                              ? '/super-admin/audit-logs'
                              : '/school-admin/parents',
                          );
                        }}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        {user.role === 'super_admin' ? 'View all audit logs →' : 'Manage notices →'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
