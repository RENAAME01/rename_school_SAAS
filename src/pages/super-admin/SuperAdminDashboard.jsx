import { useMemo } from 'react';
import { Building2, CreditCard, GraduationCap, Users } from 'lucide-react';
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
import { useOperations } from '../../context/OperationsContext';

const PLAN_MONTHLY_PRICE = {
  basic: 15000,
  standard: 28000,
  premium: 45000,
  enterprise: 75000,
};

export default function SuperAdminDashboard() {
  const { platformSchools, subscriptions, schoolCounts, updateSchoolStatus } = useOperations();

  const subBySchoolId = useMemo(() => {
    const map = {};
    for (const sub of subscriptions) {
      if (sub.school_id && !map[sub.school_id]) {
        map[sub.school_id] = sub;
      }
    }
    return map;
  }, [subscriptions]);

  const enrichedSchools = useMemo(() => {
    return platformSchools.map((school) => {
      const liveCounts = schoolCounts[school.id] || { studentsCount: 0, teachersCount: 0 };
      const sub = subBySchoolId[school.id];
      const planKey = String(sub?.plan || school.plan || 'standard').toLowerCase();
      const monthlyRevenue = PLAN_MONTHLY_PRICE[planKey] || 28000;
      return {
        ...school,
        code: school.code || school.school_code || '—',
        city: school.city || school.address || 'India',
        planLabel: sub?.plan ? sub.plan.charAt(0).toUpperCase() + sub.plan.slice(1) : school.plan || 'Standard',
        studentsCount: liveCounts.studentsCount,
        teachersCount: liveCounts.teachersCount,
        monthlyRevenue,
        subStatus: sub?.status || (school.status === 'active' ? 'active' : 'trial'),
      };
    });
  }, [platformSchools, schoolCounts, subBySchoolId]);

  const totalStudents = enrichedSchools.reduce((sum, s) => sum + s.studentsCount, 0);
  const totalTeachers = enrichedSchools.reduce((sum, s) => sum + s.teachersCount, 0);
  const activeSchoolsCount = enrichedSchools.filter((s) => s.status === 'active').length;
  const monthlyMRR = enrichedSchools
    .filter((s) => s.status === 'active' && s.subStatus === 'active')
    .reduce((sum, s) => sum + s.monthlyRevenue, 0);

  const chartData = useMemo(
    () =>
      enrichedSchools.map((s) => ({
        school: s.code || s.name.slice(0, 12),
        students: s.studentsCount,
        teachers: s.teachersCount,
      })),
    [enrichedSchools],
  );

  async function toggleSchoolStatus(school) {
    const nextStatus = school.status === 'active' ? 'suspended' : 'active';
    await updateSchoolStatus(school.id, nextStatus);
  }

  return (
    <DashboardLayout
      title="Platform Super Admin"
      subtitle="Live overview of registered schools, enrolled counts, subscriptions, and tenant status"
    >
      <div className="space-y-6">
        {/* Live KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Registered Schools"
            value={enrichedSchools.length}
            subtitle={`${activeSchoolsCount} active tenants`}
            icon={Building2}
            accent="indigo"
          />
          <StatCard
            title="Total Students"
            value={totalStudents.toLocaleString('en-IN')}
            subtitle="Live across all schools"
            icon={GraduationCap}
            accent="emerald"
          />
          <StatCard
            title="Total Teachers"
            value={totalTeachers.toLocaleString('en-IN')}
            subtitle="Live staff accounts"
            icon={Users}
            accent="sky"
          />
          <StatCard
            title="Active Monthly MRR"
            value={`₹${monthlyMRR.toLocaleString('en-IN')}`}
            subtitle="From active subscriptions"
            icon={CreditCard}
            accent="amber"
          />
        </div>

        {/* Live Students per School Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Live Enrollment by School</h2>
              <p className="text-xs text-slate-500">
                Real-time active students and teachers across all rename_school_SAAS tenants
              </p>
            </div>
            <Badge tone="indigo">Live Tenants</Badge>
          </div>
          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
              <p className="text-xs text-slate-500">No schools onboarded yet.</p>
            </div>
          ) : (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height={256} minWidth={0}>
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="school" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip />
                  <Bar
                    dataKey="students"
                    name="Students"
                    fill="#4f46e5"
                    maxBarSize={48}
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="teachers"
                    name="Teachers"
                    fill="#0ea5e9"
                    maxBarSize={48}
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Registered Schools Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">Registered Schools (Tenants)</h2>
            <p className="text-xs text-slate-500">
              Activate, approve, or suspend school accounts at the platform level.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">School</th>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Plan</th>
                  <th className="px-5 py-3">Students</th>
                  <th className="px-5 py-3">Teachers</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrichedSchools.map((school) => (
                  <tr key={school.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{school.name}</p>
                      <p className="text-xs text-slate-500">{school.city}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{school.code}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone="indigo">{school.planLabel}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {school.studentsCount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {school.teachersCount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        tone={
                          school.status === 'active'
                            ? 'green'
                            : school.status === 'pending'
                            ? 'amber'
                            : 'red'
                        }
                      >
                        {school.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSchoolStatus(school)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {school.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
