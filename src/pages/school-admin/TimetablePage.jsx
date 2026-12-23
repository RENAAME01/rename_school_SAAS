import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { formatTime12h } from './AcademicSetupPage';

export const WEEKDAYS = [
  { id: 1, short: 'Mon', label: 'Monday' },
  { id: 2, short: 'Tue', label: 'Tuesday' },
  { id: 3, short: 'Wed', label: 'Wednesday' },
  { id: 4, short: 'Thu', label: 'Thursday' },
  { id: 5, short: 'Fri', label: 'Friday' },
  { id: 6, short: 'Sat', label: 'Saturday' },
];

export default function TimetablePage() {
  const { activeSchool } = useAuth();
  const { classes, sections, subjects, periods } = useAcademic();
  const { teachers, timetableEntries, addTimetableEntry, deleteTimetableEntry } = useSchoolData();

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // Form states
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [periodId, setPeriodId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [feedback, setFeedback] = useState(null);

  const activeClassId = selectedClassId || classes[0]?.id || '';
  const classSections = useMemo(
    () => sections.filter((s) => s.class_id === activeClassId),
    [sections, activeClassId],
  );
  const activeSectionId = classSections.some((s) => s.id === selectedSectionId)
    ? selectedSectionId
    : '';

  const teachingPeriods = useMemo(() => periods.filter((p) => !p.is_break), [periods]);
  const activeTeachers = useMemo(() => teachers.filter((t) => t.status === 'active'), [teachers]);

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);

  // Timetable entries for the currently selected Class (+ Section)
  const filteredEntries = useMemo(() => {
    if (!activeClassId) return [];
    return timetableEntries.filter(
      (t) => t.class_id === activeClassId && (t.section_id || '') === activeSectionId,
    );
  }, [timetableEntries, activeClassId, activeSectionId]);

  // Quick lookup: `${day_of_week}::${period_id}` -> entry
  const cellMap = useMemo(() => {
    const map = {};
    for (const entry of filteredEntries) {
      const key = `${entry.day_of_week}::${entry.period_id || entry.start_time}`;
      map[key] = entry;
    }
    return map;
  }, [filteredEntries]);

  const coveredClasses = new Set(timetableEntries.map((t) => t.class_id)).size;

  async function handleAddSlot(e) {
    e.preventDefault();
    setFeedback(null);

    const chosenPeriod =
      teachingPeriods.find((p) => p.id === periodId) || teachingPeriods[0] || null;
    if (!chosenPeriod) {
      return setFeedback({ type: 'error', text: 'Please add teaching periods in Academic Setup first.' });
    }

    const chosenSubjectId = subjectId || subjects[0]?.id || '';
    const res = await addTimetableEntry({
      class_id: activeClassId,
      section_id: activeSectionId || null,
      day_of_week: Number(dayOfWeek),
      period_id: chosenPeriod.id,
      start_time: chosenPeriod.start_time,
      end_time: chosenPeriod.end_time,
      subject_id: chosenSubjectId,
      teacher_id: teacherId || null,
      room_number: roomNumber,
    });

    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setRoomNumber('');
    setFeedback({ type: 'success', text: 'Timetable slot added.' });
  }

  async function handleDeleteSlot(entry) {
    setFeedback(null);
    const res = await deleteTimetableEntry(entry.id);
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setFeedback({ type: 'success', text: 'Slot removed from timetable.' });
  }

  const missingPrereqs =
    classes.length === 0 || subjects.length === 0 || teachingPeriods.length === 0;

  return (
    <DashboardLayout
      title="Weekly Timetable Builder"
      subtitle={`Build conflict-free Mon–Sat timetables using your dynamic Bell Schedule for ${
        activeSchool?.name || 'your school'
      }`}
    >
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Scheduled Slots"
            value={timetableEntries.length}
            subtitle="Across all classes"
            icon={CalendarDays}
            accent="indigo"
          />
          <StatCard
            title="This Class Slots"
            value={filteredEntries.length}
            subtitle={classMap[activeClassId]?.name || 'Select class'}
            icon={Layers}
            accent="sky"
          />
          <StatCard
            title="Daily Bell Slots"
            value={periods.length}
            subtitle={`${teachingPeriods.length} teaching · ${periods.length - teachingPeriods.length} breaks`}
            icon={Clock}
            accent="amber"
          />
          <StatCard
            title="Classes Scheduled"
            value={`${coveredClasses} / ${classes.length}`}
            subtitle="With at least 1 slot"
            icon={CheckCircle2}
            accent="emerald"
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

        {missingPrereqs ? (
          <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-6 py-10 text-center">
            <p className="text-sm font-semibold text-amber-900">
              Complete Academic Setup before building timetables
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-amber-800">
              You need at least 1 Class, 1 Subject, and 1 Teaching Period in your Bell Schedule to
              create a weekly timetable.
            </p>
            <Link
              to="/school-admin/classes"
              className="mt-4 inline-flex rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Open Academic Setup
            </Link>
          </div>
        ) : (
          <>
            {/* Class Selector + Add Slot Form */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                      Class
                    </label>
                    <select
                      value={activeClassId}
                      onChange={(e) => {
                        setSelectedClassId(e.target.value);
                        setSelectedSectionId('');
                        setFeedback(null);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                      Section
                    </label>
                    <select
                      value={activeSectionId}
                      onChange={(e) => {
                        setSelectedSectionId(e.target.value);
                        setFeedback(null);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      disabled={classSections.length === 0}
                    >
                      <option value="">All / General</option>
                      {classSections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          Section {sec.name}
                        </option>
                      ))}
                    </select>
                  </div>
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

              <form onSubmit={handleAddSlot} className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Day</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {WEEKDAYS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Bell Period
                  </label>
                  <select
                    value={periodId || teachingPeriods[0]?.id || ''}
                    onChange={(e) => setPeriodId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {teachingPeriods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatTime12h(p.start_time)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Subject</label>
                  <select
                    value={subjectId || subjects[0]?.id || ''}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Teacher (Optional)
                  </label>
                  <select
                    value={teacherId}
                    onChange={(e) => setTeacherId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {activeTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-1">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Room</label>
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="204"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-end sm:col-span-2">
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add Slot
                  </button>
                </div>
              </form>
            </div>

            {/* Weekly Grid */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {classMap[activeClassId]?.name || 'Class'}
                    {activeSectionId && sectionMap[activeSectionId]
                      ? ` — Section ${sectionMap[activeSectionId].name}`
                      : ''}{' '}
                    Weekly Timetable
                  </h2>
                  <p className="text-xs text-slate-500">
                    Automatic teacher conflict detection is enabled across all classes.
                  </p>
                </div>
                <Badge tone="indigo">{filteredEntries.length} slots</Badge>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs">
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
                                  <div className="group relative rounded-lg border border-indigo-100 bg-indigo-50/60 p-2">
                                    <button
                                      type="button"
                                      title="Remove slot"
                                      onClick={() => handleDeleteSlot(entry)}
                                      className="absolute right-1.5 top-1.5 rounded p-0.5 text-slate-400 opacity-0 transition hover:bg-rose-100 hover:text-rose-600 group-hover:opacity-100 print:hidden"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                    <p className="pr-4 font-bold text-indigo-950">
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
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
