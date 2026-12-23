import { useState } from 'react';
import { Building2, CreditCard, GraduationCap, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { DEMO_SCHOOLS, PLATFORM_GROWTH_DATA } from '../../lib/demoData';

export default function SuperAdminDashboard() {
  const [schools, setSchools] = useState(DEMO_SCHOOLS);

  const totalStudents = schools.reduce((sum, s) => sum + s.studentsCount, 0);
  const totalTeachers = schools.reduce((sum, s) => sum + s.teachersCount, 0);
  const activeSchools = schools.filter((s) => s.status === 'active').length;
  const monthlyMRR = schools
    .filter((s) => s.status === 'active')
    .reduce((sum, s) => sum + s.monthlyRevenue, 0);

  function toggleSchoolStatus(id) {
    setSchools((prev) =>
      prev.map((school) =>
        school.id === id
          ? { ...school, status: school.status === 'active' ? 'suspended' : 'active' }
          : school
      )
    );
  }

  return (
    <DashboardLayout
      title="Platform Super Admin"
      subtitle="Manage registered schools, subscriptions, and tenant status across rename_school_SAAS"
    >
      <div className="space-y-6">
        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Registered Schools"
            value={schools.length}
            subtitle={`${activeSchools} active tenants`}
            icon={Building2}
            accent="indigo"
          />
          <StatCard
            title="Total Students"
            value={totalStudents.toLocaleString('en-IN')}
            subtitle="Across all schools"
            icon={GraduationCap}
            accent="emerald"
          />
          <StatCard
            title="Total Teachers"
            value={totalTeachers}
            subtitle="Active staff accounts"
            icon={Users}
            accent="sky"
          />
          <StatCard
            title="Active Monthly MRR"
            value={`₹${monthlyMRR.toLocaleString('en-IN')}`}
            subtitle="Recurring subscriptions"
            icon={CreditCard}
            accent="amber"
          />
        </div>

        {/* Growth Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Platform Student Growth</h2>
              <p className="text-xs text-slate-500">Total enrolled students across all rename_school_SAAS tenants</p>
            </div>
            <Badge tone="indigo">Last 6 Months</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={PLATFORM_GROWTH_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="students"
                  stroke="#4f46e5"
                  fill="#e0e7ff"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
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
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schools.map((school) => (
                  <tr key={school.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{school.name}</p>
                      <p className="text-xs text-slate-500">{school.city}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{school.code}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone="indigo">{school.plan}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {school.studentsCount.toLocaleString('en-IN')}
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
                        onClick={() => toggleSchoolStatus(school.id)}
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
