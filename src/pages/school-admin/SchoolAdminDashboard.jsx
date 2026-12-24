import { useMemo } from 'react';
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
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function SchoolAdminDashboard() {
  const { activeSchool } = useAuth();
  const { classes } = useAcademic();
  const { students, teachers, attendanceRecords } = useSchoolData();
  const { fees, payments, notices } = useOperations();

  const today = getTodayIso();

  const activeStudentsCount = useMemo(
    () => students.filter((s) => s.status === 'active').length,
    [students],
  );
  const activeTeachersCount = useMemo(
    () => teachers.filter((t) => t.status === 'active').length,
    [teachers],
  );

  // Today's attendance rate
  const todayStats = useMemo(() => {
    const todayRecs = attendanceRecords.filter((r) => r.attendance_date === today);
    if (todayRecs.length === 0) return { rate: null, present: 0, total: 0 };
    const present = todayRecs.filter((r) => r.status === 'present' || r.status === 'late').length;
    return {
      rate: Math.round((present / todayRecs.length) * 100),
      present,
      total: todayRecs.length,
    };
  }, [attendanceRecords, today]);

  // Live Fee Collection %
  const feeStats = useMemo(() => {
    const totalBilled = fees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);
    const pct = totalBilled > 0 ? Math.min(100, Math.round((totalCollected / totalBilled) * 100)) : 0;
    return { totalBilled, totalCollected, pct };
  }, [fees, payments]);

  // Live Attendance Chart (grouped by recent attendance dates, up to 7 dates)
  const attendanceTrend = useMemo(() => {
    const byDate = new Map();
    for (const rec of attendanceRecords) {
      const d = rec.attendance_date;
      if (!d) continue;
      if (!byDate.has(d)) byDate.set(d, { date: d, present: 0, total: 0 });
      const bucket = byDate.get(d);
      bucket.total += 1;
      if (rec.status === 'present' || rec.status === 'late') bucket.present += 1;
    }
    return [...byDate.values()]
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(-7)
      .map((item) => ({
        day: item.date.slice(5),
        present: item.total > 0 ? Math.round((item.present / item.total) * 100) : 0,
      }));
  }, [attendanceRecords]);

  const recentNotices = notices.slice(0, 5);

  return (
    <DashboardLayout
      title={activeSchool?.name || 'School Admin Dashboard'}
      subtitle="Tenant-isolated live overview — all metrics reflect your school's real records"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Enrolled Students"
            value={activeStudentsCount.toLocaleString('en-IN')}
            subtitle={
              classes.length > 0 ? `${classes.length} class(es) configured` : 'No classes added yet'
            }
            icon={GraduationCap}
            accent="indigo"
          />
          <StatCard
            title="Teaching Staff"
            value={activeTeachersCount}
            subtitle={teachers.length > 0 ? `${teachers.length} total staff` : 'No teachers added yet'}
            icon={Users}
            accent="sky"
          />
          <StatCard
            title="Today's Attendance"
            value={todayStats.rate !== null ? `${todayStats.rate}%` : '0%'}
            subtitle={
              todayStats.total > 0
                ? `${todayStats.present} / ${todayStats.total} marked present today`
                : 'Not marked yet today'
            }
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Fee Collection"
            value={`${feeStats.pct}%`}
            subtitle={
              feeStats.totalBilled > 0
                ? `₹${feeStats.totalCollected.toLocaleString('en-IN')} / ₹${feeStats.totalBilled.toLocaleString('en-IN')}`
                : 'No fee invoices yet'
            }
            icon={CreditCard}
            accent="amber"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Live Weekly Attendance Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recent Attendance Overview</h2>
                <p className="text-xs text-slate-500">Live Present % across saved attendance dates</p>
              </div>
              <Badge tone="green">Live Tenant: {activeSchool?.code || 'SCHOOL'}</Badge>
            </div>
            {attendanceTrend.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                <div>
                  <p className="text-sm font-semibold text-slate-700">No attendance recorded yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Mark daily attendance to see live school-wide attendance trends here.
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height={256} minWidth={0}>
                  <BarChart data={attendanceTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" />
                    <Tooltip formatter={(val) => [`${val}%`, 'Present']} />
                    <Bar
                      dataKey="present"
                      name="Present %"
                      fill="#4f46e5"
                      maxBarSize={56}
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Live School Notices */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Recent Notices</h2>
            </div>
            {recentNotices.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                <p className="text-xs font-semibold text-slate-700">No notices published yet</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Publish announcements from Parents &amp; Notices to display them here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className="rounded-lg border border-slate-100 bg-slate-50/80 p-3"
                  >
                    <p className="text-xs font-semibold text-slate-900">{notice.title}</p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="capitalize">Audience: {notice.audience || 'all'}</span>
                      <span>{String(notice.created_at || '').slice(0, 10)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
