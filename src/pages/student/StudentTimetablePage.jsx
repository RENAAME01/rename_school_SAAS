import { useMemo, useState } from 'react';
import { CalendarDays, Printer } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { formatTime12h } from '../school-admin/AcademicSetupPage';
import { WEEKDAYS } from '../school-admin/TimetablePage';

export default function StudentTimetablePage() {
  const { user, activeSchool } = useAuth();
  const { classes, sections, subjects, periods } = useAcademic();
  const { students, teachers, timetableEntries } = useSchoolData();

  const myStudent = useMemo(() => {
    return (
      students.find((s) => s.user_id && s.user_id === user?.id) ||
      students.find((s) => s.full_name?.toLowerCase() === user?.fullName?.toLowerCase()) ||
      students[0] ||
      null
    );
  }, [students, user]);

  const [selectedClassId, setSelectedClassId] = useState('');
  const activeClassId = selectedClassId || myStudent?.class_id || classes[0]?.id || '';
  const activeSectionId = myStudent?.class_id === activeClassId ? myStudent?.section_id || '' : '';

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);

  const classEntries = useMemo(() => {
    if (!activeClassId) return [];
    return timetableEntries.filter(
      (t) =>
        t.class_id === activeClassId &&
        (!t.section_id || !activeSectionId || t.section_id === activeSectionId),
    );
  }, [timetableEntries, activeClassId, activeSectionId]);

  const cellMap = useMemo(() => {
    const map = {};
    for (const entry of classEntries) {
      const key = `${entry.day_of_week}::${entry.period_id || entry.start_time}`;
      map[key] = entry;
    }
    return map;
  }, [classEntries]);

  return (
    <DashboardLayout
      title="Weekly Class Timetable"
      subtitle={`${activeSchool?.name || 'School'} · ${
        classMap[activeClassId]?.name || 'Class Timetable'
      }${activeSectionId && sectionMap[activeSectionId] ? ` - Sec ${sectionMap[activeSectionId].name}` : ''}`}
    >
      <div className="space-y-6">
        {periods.length === 0 || classes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs">
            <CalendarDays className="mx-auto h-8 w-8 text-indigo-400" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              No weekly timetable published yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              Once your Principal configures the Bell Schedule and adds class periods in Timetable
              Builder, your Mon–Sat schedule will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-700">Class:</label>
                <select
                  value={activeClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
                <Badge tone="indigo">{classEntries.length} scheduled periods</Badge>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Timetable
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="border-b border-r border-slate-200 px-3 py-3 w-40">
                      Period / Time
                    </th>
                    {WEEKDAYS.map((day) => (
                      <th key={day.id} className="border-b border-slate-200 px-3 py-3 text-center">
                        {day.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {periods.map((slot) => {
                    if (slot.is_break) {
                      return (
                        <tr key={slot.id} className="bg-amber-50/70">
                          <td className="border-r border-slate-200 px-3 py-2.5 font-semibold text-amber-900">
                            <div>{slot.name}</div>
                            <div className="text-[10px] font-normal text-amber-700">
                              {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                            </div>
                          </td>
                          <td
                            colSpan={WEEKDAYS.length}
                            className="px-3 py-2.5 text-center font-semibold uppercase tracking-wider text-amber-700"
                          >
                            {slot.name}
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={slot.id}>
                        <td className="border-r border-slate-200 bg-slate-50/60 px-3 py-3">
                          <div className="font-semibold text-slate-900">{slot.name}</div>
                          <div className="mt-0.5 text-[10px] text-slate-500">
                            {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                          </div>
                        </td>
                        {WEEKDAYS.map((day) => {
                          const entry =
                            cellMap[`${day.id}::${slot.id}`] ||
                            cellMap[`${day.id}::${slot.start_time}`];
                          return (
                            <td
                              key={day.id}
                              className="border-r border-slate-100 p-2 align-top last:border-r-0"
                            >
                              {entry ? (
                                <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-2">
                                  <p className="font-bold text-indigo-950">
                                    {subjectMap[entry.subject_id]?.name || 'Subject'}
                                  </p>
                                  {entry.teacher_id && teacherMap[entry.teacher_id] && (
                                    <p className="mt-0.5 truncate text-[11px] text-slate-600">
                                      {teacherMap[entry.teacher_id].full_name}
                                    </p>
                                  )}
                                  {entry.room_number && (
                                    <span className="mt-1 inline-block rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 ring-1 ring-indigo-200">
                                      {entry.room_number}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="py-3 text-center text-slate-300">—</div>
                              )}
                            </td>
                          );
                        })}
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
