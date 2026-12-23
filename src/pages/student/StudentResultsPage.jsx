import { useMemo, useState } from 'react';
import { Award, Printer } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useAcademic } from '../../context/AcademicContext';
import { calculateGrade, useSchoolData } from '../../context/SchoolDataContext';
import { gradeTone } from '../teacher/MarksEntryPage';

export default function StudentResultsPage() {
  const { user, activeSchool } = useAuth();
  const { subjects } = useAcademic();
  const { students, exams, marksRecords } = useSchoolData();

  const [selectedExamId, setSelectedExamId] = useState('');

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  // Match logged-in student by user_id or full_name (or first student in Demo Mode)
  const myStudent = useMemo(() => {
    return (
      students.find((s) => s.user_id && s.user_id === user?.id) ||
      students.find((s) => s.full_name?.toLowerCase() === user?.fullName?.toLowerCase()) ||
      students[0] ||
      null
    );
  }, [students, user]);

  const activeExamId = selectedExamId || exams[0]?.id || '';
  const activeExam = exams.find((e) => e.id === activeExamId) || null;

  const myMarks = useMemo(() => {
    if (!myStudent || !activeExamId) return [];
    return marksRecords
      .filter((m) => m.exam_id === activeExamId && m.student_id === myStudent.id)
      .map((m) => ({
        ...m,
        subjectName: subjectMap[m.subject_id]?.name || 'Subject',
        pct: Math.round((Number(m.marks_obtained) / (Number(m.max_marks) || 100)) * 100),
      }))
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName));
  }, [marksRecords, myStudent, activeExamId, subjectMap]);

  const summary = useMemo(() => {
    if (myMarks.length === 0) return null;
    const obtained = myMarks.reduce((s, r) => s + Number(r.marks_obtained), 0);
    const max = myMarks.reduce((s, r) => s + Number(r.max_marks), 0);
    const pct = max > 0 ? ((obtained / max) * 100).toFixed(1) : '0.0';
    return { obtained, max, pct, grade: calculateGrade(obtained, max) };
  }, [myMarks]);

  return (
    <DashboardLayout
      title="Exam Results & Report Cards"
      subtitle={`Personal exam scores for ${myStudent?.full_name || user?.fullName || 'Student'}`}
    >
      <div className="space-y-6">
        {exams.length === 0 || !myStudent ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs">
            <Award className="mx-auto h-8 w-8 text-indigo-400" />
            <p className="mt-3 text-sm font-semibold text-slate-800">No exam results published yet</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              Once your teachers create an exam and enter marks, your subject-wise scores and
              printable report card will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-700">Select Exam:</label>
                <select
                  value={activeExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Report Card
              </button>
            </div>

            <div className="border-b border-slate-200 pb-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                {activeSchool?.name}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                {activeExam?.name} — {myStudent.full_name} ({myStudent.student_code})
              </h2>
            </div>

            {myMarks.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Marks for {activeExam?.name} have not been entered yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Subject</th>
                      <th className="px-4 py-2.5">Marks</th>
                      <th className="px-4 py-2.5">Percentage</th>
                      <th className="px-4 py-2.5">Grade</th>
                      <th className="px-4 py-2.5">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myMarks.map((row) => (
                      <tr key={row.id}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {row.subjectName}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {row.marks_obtained} / {row.max_marks}
                        </td>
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
                  {summary && (
                    <tfoot className="bg-indigo-50/60 font-bold text-slate-900">
                      <tr>
                        <td className="px-4 py-3">Overall Total</td>
                        <td className="px-4 py-3">
                          {summary.obtained} / {summary.max}
                        </td>
                        <td className="px-4 py-3">{summary.pct}%</td>
                        <td className="px-4 py-3">
                          <Badge tone={gradeTone(summary.grade)}>{summary.grade}</Badge>
                        </td>
                        <td className="px-4 py-3" />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
