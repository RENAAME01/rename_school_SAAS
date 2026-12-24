import { useMemo } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { calculateGrade, useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';
import { formatTime12h } from '../school-admin/AcademicSetupPage';

export default function StudentDashboard() {
  const { user, isLiveMode } = useAuth();
  const { classes, sections, subjects, periods } = useAcademic();
  const { students, attendanceRecords, marksRecords } = useSchoolData();
  const { assignments, submissions } = useOperations();

  const teachingPeriods = periods.filter((p) => !p.is_break);
  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  // Resolve current student: in Live Mode match user_id; in Demo Mode use first enrolled student
  const activeStudent = useMemo(() => {
    if (isLiveMode && user?.id) {
      const matched = students.find((s) => s.user_id === user.id);
      if (matched) return matched;
    }
    return students.find((s) => s.status === 'active') || students[0] || null;
  }, [students, isLiveMode, user?.id]);

  // Live Attendance %
  const attendanceStats = useMemo(() => {
    if (!activeStudent) return { rate: null, present: 0, total: 0 };
    const recs = attendanceRecords.filter((r) => r.student_id === activeStudent.id);
    if (recs.length === 0) return { rate: null, present: 0, total: 0 };
    const present = recs.filter((r) => r.status === 'present' || r.status === 'late').length;
    return {
      rate: Math.round((present / recs.length) * 100),
      present,
      total: recs.length,
    };
  }, [activeStudent, attendanceRecords]);

  // Live Subject-Wise Marks & Overall Average
  const { subjectChartData, averagePercent, overallGrade } = useMemo(() => {
    if (!activeStudent) return { subjectChartData: [], averagePercent: null, overallGrade: null };
    const myMarks = marksRecords.filter((m) => m.student_id === activeStudent.id);
    if (myMarks.length === 0) return { subjectChartData: [], averagePercent: null, overallGrade: null };

    const totalObtained = myMarks.reduce((sum, m) => sum + Number(m.marks_obtained || 0), 0);
    const totalMax = myMarks.reduce((sum, m) => sum + Number(m.max_marks || 100), 0);
    const avg = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;

    // Latest score per subject for chart
    const seen = new Map();
    for (const m of myMarks) {
      if (!seen.has(m.subject_id)) {
        const pct = Number(m.max_marks) > 0
          ? Math.round((Number(m.marks_obtained) / Number(m.max_marks)) * 100)
          : 0;
        seen.set(m.subject_id, {
          subject: subjectMap[m.subject_id]?.name || 'Subject',
          marks: pct,
        });
      }
    }

    return {
      subjectChartData: [...seen.values()],
      averagePercent: avg,
      overallGrade: calculateGrade(avg, 100),
    };
  }, [activeStudent, marksRecords, subjectMap]);

  // Live Pending Homework Count
  const pendingHomeworkCount = useMemo(() => {
    if (!activeStudent) return 0;
    const myAssignments = assignments.filter(
      (a) =>
        a.class_id === activeStudent.class_id &&
        (!a.section_id || a.section_id === activeStudent.section_id),
    );
    const submittedIds = new Set(
      submissions.filter((s) => s.student_id === activeStudent.id).map((s) => s.assignment_id),
    );
    return myAssignments.filter((a) => !submittedIds.has(a.id)).length;
  }, [activeStudent, assignments, submissions]);

  const studentSubtitle = activeStudent
    ? `${activeStudent.full_name} · Code: ${activeStudent.student_code}${
        classMap[activeStudent.class_id] ? ` · ${classMap[activeStudent.class_id].name}` : ''
      }${
        activeStudent.section_id && sectionMap[activeStudent.section_id]
          ? ` - ${sectionMap[activeStudent.section_id].name}`
          : ''
      }`
    : 'No student profile enrolled yet';

  return (
    <DashboardLayout title="Student Dashboard" subtitle={studentSubtitle}>
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Attendance"
            value={attendanceStats.rate !== null ? `${attendanceStats.rate}%` : '—'}
            subtitle={
              attendanceStats.total > 0
                ? `${attendanceStats.present} / ${attendanceStats.total} school days`
                : 'No attendance marked yet'
            }
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Overall Average"
            value={averagePercent !== null ? `${averagePercent}%` : '—'}
            subtitle={overallGrade ? `Overall Grade: ${overallGrade}` : 'No exam marks yet'}
            icon={Award}
            accent="indigo"
          />
          <StatCard
            title="Pending Homework"
            value={pendingHomeworkCount}
            subtitle={pendingHomeworkCount > 0 ? 'Pending submission' : 'All caught up'}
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
          {/* Live Subject-wise marks chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Subject-Wise Marks</h2>
                <p className="text-xs text-slate-500">Latest recorded exam performance (%)</p>
              </div>
              <Badge tone={overallGrade ? 'indigo' : 'slate'}>
                {overallGrade ? `Grade ${overallGrade}` : 'No Grades Yet'}
              </Badge>
            </div>
            {subjectChartData.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                <div>
                  <p className="text-sm font-semibold text-slate-700">No exam marks recorded yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Once your teacher enters exam marks, your subject-wise performance chart will
                    appear here automatically.
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height={256} minWidth={0}>
                  <BarChart data={subjectChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="subject" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" />
                    <Tooltip formatter={(val) => [`${val}%`, 'Score']} />
                    <Bar
                      dataKey="marks"
                      name="Score %"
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
