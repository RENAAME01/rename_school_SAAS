import { BookOpen, CheckCircle2, ClipboardCheck, Clock, Users } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { TEACHER_CLASSES } from '../../lib/demoData';

export default function TeacherDashboard() {
  const totalStudents = TEACHER_CLASSES.reduce((sum, c) => sum + c.students, 0);
  const pendingMarks = TEACHER_CLASSES.reduce((sum, c) => sum + c.pendingMarks, 0);

  return (
    <DashboardLayout
      title="Teacher Dashboard"
      subtitle="Assigned classes, daily attendance status, and pending marks entry"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Assigned Classes"
            value={TEACHER_CLASSES.length}
            subtitle="Active this session"
            icon={BookOpen}
            accent="indigo"
          />
          <StatCard
            title="Total Students"
            value={totalStudents}
            subtitle="Across assigned sections"
            icon={Users}
            accent="sky"
          />
          <StatCard
            title="Attendance Marked"
            value="2 / 3"
            subtitle="Today's sections"
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Pending Marks"
            value={pendingMarks}
            subtitle="Mid-term entries left"
            icon={Clock}
            accent="amber"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">Your Assigned Classes</h2>
            <p className="text-xs text-slate-500">
              Teachers can only view and update records for their assigned classes.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {TEACHER_CLASSES.map((cls) => (
              <div
                key={cls.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {cls.className} · <span className="text-indigo-600">{cls.subject}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{cls.students} students enrolled</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={cls.attendanceDone ? 'green' : 'amber'}>
                    {cls.attendanceDone ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Attendance Done
                      </span>
                    ) : (
                      'Attendance Pending'
                    )}
                  </Badge>
                  <Badge tone={cls.pendingMarks === 0 ? 'slate' : 'red'}>
                    {cls.pendingMarks === 0
                      ? 'Marks Complete'
                      : `${cls.pendingMarks} marks pending`}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
