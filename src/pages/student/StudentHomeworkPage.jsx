import { useMemo, useState } from 'react';
import { BookOpen, CalendarDays, CheckCircle2, Send } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { useSchoolData } from '../../context/SchoolDataContext';
import { useOperations } from '../../context/OperationsContext';

export default function StudentHomeworkPage() {
  const { user } = useAuth();
  const { subjects } = useAcademic();
  const { students } = useSchoolData();
  const { assignments, submissions, submitHomework } = useOperations();

  const [notesById, setNotesById] = useState({});
  const [feedback, setFeedback] = useState(null);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  const myStudent = useMemo(() => {
    return (
      students.find((s) => s.user_id && s.user_id === user?.id) ||
      students.find((s) => s.full_name?.toLowerCase() === user?.fullName?.toLowerCase()) ||
      students[0] ||
      null
    );
  }, [students, user]);

  const myAssignments = useMemo(() => {
    if (!myStudent?.class_id) return assignments;
    return assignments.filter(
      (a) =>
        a.class_id === myStudent.class_id &&
        (!a.section_id || !myStudent.section_id || a.section_id === myStudent.section_id),
    );
  }, [assignments, myStudent]);

  async function handleSubmit(assignmentId) {
    if (!myStudent) return;
    setFeedback(null);
    const res = await submitHomework({
      assignment_id: assignmentId,
      student_id: myStudent.id,
      notes: notesById[assignmentId] || 'Completed and submitted',
    });
    if (res.error) return setFeedback({ type: 'error', text: res.error });
    setFeedback({ type: 'success', text: 'Homework submitted successfully!' });
  }

  return (
    <DashboardLayout
      title="Homework & Submissions"
      subtitle="View assigned homework and submit your work online"
    >
      <div className="space-y-5">
        {feedback && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {myAssignments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs">
            <BookOpen className="mx-auto h-8 w-8 text-indigo-400" />
            <p className="mt-3 text-sm font-semibold text-slate-800">No homework assigned yet</p>
            <p className="mt-1 text-xs text-slate-500">
              When your teacher publishes homework, it will appear here with its due date.
            </p>
          </div>
        ) : (
          myAssignments.map((item) => {
            const sub = myStudent
              ? submissions.find((s) => s.assignment_id === item.id && s.student_id === myStudent.id)
              : null;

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
                    </div>
                    {item.description && (
                      <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                    )}
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <CalendarDays className="h-3 w-3" /> Due Date: {item.due_date}
                    </p>
                  </div>
                  <Badge tone={sub?.status === 'graded' ? 'green' : sub ? 'indigo' : 'amber'}>
                    {sub?.status === 'graded'
                      ? `Graded: ${sub.score}`
                      : sub
                        ? 'Submitted'
                        : 'Pending'}
                  </Badge>
                </div>

                {!sub && myStudent && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={notesById[item.id] || ''}
                      onChange={(e) => setNotesById((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder="Add submission note or link..."
                      className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSubmit(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit Homework
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
}
