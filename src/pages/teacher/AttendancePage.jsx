import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Save,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';

const ATTENDANCE_OPTIONS = [
  { value: 'present', label: 'Present', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'absent', label: 'Absent', activeClass: 'bg-rose-600 text-white border-rose-600' },
  { value: 'late', label: 'Late', activeClass: 'bg-amber-500 text-white border-amber-500' },
  { value: 'excused', label: 'Excused', activeClass: 'bg-sky-600 text-white border-sky-600' },
];

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function AttendancePage() {
  const { user, activeSchool } = useAuth();
  const { classes, sections } = useAcademic();
  const { students, attendanceRecords, saveDailyAttendance } = useSchoolData();

  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('all');

  // Local draft map: { [studentId]: { status, remarks } }
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const activeClassId = selectedClassId || classes[0]?.id || '';

  const classSections = useMemo(
    () => sections.filter((s) => s.class_id === activeClassId),
    [sections, activeClassId],
  );

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);

  const classStudents = useMemo(() => {
    if (!activeClassId) return [];
    return students.filter((s) => {
      if (s.status !== 'active') return false;
      if (s.class_id !== activeClassId) return false;
      if (selectedSectionId !== 'all' && s.section_id !== selectedSectionId) return false;
      return true;
    });
  }, [students, activeClassId, selectedSectionId]);

  // Sync draft whenever date, class, section, or saved attendanceRecords change
  useEffect(() => {
    const existingByStudent = {};
    for (const rec of attendanceRecords) {
      if (rec.attendance_date === selectedDate) {
        existingByStudent[rec.student_id] = rec;
      }
    }

    const nextDraft = {};
    for (const stu of classStudents) {
      const saved = existingByStudent[stu.id];
      nextDraft[stu.id] = {
        status: saved?.status || 'present',
        remarks: saved?.remarks || '',
      };
    }
    setDraft(nextDraft);
  }, [classStudents, attendanceRecords, selectedDate]);

  const counts = useMemo(() => {
    const tally = { present: 0, absent: 0, late: 0, excused: 0 };
    for (const stu of classStudents) {
      const st = draft[stu.id]?.status || 'present';
      if (tally[st] !== undefined) tally[st] += 1;
    }
    return tally;
  }, [classStudents, draft]);

  const presentPercent =
    classStudents.length > 0
      ? Math.round(((counts.present + counts.late) / classStudents.length) * 100)
      : 0;

  const isAlreadySavedForDate = useMemo(() => {
    if (classStudents.length === 0) return false;
    const studentIds = new Set(classStudents.map((s) => s.id));
    return attendanceRecords.some(
      (r) => r.attendance_date === selectedDate && studentIds.has(r.student_id),
    );
  }, [attendanceRecords, selectedDate, classStudents]);

  // Recent register grouped by date + class
  const recentHistory = useMemo(() => {
    const groups = new Map();
    for (const rec of attendanceRecords) {
      const key = `${rec.attendance_date}::${rec.class_id}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          date: rec.attendance_date,
          classId: rec.class_id,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
          total: 0,
        });
      }
      const g = groups.get(key);
      g.total += 1;
      if (g[rec.status] !== undefined) g[rec.status] += 1;
    }
    return [...groups.values()]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 10);
  }, [attendanceRecords]);

  function setStudentStatus(studentId, nextStatus) {
    setDraft((prev) => {
      const current = prev[studentId] || { status: 'present', remarks: '' };
      const shouldClearStaleRemark =
        nextStatus === 'present' && current.status !== 'present' && Boolean(current.remarks);
      return {
        ...prev,
        [studentId]: {
          ...current,
          status: nextStatus,
          remarks: shouldClearStaleRemark ? '' : current.remarks,
        },
      };
    });
  }

  function setStudentRemarks(studentId, remarks) {
    setDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], remarks },
    }));
  }

  function markAll(nextStatus) {
    setFeedback(null);
    const next = {};
    for (const stu of classStudents) {
      const current = draft[stu.id] || { status: 'present', remarks: '' };
      const shouldClearStaleRemark =
        nextStatus === 'present' && current.status !== 'present' && Boolean(current.remarks);
      next[stu.id] = {
        status: nextStatus,
        remarks: shouldClearStaleRemark ? '' : current.remarks || '',
      };
    }
    setDraft(next);
  }

  async function handleSave() {
    setFeedback(null);
    setSaving(true);
    try {
      const entries = classStudents.map((stu) => ({
        student_id: stu.id,
        section_id: stu.section_id || null,
        status: draft[stu.id]?.status || 'present',
        remarks: draft[stu.id]?.remarks || '',
      }));

      const res = await saveDailyAttendance({
        attendance_date: selectedDate,
        class_id: activeClassId,
        section_id: selectedSectionId === 'all' ? null : selectedSectionId,
        entries,
      });

      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'success',
          text: `Saved attendance for ${res.savedCount} student(s) on ${selectedDate}.`,
        });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout
      title="Daily & Bulk Attendance"
      subtitle={`Mark Present, Absent, Late, or Excused for ${activeSchool?.name || 'your school'}`}
    >
      <div className="space-y-6">
        {/* Live KPIs for selected class/date */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Class Strength"
            value={classStudents.length}
            subtitle={classMap[activeClassId]?.name || 'Select a class'}
            icon={Users}
            accent="indigo"
          />
          <StatCard
            title="Present"
            value={counts.present}
            subtitle={`${presentPercent}% attendance rate`}
            icon={UserCheck}
            accent="emerald"
          />
          <StatCard
            title="Absent"
            value={counts.absent}
            subtitle="Marked absent today"
            icon={UserX}
            accent="amber"
          />
          <StatCard
            title="Late / Excused"
            value={counts.late + counts.excused}
            subtitle={`${counts.late} late · ${counts.excused} excused`}
            icon={Clock}
            accent="sky"
          />
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Controls Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Attendance Date
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setFeedback(null);
                  }}
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Class</label>
              <select
                value={activeClassId}
                onChange={(e) => {
                  setSelectedClassId(e.target.value);
                  setSelectedSectionId('all');
                  setFeedback(null);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                disabled={classes.length === 0}
              >
                {classes.length === 0 ? (
                  <option value="">No classes configured</option>
                ) : (
                  classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Section</label>
              <select
                value={selectedSectionId}
                onChange={(e) => {
                  setSelectedSectionId(e.target.value);
                  setFeedback(null);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                disabled={classSections.length === 0}
              >
                <option value="all">All Sections</option>
                {classSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    Section {sec.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bulk action buttons */}
          {classStudents.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => markAll('present')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark All Present
                </button>
                <button
                  type="button"
                  onClick={() => markAll('absent')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <UserX className="h-3.5 w-3.5" />
                  Mark All Absent
                </button>
                {isAlreadySavedForDate && (
                  <Badge tone="green">Saved for {selectedDate}</Badge>
                )}
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          )}
        </div>

        {/* Marking Roster */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Student Roll Call</h2>
            </div>
            <span className="text-xs text-slate-500">
              {classStudents.length} active student(s)
            </span>
          </div>

          {classes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">No classes configured yet</p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                Ask your Principal to add Classes &amp; Sections in Academic Setup and enroll
                students first.
              </p>
              {user?.role === 'school_admin' && (
                <Link
                  to="/school-admin/classes"
                  className="mt-3 inline-flex rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Go to Academic Setup
                </Link>
              )}
            </div>
          ) : classStudents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No active students in {classMap[activeClassId]?.name || 'this class'}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                Enroll students into this class from Student Management to start marking daily
                attendance.
              </p>
              {user?.role === 'school_admin' && (
                <Link
                  to="/school-admin/students"
                  className="mt-3 inline-flex rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Add Students
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Roll</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Remarks (Optional)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.map((stu) => {
                    const current = draft[stu.id]?.status || 'present';
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 text-slate-500">{stu.roll_number || '—'}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{stu.full_name}</p>
                          <p className="text-[11px] text-slate-500">
                            {stu.student_code}
                            {stu.section_id && sectionMap[stu.section_id]
                              ? ` · Sec ${sectionMap[stu.section_id].name}`
                              : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {ATTENDANCE_OPTIONS.map((opt) => {
                              const active = current === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => setStudentStatus(stu.id, opt.value)}
                                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                                    active
                                      ? opt.activeClass
                                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={draft[stu.id]?.remarks || ''}
                            onChange={(e) => setStudentRemarks(stu.id, e.target.value)}
                            placeholder="e.g. Medical leave"
                            className="w-full min-w-[140px] rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Saved Attendance History */}
        {recentHistory.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-slate-900">Recent Saved Registers</h2>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Class</th>
                    <th className="px-4 py-2.5">Present</th>
                    <th className="px-4 py-2.5">Absent</th>
                    <th className="px-4 py-2.5">Late / Excused</th>
                    <th className="px-4 py-2.5 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentHistory.map((row) => {
                    const rate = Math.round(((row.present + row.late) / row.total) * 100);
                    return (
                      <tr key={row.key} className="hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-medium text-slate-900">{row.date}</td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {classMap[row.classId]?.name || 'Class'}
                        </td>
                        <td className="px-4 py-2.5 text-emerald-700 font-semibold">{row.present}</td>
                        <td className="px-4 py-2.5 text-rose-600 font-semibold">{row.absent}</td>
                        <td className="px-4 py-2.5 text-slate-600">{row.late + row.excused}</td>
                        <td className="px-4 py-2.5 text-right">
                          <Badge tone={rate >= 85 ? 'green' : rate >= 60 ? 'amber' : 'red'}>
                            {rate}%
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
