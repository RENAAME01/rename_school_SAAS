import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ClipboardCheck, Clock, Users } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function TeacherDashboard() {
  const { classes, sections, subjects, periods } = useAcademic();
  const { teachers, teacherAssignments, students, attendanceRecords } = useSchoolData();

  const today = getTodayIso();

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'active'),
    [students],
  );

  const todayAttendanceByStudent = useMemo(() => {
    const map = new Map();
    for (const rec of attendanceRecords) {
      if (rec.attendance_date === today) {
        map.set(rec.student_id, rec);
      }
    }
    return map;
  }, [attendanceRecords, today]);

  const enrichedAssignments = useMemo(() => {
    return teacherAssignments.map((item) => {
      const enrolledStudents = activeStudents.filter(
        (s) =>
          s.class_id === item.class_id &&
          (!item.section_id || s.section_id === item.section_id),
      );
      const attendanceDone =
        enrolledStudents.length > 0 &&
        enrolledStudents.some((s) => todayAttendanceByStudent.has(s.id));

      return {
        ...item,
        teacherName: teacherMap[item.teacher_id]?.full_name || 'Teacher',
        className: classMap[item.class_id]?.name || 'Class',
        sectionName: item.section_id ? sectionMap[item.section_id]?.name : null,
        subjectName: subjectMap[item.subject_id]?.name || 'Subject',
        studentCount: enrolledStudents.length,
        attendanceDone,
      };
    });
  }, [teacherAssignments, activeStudents, todayAttendanceByStudent, teacherMap, classMap, sectionMap, subjectMap]);

  // Fallback class-level summary when Principal hasn't mapped individual teacherAssignments yet
  const classAttendanceSummary = useMemo(() => {
    return classes
      .map((cls) => {
        const classStudents = activeStudents.filter((s) => s.class_id === cls.id);
        const marked = classStudents.filter((s) => todayAttendanceByStudent.has(s.id)).length;
        const present = classStudents.filter((s) => {
          const st = todayAttendanceByStudent.get(s.id)?.status;
          return st === 'present' || st === 'late';
        }).length;
        return {
          id: cls.id,
          name: cls.name,
          studentCount: classStudents.length,
          markedCount: marked,
          presentCount: present,
          attendanceDone: classStudents.length > 0 && marked > 0,
        };
      })
      .filter((row) => row.studentCount > 0);
  }, [classes, activeStudents, todayAttendanceByStudent]);

  const activeStudentsCount = activeStudents.length;
  const markedStudentsToday = activeStudents.filter((s) => todayAttendanceByStudent.has(s.id)).length;
  const presentStudentsToday = activeStudents.filter((s) => {
    const st = todayAttendanceByStudent.get(s.id)?.status;
    return st === 'present' || st === 'late';
  }).length;
  const markedAssignmentsCount = enrichedAssignments.filter((a) => a.attendanceDone).length;
  const teachingPeriodsCount = periods.filter((p) => !p.is_break).length;

  const attendanceCardValue =
    enrichedAssignments.length > 0
      ? `${markedAssignmentsCount} / ${enrichedAssignments.length}`
      : `${markedStudentsToday} / ${activeStudentsCount}`;

  const attendanceCardSubtitle =
    enrichedAssignments.length > 0
      ? `${markedStudentsToday}/${activeStudentsCount} students marked (${today})`
      : markedStudentsToday > 0
        ? `${presentStudentsToday} present · Date: ${today}`
        : `Date: ${today}`;

  return (
    <DashboardLayout
      title="Teacher Dashboard"
      subtitle="Assigned classes, live daily attendance status, and bell schedule summary"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Assigned Classes"
            value={enrichedAssignments.length}
            subtitle={
              enrichedAssignments.length > 0
                ? 'Mapped by Principal'
                : `${classes.length} school class(es)`
            }
            icon={BookOpen}
            accent="indigo"
          />
          <StatCard
            title="Active Students"
            value={activeStudentsCount}
            subtitle="Enrolled in this school"
            icon={Users}
            accent="sky"
          />
          <StatCard
            title="Attendance Today"
            value={attendanceCardValue}
            subtitle={attendanceCardSubtitle}
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Daily Periods"
            value={teachingPeriodsCount}
            subtitle={periods.length > 0 ? `${periods.length} total bell slots` : 'Not set yet'}
            icon={Clock}
            accent="amber"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {enrichedAssignments.length > 0
                  ? 'Assigned Classes & Subjects'
                  : 'School Classes — Today’s Attendance'}
              </h2>
              <p className="text-xs text-slate-500">
                {enrichedAssignments.length > 0
                  ? 'Live class-subject assignments configured by your School Admin.'
                  : 'Live attendance progress across active classes for today.'}
              </p>
            </div>
            <Link
              to="/teacher/attendance"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Mark Daily Attendance
            </Link>
          </div>

          {enrichedAssignments.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {enrichedAssignments.map((cls) => (
                <div
                  key={cls.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {cls.className}
                      {cls.sectionName ? ` - ${cls.sectionName}` : ''} ·{' '}
                      <span className="text-indigo-600">{cls.subjectName}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {cls.teacherName} · {cls.studentCount} active student(s)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {cls.is_class_teacher && <Badge tone="indigo">Class Teacher</Badge>}
                    <Badge tone={cls.attendanceDone ? 'green' : 'amber'}>
                      {cls.attendanceDone ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Attendance Done
                        </span>
                      ) : (
                        'Attendance Pending'
                      )}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : classAttendanceSummary.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {classAttendanceSummary.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{row.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {row.studentCount} active student(s) · {row.markedCount} marked today ({row.presentCount} present)
                    </p>
                  </div>
                  <Badge tone={row.attendanceDone ? 'green' : 'amber'}>
                    {row.attendanceDone ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Attendance Done
                      </span>
                    ) : (
                      'Attendance Pending'
                    )}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">No classes assigned yet</p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                Once your Principal adds classes, students, and teachers in Setup, your classes and
                live attendance status will appear here automatically.
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
