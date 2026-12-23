import { ClipboardCheck, CreditCard, GraduationCap, Megaphone, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { SCHOOL_ATTENDANCE_TREND, SCHOOL_NOTICES } from '../../lib/demoData';

export default function SchoolAdminDashboard() {
  const { activeSchool } = useAuth();
  const schoolId = activeSchool?.id || 'school-dpa';
  const attendanceData = SCHOOL_ATTENDANCE_TREND[schoolId] || SCHOOL_ATTENDANCE_TREND['school-dpa'];
  const notices = SCHOOL_NOTICES[schoolId] || SCHOOL_NOTICES['school-dpa'];

  return (
    <DashboardLayout
      title={activeSchool?.name || 'School Admin Dashboard'}
      subtitle="Tenant-isolated overview — only data belonging to your school_id is shown"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Enrolled Students"
            value={(activeSchool?.studentsCount ?? 0).toLocaleString('en-IN')}
            subtitle="Session 2026-27"
            icon={GraduationCap}
            accent="indigo"
          />
          <StatCard
            title="Teaching Staff"
            value={activeSchool?.teachersCount ?? 0}
            subtitle="All classes assigned"
            icon={Users}
            accent="sky"
          />
          <StatCard
            title="Today's Attendance"
            value={`${activeSchool?.attendanceRate ?? 0}%`}
            subtitle="Marked by class teachers"
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Fee Collection"
            value={`${activeSchool?.feesCollectedPercent ?? 0}%`}
            subtitle="Current quarter target"
            icon={CreditCard}
            accent="amber"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Weekly attendance chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Weekly Attendance Overview</h2>
                <p className="text-xs text-slate-500">Present % across all sections this week</p>
              </div>
              <Badge tone="green">Live Tenant: {activeSchool?.code}</Badge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="present" name="Present %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* School notices */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Recent Notices</h2>
            </div>
            <div className="space-y-3">
              {notices.map((notice) => (
                <div
                  key={notice.id}
                  className="rounded-lg border border-slate-100 bg-slate-50/80 p-3"
                >
                  <p className="text-xs font-semibold text-slate-900">{notice.title}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Audience: {notice.audience}</span>
                    <span>{notice.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
