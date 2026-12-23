import { useState } from 'react';
import { Award, ClipboardCheck, CreditCard, GraduationCap } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { PARENT_CHILDREN, SCHOOL_NOTICES } from '../../lib/demoData';

export default function ParentDashboard() {
  const [selectedChildId, setSelectedChildId] = useState(PARENT_CHILDREN[0].id);
  const child = PARENT_CHILDREN.find((c) => c.id === selectedChildId) || PARENT_CHILDREN[0];
  const notices = SCHOOL_NOTICES['school-dpa'];

  return (
    <DashboardLayout
      title="Parent Portal"
      subtitle="Track linked children's attendance, exam results, fees, and school notices"
    >
      <div className="space-y-6">
        {/* Multi-child switcher (powered by parent_student_links table) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Linked Children ({PARENT_CHILDREN.length})
            </p>
            <p className="text-xs text-slate-500">
              Switch between children linked to your parent account.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PARENT_CHILDREN.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedChildId(item.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  item.id === child.id
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.name} ({item.className})
              </button>
            ))}
          </div>
        </div>

        {/* Selected child KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Student Code"
            value={child.studentCode}
            subtitle={child.className}
            icon={GraduationCap}
            accent="indigo"
          />
          <StatCard
            title="Attendance"
            value={`${child.attendanceRate}%`}
            subtitle="Current academic term"
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Exam Average"
            value={`${child.averagePercent}%`}
            subtitle={`Latest Grade: ${child.latestGrade}`}
            icon={Award}
            accent="sky"
          />
          <StatCard
            title="Fee Status"
            value={child.feeStatus}
            subtitle={
              child.pendingFeeAmount > 0
                ? `₹${child.pendingFeeAmount.toLocaleString('en-IN')} due`
                : 'No pending dues'
            }
            icon={CreditCard}
            accent="amber"
          />
        </div>

        {/* Marks & Notices */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recent Exam Marks — {child.name}</h2>
              <Badge tone="indigo">Grade {child.latestGrade}</Badge>
            </div>
            <div className="divide-y divide-slate-100">
              {child.recentMarks.map((row) => (
                <div key={row.subject} className="flex items-center justify-between py-3 text-sm">
                  <span className="font-medium text-slate-700">{row.subject}</span>
                  <span className="font-semibold text-slate-900">{row.score}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 text-sm font-bold text-slate-900">School Notices</h2>
            <div className="space-y-3">
              {notices.map((notice) => (
                <div
                  key={notice.id}
                  className="rounded-lg border border-slate-100 bg-slate-50/80 p-3"
                >
                  <p className="text-xs font-semibold text-slate-900">{notice.title}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {notice.audience} · {notice.date}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
