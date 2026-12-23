import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';

export default function AssignmentsPage() {
  const { classes, sections, subjects } = useAcademic();
  const { students } = useSchoolData();
  const { assignments, submissions, addAssignment, deleteAssignment, gradeSubmission } =
    useOperations();

  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [scoreInputs, setScoreInputs] = useState({});
  const [feedback, setFeedback] = useState(null);

  const activeClassId = classId || classes[0]?.id || '';
  const classSections = useMemo(
    () => sections.filter((s) => s.class_id === activeClassId),
    [sections, activeClassId],
  );

  const classMap = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => Object.fromEntries(sections.map((s) => [s.id, s])), [sections]);
  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const studentMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);

  async function handlePublish(e) {
    e.preventDefault();
    setFeedback(null);
    const res = await addAssignment({
      class_id: activeClassId,
      section_id: sectionId || null,
      subject_id: subjectId || subjects[0]?.id || '',
      title,
      description,
      due_date: dueDate,
    });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setTitle('');
    setDescription('');
    setFeedback({ type: 'success', text: `Homework "${res.data.title}" published.` });
  }

  async function handleGrade(subId) {
    setFeedback(null);
    const res = await gradeSubmission(subId, scoreInputs[subId]);
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setFeedback({ type: 'success', text: 'Submission graded.' });
  }

  return (
    <DashboardLayout
      title="Homework & Assignments"
      subtitle="Publish class homework with due dates and grade student submissions"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Published Homework"
            value={assignments.length}
            subtitle="Active assignments"
            icon={BookOpen}
            accent="indigo"
          />
          <StatCard
            title="Student Submissions"
            value={submissions.length}
            subtitle="Received online"
            icon={ClipboardCheck}
            accent="sky"
          />
          <StatCard
            title="Graded"
            value={submissions.filter((s) => s.status === 'graded').length}
            subtitle="Reviewed by teacher"
            icon={CheckCircle2}
            accent="emerald"
          />
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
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

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Publish New Homework</h2>
          {classes.length === 0 || subjects.length === 0 ? (
            <p className="text-xs text-amber-700">
              Ask your Principal to add Classes &amp; Subjects in Academic Setup before publishing homework.
            </p>
          ) : (
            <form onSubmit={handlePublish} className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Class</label>
                <select
                  value={activeClassId}
                  onChange={(e) => {
                    setClassId(e.target.value);
                    setSectionId('');
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Section</label>
                <select
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">All</option>
                  {classSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Subject</label>
                <select
                  value={subjectId || subjects[0]?.id || ''}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chapter 4 Exercise 4.2"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Solve Q1 to Q10 in notebook"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  Publish
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Assignment list + submissions */}
        <div className="space-y-4">
          {assignments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">No homework published yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Publish an assignment above and students will see it immediately in their portal.
              </p>
            </div>
          ) : (
            assignments.map((item) => {
              const itemSubs = submissions.filter((s) => s.assignment_id === item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                        <Badge tone="indigo">{subjectMap[item.subject_id]?.name || 'Subject'}</Badge>
                        <Badge tone="slate">
                          {classMap[item.class_id]?.name || 'Class'}
                          {item.section_id && sectionMap[item.section_id]
                            ? ` - ${sectionMap[item.section_id].name}`
                            : ''}
                        </Badge>
                      </div>
                      {item.description && (
                        <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                      )}
                      <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <CalendarDays className="h-3 w-3" /> Due: {item.due_date} · {itemSubs.length}{' '}
                        submission(s)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteAssignment(item.id)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>

                  {itemSubs.length > 0 && (
                    <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/70">
                      {itemSubs.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {studentMap[sub.student_id]?.full_name || 'Student'}
                            </p>
                            <p className="text-slate-600">{sub.notes || 'Submitted'}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {sub.status === 'graded' ? (
                              <Badge tone="green">Score: {sub.score}</Badge>
                            ) : (
                              <>
                                <input
                                  type="number"
                                  min="0"
                                  placeholder="Score"
                                  value={scoreInputs[sub.id] || ''}
                                  onChange={(e) =>
                                    setScoreInputs((p) => ({ ...p, [sub.id]: e.target.value }))
                                  }
                                  className="w-20 rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleGrade(sub.id)}
                                  className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                                >
                                  Grade
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
