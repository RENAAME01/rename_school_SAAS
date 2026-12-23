import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { calculateGrade, useSchoolData } from '../../context/SchoolDataContext';

const TABS = [
  { id: 'exams', label: 'Manage Exams', icon: CalendarDays },
  { id: 'entry', label: 'Enter Subject Marks', icon: ClipboardList },
  { id: 'report', label: 'Report Cards', icon: FileText },
];

export function gradeTone(grade) {
  if (grade === 'A+' || grade === 'A') return 'green';
  if (grade === 'B+' || grade === 'B') return 'indigo';
  if (grade === 'C' || grade === 'D') return 'amber';
  if (grade === 'F') return 'red';
  return 'slate';
}

export default function MarksEntryPage() {
  const { user, activeSchool } = useAuth();
  const { classes, sections, subjects } = useAcademic();
  const { students, exams, marksRecords, addExam, deleteExam, saveSubjectMarks } = useSchoolData();

  const [activeTab, setActiveTab] = useState('entry');
  const [feedback, setFeedback] = useState(null);

  // Exam form
  const [examName, setExamName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Marks entry selectors
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [maxMarks, setMaxMarks] = useState('100');
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);

  // Report card selector
  const [reportStudentId, setReportStudentId] = useState('');

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const examMap = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);

  const activeExamId = selectedExamId || exams[0]?.id || '';
  const activeClassId = selectedClassId || classes[0]?.id || '';
  const activeSubjectId = selectedSubjectId || subjects[0]?.id || '';

  const classSections = useMemo(
    () => sections.filter((s) => s.class_id === activeClassId),
    [sections, activeClassId],
  );

  const classStudents = useMemo(() => {
    if (!activeClassId) return [];
    return students.filter((s) => {
      if (s.status !== 'active') return false;
      if (s.class_id !== activeClassId) return false;
      if (selectedSectionId !== 'all' && s.section_id !== selectedSectionId) return false;
      return true;
    });
  }, [students, activeClassId, selectedSectionId]);

  // Populate draft when exam/class/section/subject/marks change
  useEffect(() => {
    const existingByStudent = {};
    let detectedMax = null;

    for (const m of marksRecords) {
      if (m.exam_id === activeExamId && m.subject_id === activeSubjectId) {
        existingByStudent[m.student_id] = m;
        if (detectedMax === null && m.max_marks) {
          detectedMax = String(m.max_marks);
        }
      }
    }

    if (detectedMax) setMaxMarks(detectedMax);

    const nextDraft = {};
    for (const stu of classStudents) {
      const saved = existingByStudent[stu.id];
      nextDraft[stu.id] = {
        marks_obtained: saved !== undefined ? String(saved.marks_obtained) : '',
        remarks: saved?.remarks || '',
      };
    }
    setDraft(nextDraft);
  }, [activeExamId, activeSubjectId, classStudents, marksRecords]);

  // Live KPIs for current selection
  const selectionStats = useMemo(() => {
    const maxNum = Number(maxMarks) || 100;
    const filled = classStudents
      .map((s) => draft[s.id]?.marks_obtained)
      .filter((v) => v !== '' && v !== undefined && !Number.isNaN(Number(v)))
      .map(Number);

    if (filled.length === 0) return { entered: 0, avgPct: 0, passPct: 0 };
    const totalPct = filled.reduce((sum, score) => sum + (score / maxNum) * 100, 0);
    const passed = filled.filter((score) => (score / maxNum) * 100 >= 33).length;
    return {
      entered: filled.length,
      avgPct: Math.round(totalPct / filled.length),
      passPct: Math.round((passed / filled.length) * 100),
    };
  }, [classStudents, draft, maxMarks]);

  // Report card data
  const activeReportStudent = useMemo(() => {
    return (
      students.find((s) => s.id === reportStudentId) ||
      classStudents[0] ||
      students[0] ||
      null
    );
  }, [students, classStudents, reportStudentId]);

  const reportRows = useMemo(() => {
    if (!activeReportStudent || !activeExamId) return [];
    return marksRecords
      .filter((m) => m.exam_id === activeExamId && m.student_id === activeReportStudent.id)
      .map((m) => ({
        ...m,
        subjectName: subjectMap[m.subject_id]?.name || 'Subject',
        subjectCode: subjectMap[m.subject_id]?.code || '',
        pct: Math.round((Number(m.marks_obtained) / (Number(m.max_marks) || 100)) * 100),
      }))
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName));
  }, [marksRecords, activeReportStudent, activeExamId, subjectMap]);

  const reportSummary = useMemo(() => {
    if (reportRows.length === 0) return null;
    const totalObtained = reportRows.reduce((s, r) => s + Number(r.marks_obtained), 0);
    const totalMax = reportRows.reduce((s, r) => s + Number(r.max_marks), 0);
    const overallPct = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : '0.0';
    const overallGrade = calculateGrade(totalObtained, totalMax);
    const hasFailedSubject = reportRows.some((r) => r.grade === 'F');
    return {
      totalObtained,
      totalMax,
      overallPct,
      overallGrade,
      result: hasFailedSubject ? 'Needs Improvement' : 'Passed',
    };
  }, [reportRows]);

  async function handleAddExam(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addExam({ name: examName, start_date: startDate, end_date: endDate });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setExamName('');
    setStartDate('');
    setEndDate('');
    setSelectedExamId(res.data.id);
    setFeedback({ type: 'success', text: `Exam "${res.data.name}" created.` });
  }

  async function handleDeleteExam(exam) {
    setFeedback(null);
    const res = await deleteExam(exam.id);
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    if (selectedExamId === exam.id) setSelectedExamId('');
    setFeedback({ type: 'success', text: `Exam "${exam.name}" and its marks removed.` });
  }

  async function handleSaveMarks() {
    setFeedback(null);
    setSaving(true);
    try {
      const entries = classStudents.map((stu) => ({
        student_id: stu.id,
        marks_obtained: draft[stu.id]?.marks_obtained ?? '',
        remarks: draft[stu.id]?.remarks ?? '',
      }));

      const res = await saveSubjectMarks({
        exam_id: activeExamId,
        subject_id: activeSubjectId,
        max_marks: Number(maxMarks) || 100,
        entries,
      });

      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'success',
          text: `Saved marks for ${res.savedCount} student(s) in ${
            subjectMap[activeSubjectId]?.name || 'subject'
          }.`,
        });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout
      title="Exams, Marks & Report Cards"
      subtitle={`Create exams, enter subject marks with auto-grading, and print report cards for ${
        activeSchool?.name || 'your school'
      }`}
    >
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Exams"
            value={exams.length}
            subtitle="Configured for this school"
            icon={CalendarDays}
            accent="indigo"
          />
          <StatCard
            title="Saved Marks Entries"
            value={marksRecords.length}
            subtitle="Across all exams & subjects"
            icon={BookOpen}
            accent="sky"
          />
          <StatCard
            title="Selected Subject Avg"
            value={`${selectionStats.avgPct}%`}
            subtitle={`${selectionStats.entered} / ${classStudents.length} entered`}
            icon={Award}
            accent="emerald"
          />
          <StatCard
            title="Pass Rate (≥ 33%)"
            value={`${selectionStats.passPct}%`}
            subtitle={subjectMap[activeSubjectId]?.name || 'Select a subject'}
            icon={CheckCircle2}
            accent="amber"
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

        {/* Main Card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap gap-1 border-b border-slate-200 px-4 pt-3 print:hidden">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setFeedback(null);
                  }}
                  className={`flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5">
            {/* TAB 1: MANAGE EXAMS */}
            {activeTab === 'exams' && (
              <div className="space-y-6">
                <form onSubmit={handleAddExam} className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Exam Name
                    </label>
                    <input
                      type="text"
                      value={examName}
                      onChange={(e) => setExamName(e.target.value)}
                      placeholder="e.g. Unit Test 1, Mid-Term 2026, Final Exam"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-3">
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      Create Exam
                    </button>
                  </div>
                </form>

                {exams.length === 0 ? (
                  <EmptyState
                    title="No exams created yet"
                    description="Create your first exam above (e.g. Unit Test 1 or Mid-Term 2026) to start entering student marks."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Exam Name</th>
                          <th className="px-4 py-3">Dates</th>
                          <th className="px-4 py-3">Marks Entered</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {exams.map((ex) => {
                          const count = marksRecords.filter((m) => m.exam_id === ex.id).length;
                          return (
                            <tr key={ex.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 font-semibold text-slate-900">{ex.name}</td>
                              <td className="px-4 py-3 text-slate-600">
                                {ex.start_date
                                  ? `${ex.start_date}${ex.end_date ? ` to ${ex.end_date}` : ''}`
                                  : 'Not scheduled'}
                              </td>
                              <td className="px-4 py-3">
                                <Badge tone={count > 0 ? 'green' : 'slate'}>
                                  {count} {count === 1 ? 'entry' : 'entries'}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExam(ex)}
                                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ENTER SUBJECT MARKS */}
            {activeTab === 'entry' && (
              <div className="space-y-6">
                {exams.length === 0 || classes.length === 0 || subjects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-6 py-8 text-center">
                    <p className="text-sm font-semibold text-amber-900">
                      Setup needed before entering marks
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-xs text-amber-800">
                      Make sure you have at least 1 Exam, 1 Class, and 1 Subject configured.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {exams.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('exams')}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Create an Exam
                        </button>
                      )}
                      {(classes.length === 0 || subjects.length === 0) &&
                        user?.role === 'school_admin' && (
                          <Link
                            to="/school-admin/classes"
                            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                          >
                            Open Academic Setup
                          </Link>
                        )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Exam
                        </label>
                        <select
                          value={activeExamId}
                          onChange={(e) => setSelectedExamId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        >
                          {exams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Class
                        </label>
                        <select
                          value={activeClassId}
                          onChange={(e) => {
                            setSelectedClassId(e.target.value);
                            setSelectedSectionId('all');
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        >
                          {classes.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Section
                        </label>
                        <select
                          value={selectedSectionId}
                          onChange={(e) => setSelectedSectionId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          disabled={classSections.length === 0}
                        >
                          <option value="all">All</option>
                          {classSections.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                              {sec.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Subject
                        </label>
                        <select
                          value={activeSubjectId}
                          onChange={(e) => setSelectedSubjectId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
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
                          Max Marks
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={maxMarks}
                          onChange={(e) => setMaxMarks(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {classStudents.length === 0 ? (
                      <EmptyState
                        title={`No active students in ${classMap[activeClassId]?.name || 'this class'}`}
                        description="Enroll students in Student Management first so you can enter their exam marks."
                      />
                    ) : (
                      <div className="space-y-4">
                        <div className="overflow-x-auto rounded-lg border border-slate-200">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                              <tr>
                                <th className="px-4 py-3">Roll</th>
                                <th className="px-4 py-3">Student</th>
                                <th className="px-4 py-3">Marks (out of {maxMarks || 100})</th>
                                <th className="px-4 py-3">Auto Grade</th>
                                <th className="px-4 py-3">Remarks</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {classStudents.map((stu) => {
                                const val = draft[stu.id]?.marks_obtained ?? '';
                                const grade =
                                  val !== '' ? calculateGrade(val, Number(maxMarks) || 100) : '—';
                                return (
                                  <tr key={stu.id} className="hover:bg-slate-50/60">
                                    <td className="px-4 py-3 text-slate-500">
                                      {stu.roll_number || '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                      <p className="font-semibold text-slate-900">{stu.full_name}</p>
                                      <p className="text-[11px] text-slate-500">
                                        {stu.student_code}
                                      </p>
                                    </td>
                                    <td className="px-4 py-3">
                                      <input
                                        type="number"
                                        min="0"
                                        max={Number(maxMarks) || 100}
                                        step="0.5"
                                        value={val}
                                        onChange={(e) =>
                                          setDraft((prev) => ({
                                            ...prev,
                                            [stu.id]: {
                                              ...prev[stu.id],
                                              marks_obtained: e.target.value,
                                            },
                                          }))
                                        }
                                        placeholder="0"
                                        className="w-28 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                                      />
                                    </td>
                                    <td className="px-4 py-3">
                                      <Badge tone={gradeTone(grade)}>{grade}</Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                      <input
                                        type="text"
                                        value={draft[stu.id]?.remarks || ''}
                                        onChange={(e) =>
                                          setDraft((prev) => ({
                                            ...prev,
                                            [stu.id]: {
                                              ...prev[stu.id],
                                              remarks: e.target.value,
                                            },
                                          }))
                                        }
                                        placeholder="e.g. Good improvement"
                                        className="w-full min-w-[140px] rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleSaveMarks}
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                          >
                            <Save className="h-4 w-4" />
                            {saving ? 'Saving Marks...' : 'Save All Marks'}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 3: PRINTABLE REPORT CARDS */}
            {activeTab === 'report' && (
              <div className="space-y-6">
                {exams.length === 0 || students.length === 0 ? (
                  <EmptyState
                    title="No report cards available yet"
                    description="Create an exam, enroll students, and save subject marks to generate printable report cards."
                  />
                ) : (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
                      <div className="grid flex-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Select Exam
                          </label>
                          <select
                            value={activeExamId}
                            onChange={(e) => setSelectedExamId(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          >
                            {exams.map((ex) => (
                              <option key={ex.id} value={ex.id}>
                                {ex.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Select Student
                          </label>
                          <select
                            value={activeReportStudent?.id || ''}
                            onChange={(e) => setReportStudentId(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          >
                            {students.map((stu) => (
                              <option key={stu.id} value={stu.id}>
                                {stu.full_name} ({stu.student_code})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        <Printer className="h-4 w-4" />
                        Print / Save PDF
                      </button>
                    </div>

                    {activeReportStudent && (
                      <div className="rounded-xl border border-slate-300 bg-white p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                              Official Academic Report Card
                            </p>
                            <h3 className="mt-1 text-xl font-bold text-slate-900">
                              {activeSchool?.name || 'School Report Card'}
                            </h3>
                            <p className="text-xs text-slate-500">
                              Examination: {examMap[activeExamId]?.name || 'Exam'}
                            </p>
                          </div>
                          {reportSummary && (
                            <Badge
                              tone={reportSummary.result === 'Passed' ? 'green' : 'red'}
                            >
                              {reportSummary.result} · Grade {reportSummary.overallGrade}
                            </Badge>
                          )}
                        </div>

                        <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-4">
                          <div>
                            <span className="text-slate-500">Student Name</span>
                            <p className="mt-0.5 font-bold text-slate-900">
                              {activeReportStudent.full_name}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Student Code</span>
                            <p className="mt-0.5 font-bold text-indigo-700">
                              {activeReportStudent.student_code}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Class &amp; Section</span>
                            <p className="mt-0.5 font-bold text-slate-900">
                              {classMap[activeReportStudent.class_id]?.name || '—'}
                              {activeReportStudent.section_id &&
                              sectionMap[activeReportStudent.section_id]
                                ? ` - ${sectionMap[activeReportStudent.section_id].name}`
                                : ''}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Roll Number</span>
                            <p className="mt-0.5 font-bold text-slate-900">
                              {activeReportStudent.roll_number || '—'}
                            </p>
                          </div>
                        </div>

                        {reportRows.length === 0 ? (
                          <div className="mt-6 rounded-lg border border-dashed border-slate-200 p-8 text-center">
                            <p className="text-sm font-semibold text-slate-700">
                              No marks saved for this student in {examMap[activeExamId]?.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Go to the Enter Subject Marks tab to save scores first.
                            </p>
                          </div>
                        ) : (
                          <>
                            <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
                              <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                                  <tr>
                                    <th className="px-4 py-2.5">Subject</th>
                                    <th className="px-4 py-2.5">Marks Obtained</th>
                                    <th className="px-4 py-2.5">Max Marks</th>
                                    <th className="px-4 py-2.5">Percentage</th>
                                    <th className="px-4 py-2.5">Grade</th>
                                    <th className="px-4 py-2.5">Remarks</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {reportRows.map((row) => (
                                    <tr key={row.id}>
                                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                                        {row.subjectName}
                                      </td>
                                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                                        {row.marks_obtained}
                                      </td>
                                      <td className="px-4 py-2.5 text-slate-600">{row.max_marks}</td>
                                      <td className="px-4 py-2.5 text-slate-700">{row.pct}%</td>
                                      <td className="px-4 py-2.5">
                                        <Badge tone={gradeTone(row.grade)}>{row.grade}</Badge>
                                      </td>
                                      <td className="px-4 py-2.5 text-xs text-slate-500">
                                        {row.remarks || '—'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                {reportSummary && (
                                  <tfoot className="bg-indigo-50/60 font-bold text-slate-900">
                                    <tr>
                                      <td className="px-4 py-3">Grand Total</td>
                                      <td className="px-4 py-3">{reportSummary.totalObtained}</td>
                                      <td className="px-4 py-3">{reportSummary.totalMax}</td>
                                      <td className="px-4 py-3">{reportSummary.overallPct}%</td>
                                      <td className="px-4 py-3">
                                        <Badge tone={gradeTone(reportSummary.overallGrade)}>
                                          {reportSummary.overallGrade}
                                        </Badge>
                                      </td>
                                      <td className="px-4 py-3 text-xs text-slate-600">
                                        {reportSummary.result}
                                      </td>
                                    </tr>
                                  </tfoot>
                                )}
                              </table>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">{description}</p>
    </div>
  );
}
