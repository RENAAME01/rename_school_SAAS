import { Award, BookOpen, CalendarDays, ClipboardCheck, Clock } from 'lucide-react';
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
import { STUDENT_SUBJECT_MARKS } from '../../lib/demoData';
import { useAcademic } from '../../context/AcademicContext';
import { formatTime12h } from '../school-admin/AcademicSetupPage';

export default function StudentDashboard() {
  const { periods } = useAcademic();
  const teachingPeriods = periods.filter((p) => !p.is_break);

  const average = (
    STUDENT_SUBJECT_MARKS.reduce((sum, s) => sum + s.marks, 0) / STUDENT_SUBJECT_MARKS.length
  ).toFixed(1);

  return (
    <DashboardLayout
      title="Student Dashboard"
      subtitle="Student Code: DPA-1042 · Private personal records"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Attendance"
            value="95.4%"
            subtitle="145 / 152 school days"
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Overall Average"
            value={`${average}%`}
            subtitle="Mid-Term Examination"
            icon={Award}
            accent="indigo"
          />
          <StatCard
            title="Pending Homework"
            value="2"
            subtitle="Due this week"
            icon={BookOpen}
            accent="amber"
          />
          <StatCard
            title="Periods Today"
            value={teachingPeriods.length}
            subtitle={
              periods.length > 0
                ? `${periods.length} total bell slots`
                : 'Bell schedule not set yet'
            }
            icon={CalendarDays}
            accent="sky"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Subject-wise marks chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Subject-Wise Marks</h2>
                <p className="text-xs text-slate-500">Latest Mid-Term performance (out of 100)</p>
              </div>
              <Badge tone="indigo">Grade A+</Badge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={STUDENT_SUBJECT_MARKS}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="marks" name="Score" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Dynamic Bell Schedule / Today's Periods */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Today&apos;s Bell Schedule</h2>
              <Clock className="h-4 w-4 text-indigo-600" />
            </div>

            {periods.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/80 p-5 text-center">
                <p className="text-xs font-semibold text-slate-700">No bell schedule set yet</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Once your Principal configures school periods in Academic Setup, your daily
                  schedule will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {periods.map((slot) => (
                  <div
                    key={slot.id}
                    className={`rounded-lg border p-3 ${
                      slot.is_break
                        ? 'border-amber-200/80 bg-amber-50/50'
                        : 'border-slate-100 bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">{slot.name}</p>
                      <Badge tone={slot.is_break ? 'amber' : 'indigo'}>
                        {slot.is_break ? 'Break' : 'Period'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                    </p>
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
